package com.aman.campusfolio.core.notifications

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.aman.campusfolio.core.config.AppConfig
import com.aman.campusfolio.core.storage.TokenStore
import com.aman.campusfolio.domain.model.NotificationItem
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Periodically polls `/api/v1/notifications` in the background (even when the app is closed)
 * and posts real Android status-bar notifications for any new unread alerts.
 *
 * Works reliably on serverless deployments (like Vercel) where long-lived SSE connections
 * cannot stay open across instances.
 */
class NotificationPollWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val store = TokenStore(applicationContext)
        val token = store.token ?: return Result.success()
        if (!CampusNotificationHelper.hasNotificationPermission(applicationContext)) {
            return Result.success()
        }

        val url = "${AppConfig.normalizeBaseUrl(store.baseUrl)}${AppConfig.API_PREFIX}notifications?limit=15"
        val request = Request.Builder()
            .url(url)
            .header("Authorization", "Bearer $token")
            .header("Accept", "application/json")
            .build()

        return runCatching {
            HTTP_CLIENT.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@runCatching Result.retry()
                val body = response.body?.string() ?: return@runCatching Result.success()
                val itemsArray = JSONObject(body).optJSONArray("items") ?: return@runCatching Result.success()

                val fetched = buildList {
                    for (i in 0 until itemsArray.length()) {
                        val obj = itemsArray.optJSONObject(i) ?: continue
                        val id = obj.optString("id")
                        if (id.isBlank()) continue
                        add(
                            NotificationItem(
                                id = id,
                                kind = obj.optString("kind"),
                                title = obj.optString("title"),
                                message = obj.optString("message"),
                                link = obj.optString("link", "/campus"),
                                isRead = obj.optBoolean("is_read", false),
                                createdAt = obj.optString("created_at"),
                            ),
                        )
                    }
                }

                if (!store.notificationsInitialized) {
                    // Seed existing notifications on first run so the user isn't spammed with old alerts
                    store.markNotificationsSeen(fetched.map { it.id })
                    store.notificationsInitialized = true
                    return@runCatching Result.success()
                }

                val seen = store.seenNotificationIds
                val freshUnread = fetched.filter { !it.isRead && it.id !in seen }
                if (freshUnread.isNotEmpty()) {
                    // Oldest first so the newest notification sits at the top of the shade
                    freshUnread.asReversed().forEach { item ->
                        CampusNotificationHelper.showLiveNotification(applicationContext, item)
                    }
                    store.markNotificationsSeen(freshUnread.map { it.id })
                }
                Result.success()
            }
        }.getOrElse { Result.retry() }
    }

    companion object {
        private const val WORK_NAME = "campusfolio_notification_poll"

        private val HTTP_CLIENT: OkHttpClient = OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .build()

        fun schedule(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = PeriodicWorkRequestBuilder<NotificationPollWorker>(15, TimeUnit.MINUTES)
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request,
            )
        }
    }
}

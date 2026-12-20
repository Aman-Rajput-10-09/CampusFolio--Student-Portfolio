package com.aman.campusfolio.core.notifications

import android.content.Context
import android.os.Build
import androidx.work.*
import com.aman.campusfolio.CampusFolioApp
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.domain.model.NotificationItem
import java.util.concurrent.TimeUnit

class NotificationPollWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val container = (applicationContext as CampusFolioApp).container
        val store = container.tokenStore
        val token = store.token ?: return Result.success()
        val id = inputData.getString(NOTICE_ID)
        if (!CampusNotificationHelper.hasNotificationPermission(applicationContext)) return Result.success()
        if (id != null && id in store.seenNotificationIds) return Result.success()

        val result = container.notificationRepository.fetchNotifications(if (id == null) 25 else 100)
        when (result) {
            is NetworkResult.Success -> {
                val items = if (id == null) result.data.items else result.data.items.filter {
                    it.kind == "notice" && it.id == id
                }
                NotificationDelivery.deliver(applicationContext, token, items, live = id != null)
            }
            is NetworkResult.Error -> {
                if (result.code == 401 && id != null) {
                    // An expired session must never reveal the notice text.
                    val generic = NotificationItem(id, "notice", "New campus notice",
                        "Sign in to check the notice board.", "/notices", false, "")
                    NotificationDelivery.deliver(applicationContext, token, listOf(generic), live = true)
                } else if (result.code == null || result.code == 429 || (result.code ?: 0) >= 500) {
                    if (runAttemptCount < 4) return Result.retry()
                }
            }
        }
        return Result.success()
    }

    companion object {
        private const val NOTICE_ID = "notice_id"
        private val connected = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        fun requestNotice(context: Context, id: String) {
            val work = OneTimeWorkRequestBuilder<NotificationPollWorker>()
                .setInputData(workDataOf(NOTICE_ID to id))
                .setConstraints(connected)
                .apply {
                    // Earlier Android versions require a foreground service for expedited work.
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
                    }
                }.build()
            WorkManager.getInstance(context).enqueueUniqueWork("notice-$id", ExistingWorkPolicy.KEEP, work)
        }

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<NotificationPollWorker>(15, TimeUnit.MINUTES)
                .setConstraints(connected).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "campusfolio_notification_poll", ExistingPeriodicWorkPolicy.KEEP, request,
            )
        }
    }
}

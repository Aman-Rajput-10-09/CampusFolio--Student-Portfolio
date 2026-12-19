package com.aman.campusfolio.core.notifications

import com.aman.campusfolio.core.config.AppConfig
import com.aman.campusfolio.domain.model.NotificationItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Streams live Server-Sent Events from `/api/v1/notifications/stream?token=...`.
 */
class NotificationStreamClient {
    private val sseClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .build()

    fun observe(baseUrl: String, token: String): Flow<NotificationItem> = flow {
        val encodedToken = URLEncoder.encode(token, "UTF-8")
        val url = "${AppConfig.normalizeBaseUrl(baseUrl)}${AppConfig.API_PREFIX}notifications/stream?token=$encodedToken"
        val request = Request.Builder()
            .url(url)
            .header("Accept", "text/event-stream")
            .build()

        sseClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) return@flow
            val body = response.body ?: return@flow
            BufferedReader(InputStreamReader(body.byteStream())).use { reader ->
                while (true) {
                    val line = reader.readLine() ?: break
                    if (!line.startsWith("data:")) continue
                    val raw = line.removePrefix("data:").trim()
                    if (raw.isEmpty()) continue
                    runCatching {
                        val json = JSONObject(raw)
                        NotificationItem(
                            id = json.optString("id"),
                            kind = json.optString("kind"),
                            title = json.optString("title"),
                            message = json.optString("message"),
                            link = json.optString("link", "/campus"),
                            isRead = json.optBoolean("is_read", false),
                            createdAt = json.optString("created_at"),
                        )
                    }.getOrNull()?.takeIf { it.id.isNotBlank() }?.let { emit(it) }
                }
            }
        }
    }.flowOn(Dispatchers.IO)
}

package com.aman.campusfolio.core.notifications

import android.content.Context
import com.aman.campusfolio.core.storage.TokenStore
import com.aman.campusfolio.domain.model.NotificationItem

internal fun pendingAlerts(
    items: List<NotificationItem>,
    seen: Set<String>,
    initialized: Boolean,
    live: Boolean,
): List<NotificationItem> {
    if (!initialized && !live) return emptyList()
    return items.filter { it.id.isNotBlank() && !it.isRead && it.id !in seen }.distinctBy { it.id }
}

object NotificationDelivery {
    // SSE, foreground refresh and WorkManager can all receive the same event together.
    @Synchronized
    fun deliver(
        context: Context,
        token: String,
        items: List<NotificationItem>,
        live: Boolean = false,
    ): List<NotificationItem> {
        val store = TokenStore(context)
        if (token != store.token) return emptyList()
        val fresh = pendingAlerts(items, store.seenNotificationIds, store.notificationsInitialized, live)
        fresh.asReversed().forEach { CampusNotificationHelper.showLiveNotification(context, it) }
        store.markNotificationsSeen(items.asReversed().map { it.id })
        if (!live) store.notificationsInitialized = true
        return fresh
    }
}

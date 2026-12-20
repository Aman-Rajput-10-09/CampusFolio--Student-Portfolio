package com.aman.campusfolio.core.notifications

import android.content.Context
import android.util.Log
import com.aman.campusfolio.core.storage.TokenStore
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class NoticeMessagingService : FirebaseMessagingService() {
    override fun onMessageReceived(message: RemoteMessage) {
        val id = message.data["notice_notification_id"] ?: return
        if (id.isBlank() || TokenStore(this).token == null) return
        if (CampusNotificationHelper.hasNotificationPermission(this)) {
            NotificationPollWorker.requestNotice(this, id)
        }
    }

    override fun onNewToken(token: String) {
        syncSubscription(this)
    }

    companion object {
        private const val TOPIC = "campusfolio_notices"

        fun syncSubscription(context: Context) {
            if (FirebaseApp.getApps(context).isEmpty()) return
            val messaging = FirebaseMessaging.getInstance()
            val enabled = TokenStore(context).token != null &&
                CampusNotificationHelper.hasNotificationPermission(context)
            val task = if (enabled) messaging.subscribeToTopic(TOPIC) else messaging.unsubscribeFromTopic(TOPIC)
            task.addOnFailureListener { Log.w("CampusFolio", "Could not update notice subscription") }
        }
    }
}

package com.aman.campusfolio.core.storage

import android.content.Context
import com.aman.campusfolio.core.config.AppConfig
import com.aman.campusfolio.domain.model.AccountStatus
import com.aman.campusfolio.domain.model.User
import com.aman.campusfolio.domain.model.UserRole

class TokenStore(context: Context) {
    private val prefs = context.getSharedPreferences("campusfolio_session", Context.MODE_PRIVATE)

    var token: String?
        get() = prefs.getString(KEY_TOKEN, null)
        set(value) {
            prefs.edit().apply {
                if (value == null) remove(KEY_TOKEN) else putString(KEY_TOKEN, value)
            }.apply()
        }

    var baseUrl: String
        get() = prefs.getString(KEY_BASE_URL, AppConfig.DEFAULT_BASE_URL) ?: AppConfig.DEFAULT_BASE_URL
        set(value) {
            prefs.edit().putString(KEY_BASE_URL, AppConfig.normalizeBaseUrl(value)).apply()
        }

    var notificationPrompted: Boolean
        get() = prefs.getBoolean(KEY_NOTIF_PROMPTED, false)
        set(value) {
            prefs.edit().putBoolean(KEY_NOTIF_PROMPTED, value).apply()
        }

    var notificationsInitialized: Boolean
        get() = prefs.getBoolean(KEY_NOTIF_INIT, false)
        set(value) {
            prefs.edit().putBoolean(KEY_NOTIF_INIT, value).apply()
        }

    // SharedPreferences string sets lose insertion order. Preserve the newest IDs
    // so trimming the history never replays the same recent notifications.
    val seenNotificationIds: Set<String>
        get() = prefs.getString(KEY_SEEN_ORDERED, null)?.split(',')?.toSet()
            ?: prefs.getStringSet(KEY_SEEN_NOTIFS, emptySet())?.toSet().orEmpty()

    fun markNotificationsSeen(ids: Collection<String>) {
        if (ids.isEmpty()) return
        val recent = ((seenNotificationIds - ids.toSet()).toList() + ids).takeLast(250)
        val encoded = recent.joinToString(",")
        if (prefs.getString(KEY_SEEN_ORDERED, null) != encoded) {
            prefs.edit().putString(KEY_SEEN_ORDERED, encoded).remove(KEY_SEEN_NOTIFS).apply()
        }
    }

    fun saveUser(user: User) {
        prefs.edit()
            .putString(KEY_USER_ID, user.id)
            .putString(KEY_USER_EMAIL, user.email)
            .putString(KEY_USER_NAME, user.fullName)
            .putString(KEY_USER_ROLE, user.role.wire)
            .putString(KEY_USER_STATUS, user.status.wire)
            .putString(KEY_USER_AVATAR, user.avatarUrl)
            .apply()
    }

    fun getCachedUser(): User? {
        val id = prefs.getString(KEY_USER_ID, null) ?: return null
        val email = prefs.getString(KEY_USER_EMAIL, null) ?: return null
        val name = prefs.getString(KEY_USER_NAME, null) ?: return null
        val role = UserRole.fromWire(prefs.getString(KEY_USER_ROLE, "student"))
        val status = AccountStatus.fromWire(prefs.getString(KEY_USER_STATUS, "active"))
        val avatar = prefs.getString(KEY_USER_AVATAR, null)
        return User(id, email, name, role, status, avatar)
    }

    fun clearSession() {
        prefs.edit()
            .remove(KEY_TOKEN)
            .remove(KEY_USER_ID)
            .remove(KEY_USER_EMAIL)
            .remove(KEY_USER_NAME)
            .remove(KEY_USER_ROLE)
            .remove(KEY_USER_STATUS)
            .remove(KEY_USER_AVATAR)
            .remove(KEY_NOTIF_INIT)
            .remove(KEY_SEEN_NOTIFS)
            .remove(KEY_SEEN_ORDERED)
            .apply()
    }

    private companion object {
        const val KEY_TOKEN = "access_token"
        const val KEY_BASE_URL = "base_url"
        const val KEY_NOTIF_PROMPTED = "notif_prompted"
        const val KEY_NOTIF_INIT = "notif_initialized"
        const val KEY_SEEN_ORDERED = "notification_history"
        const val KEY_SEEN_NOTIFS = "seen_notification_ids"
        const val KEY_USER_ID = "user_id"
        const val KEY_USER_EMAIL = "user_email"
        const val KEY_USER_NAME = "user_name"
        const val KEY_USER_ROLE = "user_role"
        const val KEY_USER_STATUS = "user_status"
        const val KEY_USER_AVATAR = "user_avatar"
    }
}

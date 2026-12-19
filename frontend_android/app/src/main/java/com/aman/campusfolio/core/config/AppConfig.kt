package com.aman.campusfolio.core.config

/**
 * Central API configuration.
 * Default targets the Android Emulator loopback alias to localhost:8000.
 * Users can override this at runtime for physical devices on the same LAN.
 */
object AppConfig {
    const val DEFAULT_BASE_URL = "http://10.0.2.2:8000"
    const val API_PREFIX = "/api/v1/"

    fun normalizeBaseUrl(raw: String): String {
        val cleaned = raw.trim().trimEnd('/')
        return if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) cleaned
        else "http://$cleaned"
    }

    fun resolveMediaUrl(baseUrl: String, path: String?): String? {
        if (path.isNullOrBlank()) return null
        if (path.startsWith("http://") || path.startsWith("https://")) return path
        return "${normalizeBaseUrl(baseUrl)}${if (path.startsWith("/")) path else "/$path"}"
    }
}

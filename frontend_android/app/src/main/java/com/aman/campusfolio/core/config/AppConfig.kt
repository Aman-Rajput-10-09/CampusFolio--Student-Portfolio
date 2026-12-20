package com.aman.campusfolio.core.config

/**
 * Central API configuration.
 * Default targets the deployed Vercel backend.
 * Users can override this at runtime (e.g. http://10.0.2.2:8000 for local emulator).
 */
object AppConfig {
    const val DEFAULT_BASE_URL = "https://backend-omega-puce-28.vercel.app"
    const val DEFAULT_WEB_URL = "https://frontend-opal-three-39.vercel.app"
    const val API_PREFIX = "/api/v1/"

    fun normalizeBaseUrl(raw: String): String {
        val cleaned = raw.trim().trimEnd('/')
        return if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) cleaned
        else "http://$cleaned"
    }

    fun resolveMediaUrl(baseUrl: String, path: String?): String? {
        if (path.isNullOrBlank()) return null
        if (path.startsWith("http://") || path.startsWith("https://")) return path
        if (path.startsWith("/assets/")) {
            return "${DEFAULT_WEB_URL}$path"
        }
        return "${normalizeBaseUrl(baseUrl)}${if (path.startsWith("/")) path else "/$path"}"
    }
}

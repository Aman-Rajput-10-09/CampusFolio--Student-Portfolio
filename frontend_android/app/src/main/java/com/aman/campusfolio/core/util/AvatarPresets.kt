package com.aman.campusfolio.core.util

import androidx.compose.ui.graphics.Color

data class AvatarPalette(
    val bgTop: Color,
    val bgBottom: Color,
    val fg: Color,
)

object AvatarPresets {
    val PRESET_PATHS = listOf(
        "/assets/portraits/dev.svg",
        "/assets/portraits/maya.svg",
        "/assets/portraits/tara.svg",
        "/assets/portraits/zain.svg",
        "/assets/portraits/aarav.svg",
        "/assets/portraits/ananya.svg",
        "/assets/portraits/kabir.svg",
        "/assets/portraits/meera.svg",
        "/assets/portraits/rohan.svg",
        "/assets/portraits/priya.svg",
        "/assets/portraits/vikram.svg",
        "/assets/portraits/isha.svg",
    )

    private val PALETTES = listOf(
        AvatarPalette(Color(0xFF0F766E), Color(0xFF14B8A6), Color.White),
        AvatarPalette(Color(0xFF1D4ED8), Color(0xFF38BDF8), Color.White),
        AvatarPalette(Color(0xFF4338CA), Color(0xFF818CF8), Color.White),
        AvatarPalette(Color(0xFF0F4C5C), Color(0xFF2A9D8F), Color.White),
        AvatarPalette(Color(0xFFB45309), Color(0xFFF59E0B), Color.White),
        AvatarPalette(Color(0xFFBE185D), Color(0xFFF472B6), Color.White),
        AvatarPalette(Color(0xFF1E293B), Color(0xFF475569), Color.White),
        AvatarPalette(Color(0xFF047857), Color(0xFF34D399), Color.White),
    )

    fun paletteFor(seed: String): AvatarPalette {
        val clean = seed.trim().lowercase().ifEmpty { "campusfolio" }
        var hash = 0
        for (ch in clean) hash = (hash * 31 + ch.code) and 0x7FFFFFFF
        return PALETTES[hash % PALETTES.size]
    }

    fun initialsFor(name: String): String {
        return name.trim()
            .split(Regex("\\s+"))
            .filter { it.isNotEmpty() }
            .take(2)
            .joinToString("") { it.first().uppercase() }
            .ifEmpty { "?" }
    }

    fun isUploadedPhoto(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        return url.startsWith("/uploads/") ||
            ((url.startsWith("http://") || url.startsWith("https://")) && !url.contains("/assets/portraits/"))
    }
}

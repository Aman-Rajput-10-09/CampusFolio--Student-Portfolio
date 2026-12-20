package com.aman.campusfolio.core.util

import androidx.compose.ui.graphics.Color
import com.aman.campusfolio.R

data class AvatarPalette(
    val bgTop: Color,
    val bgBottom: Color,
    val fg: Color,
)

object AvatarPresets {
    private val portraits = mapOf(
        "/assets/portraits/dev.svg" to R.drawable.portrait_dev,
        "/assets/portraits/maya.svg" to R.drawable.portrait_maya,
        "/assets/portraits/tara.svg" to R.drawable.portrait_tara,
        "/assets/portraits/zain.svg" to R.drawable.portrait_zain,
        "/assets/portraits/aarav.svg" to R.drawable.portrait_aarav,
        "/assets/portraits/ananya.svg" to R.drawable.portrait_ananya,
        "/assets/portraits/kabir.svg" to R.drawable.portrait_kabir,
        "/assets/portraits/meera.svg" to R.drawable.portrait_meera,
        "/assets/portraits/rohan.svg" to R.drawable.portrait_rohan,
        "/assets/portraits/priya.svg" to R.drawable.portrait_priya,
        "/assets/portraits/vikram.svg" to R.drawable.portrait_vikram,
        "/assets/portraits/isha.svg" to R.drawable.portrait_isha,
    )

    val paths = portraits.keys.toList()

    fun presetPath(url: String?): String? {
        val path = url?.substringBefore('?')?.substringBefore('#') ?: return null
        return paths.firstOrNull { path == it || (path.startsWith("https://") || path.startsWith("http://")) && path.endsWith(it) }
    }

    fun drawable(url: String?) = portraits[presetPath(url)]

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
}

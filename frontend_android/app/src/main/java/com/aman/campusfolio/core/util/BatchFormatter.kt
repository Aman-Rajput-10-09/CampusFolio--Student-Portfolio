package com.aman.campusfolio.core.util

object BatchFormatter {
    val BATCH_OPTIONS = listOf(
        "2026-30",
        "2025-29",
        "2024-28",
        "2023-27",
        "2022-26",
        "2026-28",
        "2025-27",
    )

    fun format(batch: String?, yearOfStudy: Int? = null): String {
        val cleaned = batch?.trim().orEmpty()
        if (cleaned.isNotEmpty()) return "Batch $cleaned"
        if (yearOfStudy != null && yearOfStudy > 0) return "Year $yearOfStudy"
        return ""
    }
}

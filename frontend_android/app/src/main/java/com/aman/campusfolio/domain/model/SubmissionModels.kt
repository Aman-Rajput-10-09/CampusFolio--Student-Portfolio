package com.aman.campusfolio.domain.model

data class CatalogSection(
    val name: String,
    val group: String,
    val layout: String,
    val fields: List<String>,
)

data class ContributionEntry(
    val id: String,
    val version: Int,
    val section: String,
    val academicYear: String,
    val department: String,
    val title: String,
    val credit: String,
    val body: String,
    val details: Map<String, String>,
    val evidence: String,
    val status: String,
    val feedback: String,
    val author: String,
)

data class ContributionsDashboard(
    val catalog: List<CatalogSection>,
    val entries: List<ContributionEntry>,
)

data class TeamMember(
    val name: String,
    val rollNumber: String,
    val department: String,
    val batch: String,
    val role: String,
    val headline: String,
    val avatarPath: String,
    val skills: List<String>,
    val githubUrl: String? = null,
    val linkedinUrl: String? = null,
    val portfolioUrl: String? = null,
)

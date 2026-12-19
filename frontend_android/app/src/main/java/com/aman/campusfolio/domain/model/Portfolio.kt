package com.aman.campusfolio.domain.model

data class Project(
    val id: String,
    val title: String,
    val description: String,
    val techStack: List<String>,
    val repoUrl: String? = null,
    val liveUrl: String? = null,
    val sharedAt: String? = null,
)

data class Achievement(
    val id: String,
    val title: String,
    val category: String,
    val issuer: String,
    val description: String,
    val achievedOn: String? = null,
    val imageUrl: String? = null,
    val sharedAt: String? = null,
)

data class StudentPortfolio(
    val id: String,
    val userId: String,
    val fullName: String,
    val email: String,
    val rollNumber: String,
    val department: String,
    val programme: String? = null,
    val yearOfStudy: Int,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String,
    val bio: String,
    val skills: List<String>,
    val githubUrl: String? = null,
    val linkedinUrl: String? = null,
    val portfolioUrl: String? = null,
    val avatarUrl: String? = null,
    val resumeSummary: String = "",
    val projects: List<Project> = emptyList(),
    val achievements: List<Achievement> = emptyList(),
)

data class PeerSummary(
    val studentId: String,
    val fullName: String,
    val department: String,
    val programme: String? = null,
    val yearOfStudy: Int,
    val batch: String? = null,
    val headline: String,
    val skills: List<String>,
    val avatarUrl: String? = null,
    val githubUrl: String? = null,
    val linkedinUrl: String? = null,
    val portfolioUrl: String? = null,
    val projectCount: Int,
    val achievementCount: Int,
)

data class PeerPortfolio(
    val studentId: String,
    val fullName: String,
    val department: String,
    val programme: String? = null,
    val yearOfStudy: Int,
    val batch: String? = null,
    val headline: String,
    val bio: String,
    val skills: List<String>,
    val avatarUrl: String? = null,
    val githubUrl: String? = null,
    val linkedinUrl: String? = null,
    val portfolioUrl: String? = null,
    val projects: List<Project>,
    val achievements: List<Achievement>,
)

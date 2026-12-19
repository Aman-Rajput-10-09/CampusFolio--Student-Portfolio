package com.aman.campusfolio.domain.model

data class StudentSummary(
    val studentId: String,
    val fullName: String,
    val email: String,
    val rollNumber: String,
    val department: String,
    val yearOfStudy: Int,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String,
    val skills: List<String>,
    val avatarUrl: String? = null,
    val projectCount: Int,
    val achievementCount: Int,
)

data class RagSnippet(
    val sourceType: String,
    val content: String,
    val score: Double,
)

data class RagStudentMatch(
    val studentId: String,
    val fullName: String,
    val department: String,
    val yearOfStudy: Int,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String,
    val skills: List<String>,
    val avatarUrl: String? = null,
    val matchScore: Double,
    val snippets: List<RagSnippet>,
)

data class RagQueryResult(
    val query: String,
    val answer: String,
    val results: List<RagStudentMatch>,
    val department: String? = null,
    val minCgpa: Double? = null,
    val topK: Int = 5,
)

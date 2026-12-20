package com.aman.campusfolio.domain.repository

import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.domain.model.Achievement
import com.aman.campusfolio.domain.model.ContributionEntry
import com.aman.campusfolio.domain.model.ContributionsDashboard
import com.aman.campusfolio.domain.model.FeedPage
import com.aman.campusfolio.domain.model.Notice
import com.aman.campusfolio.domain.model.NotificationFeed
import com.aman.campusfolio.domain.model.PeerPortfolio
import com.aman.campusfolio.domain.model.PeerSummary
import com.aman.campusfolio.domain.model.Project
import com.aman.campusfolio.domain.model.RagQueryResult
import com.aman.campusfolio.domain.model.StudentPortfolio
import com.aman.campusfolio.domain.model.StudentSummary
import com.aman.campusfolio.domain.model.TopSkill
import com.aman.campusfolio.domain.model.User

interface AuthRepository {
    suspend fun registrationDepartments(): NetworkResult<List<String>>
    suspend fun login(email: String, password: String): NetworkResult<User>
    suspend fun registerStudent(
        fullName: String,
        email: String,
        password: String,
        department: String,
        rollNumber: String,
        batch: String,
    ): NetworkResult<User>
    suspend fun registerFaculty(
        fullName: String,
        email: String,
        password: String,
        department: String,
        employeeId: String,
        designation: String,
        specialization: String,
    ): NetworkResult<User>
    suspend fun fetchMe(): NetworkResult<User>
    suspend fun uploadAvatar(bytes: ByteArray): NetworkResult<User>
    suspend fun updateAvatar(avatarUrl: String?): NetworkResult<User>
    fun getCachedUser(): User?
    fun getToken(): String?
    fun logout()
}

interface CampusRepository {
    suspend fun fetchFeed(topic: String, page: Int, query: String): NetworkResult<FeedPage>
    suspend fun fetchNotices(): NetworkResult<List<Notice>>
    suspend fun postNotice(title: String, body: String, days: Int): NetworkResult<Notice>
    suspend fun deleteNotice(noticeId: String): NetworkResult<Unit>
    suspend fun fetchTopSkills(limit: Int = 8): NetworkResult<List<TopSkill>>
    suspend fun toggleSharing(kind: String, entryId: String, shareOnFeed: Boolean): NetworkResult<Unit>
}

interface PortfolioRepository {
    suspend fun fetchMyPortfolio(): NetworkResult<StudentPortfolio>
    suspend fun updateProfile(
        department: String,
        programme: String?,
        batch: String?,
        cgpa: Double?,
        headline: String,
        bio: String,
        skills: List<String>,
        githubUrl: String?,
        linkedinUrl: String?,
        portfolioUrl: String?,
        resumeSummary: String,
        avatarUrl: String? = null,
        updateAvatar: Boolean = false,
    ): NetworkResult<StudentPortfolio>
    suspend fun addProject(
        title: String,
        description: String,
        techStack: List<String>,
        repoUrl: String?,
        liveUrl: String?,
        shareOnFeed: Boolean,
    ): NetworkResult<Project>
    suspend fun deleteProject(projectId: String): NetworkResult<Unit>
    suspend fun addAchievement(
        title: String,
        category: String,
        issuer: String,
        description: String,
        achievedOn: String?,
        shareOnFeed: Boolean,
    ): NetworkResult<Achievement>
    suspend fun uploadCertificate(id: String, bytes: ByteArray): NetworkResult<Achievement>
    suspend fun deleteAchievement(achievementId: String): NetworkResult<Unit>
    suspend fun fetchPeerDirectory(
        query: String?,
        department: String?,
        batch: String?,
        skill: String?,
    ): NetworkResult<List<PeerSummary>>
    suspend fun fetchPeerPortfolio(studentId: String): NetworkResult<PeerPortfolio>
}

interface FacultyRepository {
    suspend fun searchStudents(
        query: String?,
        department: String?,
        batch: String?,
        minCgpa: Double?,
        skill: String?,
    ): NetworkResult<List<StudentSummary>>
    suspend fun fetchStudentPortfolio(studentId: String): NetworkResult<StudentPortfolio>
    suspend fun queryRag(
        query: String,
        topK: Int,
        department: String?,
        minCgpa: Double?,
    ): NetworkResult<RagQueryResult>
}

interface SubmissionRepository {
    suspend fun fetchDashboard(): NetworkResult<ContributionsDashboard>
    suspend fun createSubmission(
        section: String,
        academicYear: String,
        title: String,
        credit: String,
        body: String,
        details: Map<String, String>,
        evidence: String,
        status: String,
    ): NetworkResult<ContributionEntry>
    suspend fun updateSubmission(
        id: String,
        version: Int,
        section: String,
        academicYear: String,
        title: String,
        credit: String,
        body: String,
        details: Map<String, String>,
        evidence: String,
        status: String,
    ): NetworkResult<ContributionEntry>
}

interface NotificationRepository {
    suspend fun fetchNotifications(limit: Int = 25): NetworkResult<NotificationFeed>
    suspend fun markRead(notificationId: String): NetworkResult<Unit>
    suspend fun markAllRead(): NetworkResult<Unit>
}

package com.aman.campusfolio.data.repository

import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.core.network.safeApiCall
import com.aman.campusfolio.core.storage.TokenStore
import com.aman.campusfolio.data.remote.AuthApi
import com.aman.campusfolio.data.remote.CampusApi
import com.aman.campusfolio.data.remote.FacultyApi
import com.aman.campusfolio.data.remote.NotificationApi
import com.aman.campusfolio.data.remote.StudentApi
import com.aman.campusfolio.data.remote.SubmissionApi
import com.aman.campusfolio.data.remote.dto.AchievementCreateDto
import com.aman.campusfolio.data.remote.dto.AvatarUpdateRequestDto
import com.aman.campusfolio.data.remote.dto.LoginRequestDto
import com.aman.campusfolio.data.remote.dto.NoticeCreateDto
import com.aman.campusfolio.data.remote.dto.ProjectCreateDto
import com.aman.campusfolio.data.remote.dto.RagRequestDto
import com.aman.campusfolio.data.remote.dto.RegisterRequestDto
import com.aman.campusfolio.data.remote.dto.SharingDto
import com.aman.campusfolio.data.remote.dto.SubmissionWriteDto
import com.aman.campusfolio.domain.model.ContributionEntry
import com.aman.campusfolio.domain.model.User
import com.aman.campusfolio.domain.model.UserRole
import com.aman.campusfolio.domain.repository.AuthRepository
import com.aman.campusfolio.domain.repository.CampusRepository
import com.aman.campusfolio.domain.repository.FacultyRepository
import com.aman.campusfolio.domain.repository.NotificationRepository
import com.aman.campusfolio.domain.repository.PortfolioRepository
import com.aman.campusfolio.domain.repository.SubmissionRepository

import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody

private fun imagePart(bytes: ByteArray) = MultipartBody.Part.createFormData(
    "file", "upload.jpg", bytes.toRequestBody("image/jpeg".toMediaType()),
)

class AuthRepositoryImpl(
    private val api: AuthApi,
    private val tokenStore: TokenStore,
) : AuthRepository {
    override suspend fun registrationDepartments() = safeApiCall {
        api.registrationOptions().departments
    }

    override suspend fun login(email: String, password: String): NetworkResult<User> {
        val result = safeApiCall { api.login(LoginRequestDto(email.trim(), password)) }
        return when (result) {
            is NetworkResult.Success -> {
                val user = result.data.user.toDomain()
                if (user.role == UserRole.ADMIN) {
                    NetworkResult.Error(
                        "Admin accounts are managed on the CampusFolio web portal. Please sign in with a Student or Faculty account.",
                    )
                } else {
                    tokenStore.token = result.data.accessToken
                    tokenStore.saveUser(user)
                    NetworkResult.Success(user)
                }
            }
            is NetworkResult.Error -> result
        }
    }

    override suspend fun registerStudent(
        fullName: String,
        email: String,
        password: String,
        department: String,
        rollNumber: String,
        batch: String,
    ) = safeApiCall {
        api.register(
            RegisterRequestDto(
                email = email.trim(),
                fullName = fullName.trim(),
                password = password,
                role = "student",
                department = department.trim(),
                rollNumber = rollNumber.trim(),
                batch = batch.trim(),
            ),
        ).toDomain()
    }

    override suspend fun registerFaculty(
        fullName: String,
        email: String,
        password: String,
        department: String,
        employeeId: String,
        designation: String,
        specialization: String,
    ) = safeApiCall {
        api.register(
            RegisterRequestDto(
                email = email.trim(),
                fullName = fullName.trim(),
                password = password,
                role = "faculty",
                department = department.trim(),
                employeeId = employeeId.trim(),
                designation = designation.trim().ifEmpty { "Assistant Professor" },
                specialization = specialization.trim(),
            ),
        ).toDomain()
    }

    override suspend fun fetchMe(): NetworkResult<User> {
        val result = safeApiCall { api.me().toDomain() }
        if (result is NetworkResult.Success) {
            if (result.data.role == UserRole.ADMIN) {
                tokenStore.clearSession()
                return NetworkResult.Error("Admin accounts are available on the web portal only.")
            }
            tokenStore.saveUser(result.data)
        }
        return result
    }

    override suspend fun uploadAvatar(bytes: ByteArray): NetworkResult<User> {
        val result = safeApiCall { api.uploadAvatar(imagePart(bytes)).toDomain() }
        if (result is NetworkResult.Success) tokenStore.saveUser(result.data)
        return result
    }

    override suspend fun updateAvatar(avatarUrl: String?): NetworkResult<User> {
        val result = safeApiCall { api.updateAvatar(AvatarUpdateRequestDto(avatarUrl)).toDomain() }
        if (result is NetworkResult.Success) tokenStore.saveUser(result.data)
        return result
    }

    override fun getCachedUser(): User? = tokenStore.getCachedUser()
    override fun getToken(): String? = tokenStore.token
    override fun logout() = tokenStore.clearSession()
}

class CampusRepositoryImpl(private val api: CampusApi) : CampusRepository {
    override suspend fun fetchFeed(topic: String, page: Int, query: String) =
        safeApiCall { api.feed(topic, page, query).toDomain() }

    override suspend fun fetchNotices() = safeApiCall { api.notices().map { it.toDomain() } }

    override suspend fun postNotice(title: String, body: String, days: Int) =
        safeApiCall { api.postNotice(NoticeCreateDto(title.trim(), body.trim(), days)).toDomain() }

    override suspend fun deleteNotice(noticeId: String) = safeApiCall { api.deleteNotice(noticeId) }

    override suspend fun fetchTopSkills(limit: Int) =
        safeApiCall { api.topSkills(limit).map { it.toDomain() } }

    override suspend fun toggleSharing(kind: String, entryId: String, shareOnFeed: Boolean) =
        safeApiCall { api.updateSharing(kind, entryId, SharingDto(shareOnFeed)) }
}

class PortfolioRepositoryImpl(private val api: StudentApi) : PortfolioRepository {
    override suspend fun fetchMyPortfolio() = safeApiCall { api.myPortfolio().toDomain() }

    override suspend fun updateProfile(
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
        avatarUrl: String?,
        updateAvatar: Boolean,
    ) = safeApiCall {
        val payload = mutableMapOf<String, Any?>(
            "department" to department.trim(),
            "programme" to programme?.trim()?.ifEmpty { null },
            "batch" to batch?.trim()?.ifEmpty { null },
            "cgpa" to cgpa,
            "headline" to headline.trim(),
            "bio" to bio.trim(),
            "skills" to skills,
            "github_url" to githubUrl?.trim()?.ifEmpty { null },
            "linkedin_url" to linkedinUrl?.trim()?.ifEmpty { null },
            "portfolio_url" to portfolioUrl?.trim()?.ifEmpty { null },
            "resume_summary" to resumeSummary.trim(),
        )
        if (updateAvatar) payload["avatar_url"] = avatarUrl
        api.updatePortfolio(payload).toDomain()
    }

    override suspend fun addProject(
        title: String,
        description: String,
        techStack: List<String>,
        repoUrl: String?,
        liveUrl: String?,
        shareOnFeed: Boolean,
    ) = safeApiCall {
        api.addProject(
            ProjectCreateDto(
                title = title.trim(),
                description = description.trim(),
                techStack = techStack,
                repoUrl = repoUrl?.trim()?.ifEmpty { null },
                liveUrl = liveUrl?.trim()?.ifEmpty { null },
                shareOnFeed = shareOnFeed,
            ),
        ).toDomain()
    }

    override suspend fun deleteProject(projectId: String) =
        safeApiCall { api.deleteProject(projectId) }

    override suspend fun addAchievement(
        title: String,
        category: String,
        issuer: String,
        description: String,
        achievedOn: String?,
        shareOnFeed: Boolean,
    ) = safeApiCall {
        api.addAchievement(
            AchievementCreateDto(
                title = title.trim(),
                category = category.trim(),
                issuer = issuer.trim(),
                description = description.trim(),
                achievedOn = achievedOn?.trim()?.ifEmpty { null },
                shareOnFeed = shareOnFeed,
            ),
        ).toDomain()
    }

    override suspend fun uploadCertificate(id: String, bytes: ByteArray) =
        safeApiCall { api.uploadCertificate(id, imagePart(bytes)).toDomain() }

    override suspend fun deleteAchievement(achievementId: String) =
        safeApiCall { api.deleteAchievement(achievementId) }

    override suspend fun fetchPeerDirectory(
        query: String?,
        department: String?,
        batch: String?,
        skill: String?,
    ) = safeApiCall {
        api.peerDirectory(
            query = query?.trim()?.ifEmpty { null },
            department = department?.trim()?.ifEmpty { null },
            batch = batch?.trim()?.ifEmpty { null },
            skill = skill?.trim()?.ifEmpty { null },
        ).map { it.toDomain() }
    }

    override suspend fun fetchPeerPortfolio(studentId: String) =
        safeApiCall { api.peerPortfolio(studentId).toDomain() }
}

class FacultyRepositoryImpl(private val api: FacultyApi) : FacultyRepository {
    override suspend fun searchStudents(
        query: String?,
        department: String?,
        batch: String?,
        minCgpa: Double?,
        skill: String?,
    ) = safeApiCall {
        api.students(
            query = query?.trim()?.ifEmpty { null },
            department = department?.trim()?.ifEmpty { null },
            batch = batch?.trim()?.ifEmpty { null },
            minCgpa = minCgpa,
            skill = skill?.trim()?.ifEmpty { null },
        ).map { it.toDomain() }
    }

    override suspend fun fetchStudentPortfolio(studentId: String) =
        safeApiCall { api.studentDetail(studentId).toDomain() }

    override suspend fun queryRag(
        query: String,
        topK: Int,
        department: String?,
        minCgpa: Double?,
    ) = safeApiCall {
        val cleanDept = department?.trim()?.ifEmpty { null }
        api.queryRag(RagRequestDto(query.trim(), topK, cleanDept, minCgpa))
            .toDomain(cleanDept, minCgpa, topK)
    }
}

class SubmissionRepositoryImpl(private val api: SubmissionApi) : SubmissionRepository {
    override suspend fun fetchDashboard() = safeApiCall { api.dashboard().toDomain() }

    override suspend fun createSubmission(
        section: String,
        academicYear: String,
        title: String,
        credit: String,
        body: String,
        details: Map<String, String>,
        evidence: String,
        status: String,
    ) = safeApiCall {
        val e = api.create(
            SubmissionWriteDto(section, academicYear, title, credit, body, details, evidence, status),
        )
        ContributionEntry(
            e.id, e.version, e.section, e.academicYear, e.department, e.title,
            e.credit, e.body, e.details, e.evidence, e.status, e.feedback, "",
        )
    }

    override suspend fun updateSubmission(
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
    ) = safeApiCall {
        val e = api.update(
            id,
            SubmissionWriteDto(section, academicYear, title, credit, body, details, evidence, status, version),
        )
        ContributionEntry(
            e.id, e.version, e.section, e.academicYear, e.department, e.title,
            e.credit, e.body, e.details, e.evidence, e.status, e.feedback, "",
        )
    }
}

class NotificationRepositoryImpl(private val api: NotificationApi) : NotificationRepository {
    override suspend fun fetchNotifications(limit: Int) =
        safeApiCall { api.list(limit).toDomain() }

    override suspend fun markRead(notificationId: String) =
        safeApiCall { api.markRead(notificationId) }

    override suspend fun markAllRead() = safeApiCall { api.markAllRead() }
}

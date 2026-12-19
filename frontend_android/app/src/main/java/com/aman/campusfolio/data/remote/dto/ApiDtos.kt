package com.aman.campusfolio.data.remote.dto

import com.aman.campusfolio.domain.model.AccountStatus
import com.aman.campusfolio.domain.model.Achievement
import com.aman.campusfolio.domain.model.CatalogSection
import com.aman.campusfolio.domain.model.ContributionEntry
import com.aman.campusfolio.domain.model.ContributionsDashboard
import com.aman.campusfolio.domain.model.FeedPage
import com.aman.campusfolio.domain.model.FeedPost
import com.aman.campusfolio.domain.model.Notice
import com.aman.campusfolio.domain.model.NotificationFeed
import com.aman.campusfolio.domain.model.NotificationItem
import com.aman.campusfolio.domain.model.PeerPortfolio
import com.aman.campusfolio.domain.model.PeerSummary
import com.aman.campusfolio.domain.model.Project
import com.aman.campusfolio.domain.model.RagQueryResult
import com.aman.campusfolio.domain.model.RagSnippet
import com.aman.campusfolio.domain.model.RagStudentMatch
import com.aman.campusfolio.domain.model.StudentPortfolio
import com.aman.campusfolio.domain.model.StudentSummary
import com.aman.campusfolio.domain.model.TopSkill
import com.aman.campusfolio.domain.model.User
import com.aman.campusfolio.domain.model.UserRole
import com.google.gson.annotations.SerializedName

data class RegistrationOptionsDto(val departments: List<String> = emptyList())

data class LoginRequestDto(val email: String, val password: String)

data class RegisterRequestDto(
    val email: String,
    @SerializedName("full_name") val fullName: String,
    val password: String,
    val role: String,
    val department: String,
    @SerializedName("roll_number") val rollNumber: String? = null,
    @SerializedName("year_of_study") val yearOfStudy: Int? = null,
    val batch: String? = null,
    @SerializedName("employee_id") val employeeId: String? = null,
    val designation: String? = null,
    val specialization: String? = null,
)

data class AvatarUpdateRequestDto(@SerializedName("avatar_url") val avatarUrl: String?)

data class UserDto(
    val id: String,
    val email: String,
    @SerializedName("full_name") val fullName: String,
    val role: String,
    val status: String,
    @SerializedName("avatar_url") val avatarUrl: String? = null,
) {
    fun toDomain() = User(
        id = id,
        email = email,
        fullName = fullName,
        role = UserRole.fromWire(role),
        status = AccountStatus.fromWire(status),
        avatarUrl = avatarUrl,
    )
}

data class TokenResponseDto(
    @SerializedName("access_token") val accessToken: String,
    @SerializedName("token_type") val tokenType: String,
    val user: UserDto,
)

data class ProjectDto(
    val id: String,
    val title: String,
    val description: String = "",
    @SerializedName("tech_stack") val techStack: List<String> = emptyList(),
    @SerializedName("repo_url") val repoUrl: String? = null,
    @SerializedName("live_url") val liveUrl: String? = null,
    @SerializedName("shared_at") val sharedAt: String? = null,
) {
    fun toDomain() = Project(id, title, description, techStack, repoUrl, liveUrl, sharedAt)
}

data class AchievementDto(
    val id: String,
    val title: String,
    val category: String = "",
    val issuer: String = "",
    val description: String = "",
    @SerializedName("achieved_on") val achievedOn: String? = null,
    @SerializedName("image_url") val imageUrl: String? = null,
    @SerializedName("shared_at") val sharedAt: String? = null,
) {
    fun toDomain() = Achievement(id, title, category, issuer, description, achievedOn, imageUrl, sharedAt)
}

data class StudentPortfolioDto(
    val id: String,
    @SerializedName("user_id") val userId: String,
    @SerializedName("full_name") val fullName: String,
    val email: String,
    @SerializedName("roll_number") val rollNumber: String,
    val department: String,
    val programme: String? = null,
    @SerializedName("year_of_study") val yearOfStudy: Int = 1,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String = "",
    val bio: String = "",
    val skills: List<String> = emptyList(),
    @SerializedName("github_url") val githubUrl: String? = null,
    @SerializedName("linkedin_url") val linkedinUrl: String? = null,
    @SerializedName("portfolio_url") val portfolioUrl: String? = null,
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    @SerializedName("resume_summary") val resumeSummary: String = "",
    val projects: List<ProjectDto> = emptyList(),
    val achievements: List<AchievementDto> = emptyList(),
) {
    fun toDomain() = StudentPortfolio(
        id, userId, fullName, email, rollNumber, department, programme, yearOfStudy, batch, cgpa,
        headline, bio, skills, githubUrl, linkedinUrl, portfolioUrl, avatarUrl, resumeSummary,
        projects.map { it.toDomain() }, achievements.map { it.toDomain() },
    )
}

data class ProjectCreateDto(
    val title: String,
    val description: String,
    @SerializedName("tech_stack") val techStack: List<String>,
    @SerializedName("repo_url") val repoUrl: String?,
    @SerializedName("live_url") val liveUrl: String?,
    @SerializedName("share_on_feed") val shareOnFeed: Boolean,
)

data class AchievementCreateDto(
    val title: String,
    val category: String,
    val issuer: String,
    val description: String,
    @SerializedName("achieved_on") val achievedOn: String?,
    @SerializedName("share_on_feed") val shareOnFeed: Boolean,
)

data class PeerSummaryDto(
    @SerializedName("student_id") val studentId: String,
    @SerializedName("full_name") val fullName: String,
    val department: String,
    val programme: String? = null,
    @SerializedName("year_of_study") val yearOfStudy: Int = 1,
    val batch: String? = null,
    val headline: String = "",
    val skills: List<String> = emptyList(),
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    @SerializedName("github_url") val githubUrl: String? = null,
    @SerializedName("linkedin_url") val linkedinUrl: String? = null,
    @SerializedName("portfolio_url") val portfolioUrl: String? = null,
    @SerializedName("project_count") val projectCount: Int = 0,
    @SerializedName("achievement_count") val achievementCount: Int = 0,
) {
    fun toDomain() = PeerSummary(
        studentId, fullName, department, programme, yearOfStudy, batch, headline, skills,
        avatarUrl, githubUrl, linkedinUrl, portfolioUrl, projectCount, achievementCount,
    )
}

data class PeerPortfolioDto(
    @SerializedName("student_id") val studentId: String,
    @SerializedName("full_name") val fullName: String,
    val department: String,
    val programme: String? = null,
    @SerializedName("year_of_study") val yearOfStudy: Int = 1,
    val batch: String? = null,
    val headline: String = "",
    val bio: String = "",
    val skills: List<String> = emptyList(),
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    @SerializedName("github_url") val githubUrl: String? = null,
    @SerializedName("linkedin_url") val linkedinUrl: String? = null,
    @SerializedName("portfolio_url") val portfolioUrl: String? = null,
    val projects: List<ProjectDto> = emptyList(),
    val achievements: List<AchievementDto> = emptyList(),
) {
    fun toDomain() = PeerPortfolio(
        studentId, fullName, department, programme, yearOfStudy, batch, headline, bio, skills,
        avatarUrl, githubUrl, linkedinUrl, portfolioUrl,
        projects.map { it.toDomain() }, achievements.map { it.toDomain() },
    )
}

data class FeedPostDto(
    val id: String,
    val kind: String,
    val category: String = "",
    @SerializedName("author_name") val authorName: String,
    val department: String = "",
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    val title: String,
    val description: String = "",
    @SerializedName("shared_at") val sharedAt: String = "",
    @SerializedName("tech_stack") val techStack: List<String> = emptyList(),
    @SerializedName("repo_url") val repoUrl: String? = null,
    @SerializedName("live_url") val liveUrl: String? = null,
    val issuer: String? = null,
    @SerializedName("achieved_on") val achievedOn: String? = null,
) {
    fun toDomain() = FeedPost(
        id, kind, category, authorName, department, avatarUrl, title, description,
        sharedAt, techStack, repoUrl, liveUrl, issuer, achievedOn,
    )
}

data class ViewerDto(
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    val department: String? = null,
)

data class FeedPageDto(
    val posts: List<FeedPostDto> = emptyList(),
    @SerializedName("has_more") val hasMore: Boolean = false,
    val viewer: ViewerDto? = null,
) {
    fun toDomain() = FeedPage(
        posts = posts.map { it.toDomain() },
        hasMore = hasMore,
        viewerDepartment = viewer?.department,
        viewerAvatarUrl = viewer?.avatarUrl,
    )
}

data class SharingDto(@SerializedName("share_on_feed") val shareOnFeed: Boolean)

data class NoticeDto(
    val id: String,
    val title: String,
    val body: String,
    @SerializedName("author_name") val authorName: String,
    val designation: String,
    @SerializedName("posted_at") val postedAt: String,
    @SerializedName("expires_at") val expiresAt: String,
    @SerializedName("can_remove") val canRemove: Boolean = false,
) {
    fun toDomain() = Notice(id, title, body, authorName, designation, postedAt, expiresAt, canRemove)
}

data class NoticeCreateDto(val title: String, val body: String, val days: Int)

data class TopSkillDto(val skill: String, val count: Int) {
    fun toDomain() = TopSkill(skill, count)
}

data class StudentSummaryDto(
    @SerializedName("student_id") val studentId: String,
    @SerializedName("full_name") val fullName: String,
    val email: String = "",
    @SerializedName("roll_number") val rollNumber: String = "",
    val department: String = "",
    @SerializedName("year_of_study") val yearOfStudy: Int = 1,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String = "",
    val skills: List<String> = emptyList(),
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    @SerializedName("project_count") val projectCount: Int = 0,
    @SerializedName("achievement_count") val achievementCount: Int = 0,
) {
    fun toDomain() = StudentSummary(
        studentId, fullName, email, rollNumber, department, yearOfStudy, batch, cgpa,
        headline, skills, avatarUrl, projectCount, achievementCount,
    )
}

data class RagRequestDto(
    val query: String,
    @SerializedName("top_k") val topK: Int,
    val department: String? = null,
    @SerializedName("min_cgpa") val minCgpa: Double? = null,
)

data class RagSnippetDto(
    @SerializedName("source_type") val sourceType: String,
    val content: String,
    val score: Double = 0.0,
)

data class RagStudentMatchDto(
    @SerializedName("student_id") val studentId: String,
    @SerializedName("full_name") val fullName: String,
    val department: String = "",
    @SerializedName("year_of_study") val yearOfStudy: Int = 1,
    val batch: String? = null,
    val cgpa: Double? = null,
    val headline: String = "",
    val skills: List<String> = emptyList(),
    @SerializedName("avatar_url") val avatarUrl: String? = null,
    @SerializedName("match_score") val matchScore: Double = 0.0,
    @SerializedName("matched_snippets") val matchedSnippets: List<RagSnippetDto> = emptyList(),
)

data class RagQueryResponseDto(
    val query: String,
    val answer: String,
    val results: List<RagStudentMatchDto> = emptyList(),
) {
    fun toDomain(dept: String?, minCgpa: Double?, topK: Int) = RagQueryResult(
        query = query,
        answer = answer,
        department = dept,
        minCgpa = minCgpa,
        topK = topK,
        results = results.map { r ->
            RagStudentMatch(
                r.studentId, r.fullName, r.department, r.yearOfStudy, r.batch, r.cgpa,
                r.headline, r.skills, r.avatarUrl, r.matchScore,
                r.matchedSnippets.map { RagSnippet(it.sourceType, it.content, it.score) },
            )
        },
    )
}

data class CatalogMetaDto(
    val group: String = "",
    val layout: String = "",
    val fields: List<String> = emptyList(),
)

data class SubmissionEntryDto(
    val id: String,
    val version: Int = 1,
    val section: String,
    @SerializedName("academic_year") val academicYear: String,
    val department: String = "",
    val title: String,
    val credit: String = "",
    val body: String = "",
    val details: Map<String, String> = emptyMap(),
    val evidence: String = "",
    val status: String = "draft",
    val feedback: String = "",
)

data class SubmissionRowDto(
    val entry: SubmissionEntryDto,
    val author: String = "",
)

data class SubmissionsDashboardDto(
    val catalog: Map<String, CatalogMetaDto> = emptyMap(),
    val entries: List<SubmissionRowDto> = emptyList(),
) {
    fun toDomain() = ContributionsDashboard(
        catalog = catalog.map { (name, meta) ->
            CatalogSection(name, meta.group, meta.layout, meta.fields)
        },
        entries = entries.map { row ->
            val e = row.entry
            ContributionEntry(
                e.id, e.version, e.section, e.academicYear, e.department, e.title,
                e.credit, e.body, e.details, e.evidence, e.status, e.feedback, row.author,
            )
        },
    )
}

data class SubmissionWriteDto(
    val section: String,
    @SerializedName("academic_year") val academicYear: String,
    val title: String,
    val credit: String,
    val body: String,
    val details: Map<String, String>,
    val evidence: String,
    val status: String,
    val version: Int? = null,
)

data class NotificationItemDto(
    val id: String,
    val kind: String,
    val title: String,
    val message: String = "",
    val link: String = "/campus",
    @SerializedName("is_read") val isRead: Boolean = false,
    @SerializedName("created_at") val createdAt: String = "",
) {
    fun toDomain() = NotificationItem(id, kind, title, message, link, isRead, createdAt)
}

data class NotificationFeedDto(
    val items: List<NotificationItemDto> = emptyList(),
    @SerializedName("unread_count") val unreadCount: Int = 0,
) {
    fun toDomain() = NotificationFeed(items.map { it.toDomain() }, unreadCount)
}

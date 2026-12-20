package com.aman.campusfolio.data.remote

import com.aman.campusfolio.data.remote.dto.AchievementCreateDto
import com.aman.campusfolio.data.remote.dto.AchievementDto
import com.aman.campusfolio.data.remote.dto.AvatarUpdateRequestDto
import com.aman.campusfolio.data.remote.dto.FeedPageDto
import com.aman.campusfolio.data.remote.dto.LoginRequestDto
import com.aman.campusfolio.data.remote.dto.NoticeCreateDto
import com.aman.campusfolio.data.remote.dto.NoticeDto
import com.aman.campusfolio.data.remote.dto.NotificationFeedDto
import com.aman.campusfolio.data.remote.dto.PeerPortfolioDto
import com.aman.campusfolio.data.remote.dto.PeerSummaryDto
import com.aman.campusfolio.data.remote.dto.ProjectCreateDto
import com.aman.campusfolio.data.remote.dto.ProjectDto
import com.aman.campusfolio.data.remote.dto.RagQueryResponseDto
import com.aman.campusfolio.data.remote.dto.RagRequestDto
import com.aman.campusfolio.data.remote.dto.RegisterRequestDto
import com.aman.campusfolio.data.remote.dto.RegistrationOptionsDto
import com.aman.campusfolio.data.remote.dto.SharingDto
import com.aman.campusfolio.data.remote.dto.StudentPortfolioDto
import com.aman.campusfolio.data.remote.dto.StudentSummaryDto
import com.aman.campusfolio.data.remote.dto.SubmissionEntryDto
import com.aman.campusfolio.data.remote.dto.SubmissionWriteDto
import com.aman.campusfolio.data.remote.dto.SubmissionsDashboardDto
import com.aman.campusfolio.data.remote.dto.TokenResponseDto
import com.aman.campusfolio.data.remote.dto.TopSkillDto
import com.aman.campusfolio.data.remote.dto.UserDto
import okhttp3.MultipartBody
import retrofit2.http.Multipart
import retrofit2.http.Part
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query

interface AuthApi {
    @GET("auth/registration-options")
    suspend fun registrationOptions(): RegistrationOptionsDto

    @POST("auth/login")
    suspend fun login(@Body payload: LoginRequestDto): TokenResponseDto

    @POST("auth/register")
    suspend fun register(@Body payload: RegisterRequestDto): UserDto

    @GET("auth/me")
    suspend fun me(): UserDto

    @Multipart
    @POST("auth/me/avatar")
    suspend fun uploadAvatar(@Part file: MultipartBody.Part): UserDto

    @PATCH("auth/me/avatar")
    suspend fun updateAvatar(@Body payload: AvatarUpdateRequestDto): UserDto
}

interface CampusApi {
    @GET("campus/feed")
    suspend fun feed(
        @Query("topic") topic: String,
        @Query("page") page: Int,
        @Query("q") query: String,
        @Query("size") size: Int = 12,
    ): FeedPageDto

    @GET("campus/notices")
    suspend fun notices(): List<NoticeDto>

    @POST("campus/notices")
    suspend fun postNotice(@Body payload: NoticeCreateDto): NoticeDto

    @DELETE("campus/notices/{id}")
    suspend fun deleteNotice(@Path("id") id: String)

    @GET("campus/top-skills")
    suspend fun topSkills(@Query("limit") limit: Int = 8): List<TopSkillDto>

    @PUT("campus/sharing/{kind}/{id}")
    suspend fun updateSharing(
        @Path("kind") kind: String,
        @Path("id") id: String,
        @Body payload: SharingDto,
    )
}

interface StudentApi {
    @GET("students/me/portfolio")
    suspend fun myPortfolio(): StudentPortfolioDto

    @PUT("students/me/portfolio")
    suspend fun updatePortfolio(@Body payload: Map<String, @JvmSuppressWildcards Any?>): StudentPortfolioDto

    @POST("students/me/projects")
    suspend fun addProject(@Body payload: ProjectCreateDto): ProjectDto

    @DELETE("students/me/projects/{id}")
    suspend fun deleteProject(@Path("id") id: String)

    @POST("students/me/achievements")
    suspend fun addAchievement(@Body payload: AchievementCreateDto): AchievementDto

    @Multipart
    @POST("students/me/achievements/{id}/image")
    suspend fun uploadCertificate(@Path("id") id: String, @Part file: MultipartBody.Part): AchievementDto

    @DELETE("students/me/achievements/{id}")
    suspend fun deleteAchievement(@Path("id") id: String)

    @GET("students/directory")
    suspend fun peerDirectory(
        @Query("q") query: String? = null,
        @Query("department") department: String? = null,
        @Query("batch") batch: String? = null,
        @Query("skill") skill: String? = null,
    ): List<PeerSummaryDto>

    @GET("students/directory/{id}")
    suspend fun peerPortfolio(@Path("id") studentId: String): PeerPortfolioDto
}

interface FacultyApi {
    @GET("faculty/students")
    suspend fun students(
        @Query("q") query: String? = null,
        @Query("department") department: String? = null,
        @Query("batch") batch: String? = null,
        @Query("min_cgpa") minCgpa: Double? = null,
        @Query("skill") skill: String? = null,
    ): List<StudentSummaryDto>

    @GET("faculty/students/{id}")
    suspend fun studentDetail(@Path("id") studentId: String): StudentPortfolioDto

    @POST("faculty/rag/query")
    suspend fun queryRag(@Body payload: RagRequestDto): RagQueryResponseDto
}

interface SubmissionApi {
    @GET("submissions")
    suspend fun dashboard(): SubmissionsDashboardDto

    @POST("submissions")
    suspend fun create(@Body payload: SubmissionWriteDto): SubmissionEntryDto

    @PUT("submissions/{id}")
    suspend fun update(@Path("id") id: String, @Body payload: SubmissionWriteDto): SubmissionEntryDto
}

interface NotificationApi {
    @GET("notifications")
    suspend fun list(@Query("limit") limit: Int = 25): NotificationFeedDto

    @POST("notifications/{id}/read")
    suspend fun markRead(@Path("id") id: String)

    @POST("notifications/read-all")
    suspend fun markAllRead()
}

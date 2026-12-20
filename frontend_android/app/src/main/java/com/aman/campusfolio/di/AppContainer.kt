package com.aman.campusfolio.di

import android.content.Context
import com.aman.campusfolio.core.config.AppConfig
import com.aman.campusfolio.core.notifications.NotificationStreamClient
import com.aman.campusfolio.core.storage.TokenStore
import com.aman.campusfolio.data.remote.AuthApi
import com.aman.campusfolio.data.remote.CampusApi
import com.aman.campusfolio.data.remote.FacultyApi
import com.aman.campusfolio.data.remote.NotificationApi
import com.aman.campusfolio.data.remote.StudentApi
import com.aman.campusfolio.data.remote.SubmissionApi
import com.aman.campusfolio.data.repository.AuthRepositoryImpl
import com.aman.campusfolio.data.repository.CampusRepositoryImpl
import com.aman.campusfolio.data.repository.FacultyRepositoryImpl
import com.aman.campusfolio.data.repository.NotificationRepositoryImpl
import com.aman.campusfolio.data.repository.PortfolioRepositoryImpl
import com.aman.campusfolio.data.repository.SubmissionRepositoryImpl
import com.aman.campusfolio.domain.repository.AuthRepository
import com.aman.campusfolio.domain.repository.CampusRepository
import com.aman.campusfolio.domain.repository.FacultyRepository
import com.aman.campusfolio.domain.repository.NotificationRepository
import com.aman.campusfolio.domain.repository.PortfolioRepository
import com.aman.campusfolio.domain.repository.SubmissionRepository
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

/**
 * Manual Dependency Injection container following SOLID DIP:
 * ViewModels depend strictly on domain repository interfaces.
 */
class AppContainer(context: Context) {
    val photoResolver = context.applicationContext.contentResolver
    val tokenStore = TokenStore(context.applicationContext)
    val streamClient = NotificationStreamClient()

    private val authInterceptor = Interceptor { chain ->
        val builder = chain.request().newBuilder()
        tokenStore.token?.let { builder.header("Authorization", "Bearer $it") }
        chain.proceed(builder.build())
    }

    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(authInterceptor)
        .addInterceptor(
            HttpLoggingInterceptor().apply { level = HttpLoggingInterceptor.Level.BASIC },
        )
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    private var retrofit: Retrofit = buildRetrofit(tokenStore.baseUrl)

    private fun buildRetrofit(baseUrl: String): Retrofit =
        Retrofit.Builder()
            .baseUrl("${AppConfig.normalizeBaseUrl(baseUrl)}${AppConfig.API_PREFIX}")
            .client(okHttpClient)
            .addConverterFactory(GsonConverterFactory.create())
            .build()

    var authRepository: AuthRepository = createAuthRepo()
        private set
    var campusRepository: CampusRepository = createCampusRepo()
        private set
    var portfolioRepository: PortfolioRepository = createPortfolioRepo()
        private set
    var facultyRepository: FacultyRepository = createFacultyRepo()
        private set
    var submissionRepository: SubmissionRepository = createSubmissionRepo()
        private set
    var notificationRepository: NotificationRepository = createNotificationRepo()
        private set

    fun updateBaseUrl(newUrl: String) {
        tokenStore.baseUrl = newUrl
        retrofit = buildRetrofit(tokenStore.baseUrl)
        authRepository = createAuthRepo()
        campusRepository = createCampusRepo()
        portfolioRepository = createPortfolioRepo()
        facultyRepository = createFacultyRepo()
        submissionRepository = createSubmissionRepo()
        notificationRepository = createNotificationRepo()
    }

    private fun createAuthRepo(): AuthRepository =
        AuthRepositoryImpl(retrofit.create(AuthApi::class.java), tokenStore)

    private fun createCampusRepo(): CampusRepository =
        CampusRepositoryImpl(retrofit.create(CampusApi::class.java))

    private fun createPortfolioRepo(): PortfolioRepository =
        PortfolioRepositoryImpl(retrofit.create(StudentApi::class.java))

    private fun createFacultyRepo(): FacultyRepository =
        FacultyRepositoryImpl(retrofit.create(FacultyApi::class.java))

    private fun createSubmissionRepo(): SubmissionRepository =
        SubmissionRepositoryImpl(retrofit.create(SubmissionApi::class.java))

    private fun createNotificationRepo(): NotificationRepository =
        NotificationRepositoryImpl(retrofit.create(NotificationApi::class.java))
}

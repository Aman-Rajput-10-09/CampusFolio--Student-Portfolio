package com.aman.campusfolio.ui.auth

import android.net.Uri
import com.aman.campusfolio.core.util.uploadPhoto
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.User
import com.aman.campusfolio.domain.model.UserRole
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val avatarBusy: Boolean = false,
    val isCheckingSession: Boolean = true,
    val user: User? = null,
    val loading: Boolean = false,
    val error: String? = null,
    val adminMessage: String? = null,
    val registeredUser: User? = null,
    val allowedDepartments: List<String> = listOf("Information Technology"),
    val baseUrl: String = "",
)

class AuthViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(AuthUiState(baseUrl = container.tokenStore.baseUrl))
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    init {
        restoreSession()
        loadRegistrationDepartments()
    }

    private fun handleAuthError(error: NetworkResult.Error) {
        _state.update {
            if (error.adminWebOnly) {
                it.copy(user = null, loading = false, isCheckingSession = false, error = null, adminMessage = error.message)
            } else it.copy(loading = false, error = error.message)
        }
    }

    private fun restoreSession() {
        val token = container.authRepository.getToken()
        val cached = container.authRepository.getCachedUser()
        if (token.isNullOrBlank()) {
            _state.update { it.copy(isCheckingSession = false, user = null) }
            return
        }
        if (cached != null && cached.role != UserRole.ADMIN) {
            _state.update { it.copy(isCheckingSession = false, user = cached) }
        }
        viewModelScope.launch {
            when (val res = container.authRepository.fetchMe()) {
                is NetworkResult.Success -> _state.update { it.copy(isCheckingSession = false, user = res.data) }
                is NetworkResult.Error -> {
                    if (res.adminWebOnly) {
                        handleAuthError(res)
                    } else if (res.code == 401 || res.code == 403) {
                        container.authRepository.logout()
                        _state.update { it.copy(isCheckingSession = false, user = null) }
                    } else {
                        _state.update { it.copy(isCheckingSession = false) }
                    }
                }
            }
        }
    }

    fun loadRegistrationDepartments() {
        viewModelScope.launch {
            val res = container.authRepository.registrationDepartments()
            if (res is NetworkResult.Success && res.data.isNotEmpty()) {
                _state.update { it.copy(allowedDepartments = res.data) }
            }
        }
    }

    fun login(email: String, password: String) {
        if (email.isBlank() || password.isBlank()) {
            _state.update { it.copy(error = "Enter both email and password.") }
            return
        }
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val res = container.authRepository.login(email, password)) {
                is NetworkResult.Success -> _state.update {
                    it.copy(loading = false, user = res.data, error = null)
                }
                is NetworkResult.Error -> handleAuthError(res)
            }
        }
    }

    fun registerStudent(
        fullName: String,
        email: String,
        password: String,
        department: String,
        rollNumber: String,
        batch: String,
    ) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val res = container.authRepository.registerStudent(fullName, email, password, department, rollNumber, batch)) {
                is NetworkResult.Success -> _state.update { it.copy(loading = false, registeredUser = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(loading = false, error = res.message) }
            }
        }
    }

    fun registerFaculty(
        fullName: String,
        email: String,
        password: String,
        department: String,
        employeeId: String,
        designation: String,
        specialization: String,
    ) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (
                val res = container.authRepository.registerFaculty(
                    fullName, email, password, department, employeeId, designation, specialization,
                )
            ) {
                is NetworkResult.Success -> _state.update { it.copy(loading = false, registeredUser = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(loading = false, error = res.message) }
            }
        }
    }

    fun updateAvatar(avatarUrl: String?, photo: Uri?, onDone: () -> Unit = {}) {
        if (_state.value.avatarBusy) return
        _state.update { it.copy(avatarBusy = true, error = null) }
        viewModelScope.launch {
            val result = if (photo != null) {
                uploadPhoto(container.photoResolver, photo, 1024, container.authRepository::uploadAvatar)
            } else container.authRepository.updateAvatar(avatarUrl)
            _state.update { it.copy(avatarBusy = false) }
            when (val res = result) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(user = res.data) }
                    onDone()
                }
                is NetworkResult.Error -> handleAuthError(res)
            }
        }
    }

    fun updateBaseUrl(newUrl: String) {
        container.updateBaseUrl(newUrl)
        _state.update { it.copy(baseUrl = container.tokenStore.baseUrl, error = null) }
        loadRegistrationDepartments()
    }

    fun clearTransient() {
        _state.update { it.copy(error = null, registeredUser = null, adminMessage = null) }
    }

    fun logout() {
        container.authRepository.logout()
        _state.update { AuthUiState(isCheckingSession = false, allowedDepartments = it.allowedDepartments, baseUrl = it.baseUrl) }
    }
}

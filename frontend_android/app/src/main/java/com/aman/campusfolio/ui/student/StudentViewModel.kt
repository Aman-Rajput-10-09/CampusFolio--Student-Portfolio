package com.aman.campusfolio.ui.student

import android.net.Uri
import com.aman.campusfolio.core.util.uploadPhoto
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.PeerPortfolio
import com.aman.campusfolio.domain.model.PeerSummary
import com.aman.campusfolio.domain.model.StudentPortfolio
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class StudentUiState(
    val profile: StudentPortfolio? = null,
    val loadingProfile: Boolean = false,
    val busy: Boolean = false,
    val message: String? = null,
    val error: String? = null,
    // Peer directory
    val peers: List<PeerSummary> = emptyList(),
    val loadingPeers: Boolean = false,
    val peerQuery: String = "",
    val peerBatch: String = "",
    val peerSkill: String = "",
    val peerPage: Int = 1,
    val selectedPeer: PeerPortfolio? = null,
)

class StudentViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(StudentUiState())
    val state: StateFlow<StudentUiState> = _state.asStateFlow()

    fun loadProfile() {
        _state.update { it.copy(loadingProfile = true, error = null) }
        viewModelScope.launch {
            when (val res = container.portfolioRepository.fetchMyPortfolio()) {
                is NetworkResult.Success -> _state.update { it.copy(loadingProfile = false, profile = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(loadingProfile = false, error = res.message) }
            }
        }
    }

    fun updateProfile(
        department: String,
        programme: String?,
        batch: String?,
        cgpa: Double?,
        headline: String,
        bio: String,
        skillsText: String,
        githubUrl: String?,
        linkedinUrl: String?,
        portfolioUrl: String?,
        resumeSummary: String,
        onDone: () -> Unit,
    ) {
        val skills = skillsText.split(",").map { it.trim() }.filter { it.isNotEmpty() }.distinct()
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (
                val res = container.portfolioRepository.updateProfile(
                    department, programme, batch, cgpa, headline, bio, skills,
                    githubUrl, linkedinUrl, portfolioUrl, resumeSummary,
                )
            ) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(busy = false, profile = res.data, message = "Profile saved.") }
                    onDone()
                }
                is NetworkResult.Error -> _state.update { it.copy(busy = false, error = res.message) }
            }
        }
    }

    fun addProject(
        title: String,
        description: String,
        techText: String,
        repoUrl: String?,
        liveUrl: String?,
        shareOnFeed: Boolean,
        onDone: () -> Unit,
    ) {
        val stack = techText.split(",").map { it.trim() }.filter { it.isNotEmpty() }
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val res = container.portfolioRepository.addProject(title, description, stack, repoUrl, liveUrl, shareOnFeed)) {
                is NetworkResult.Success -> {
                    _state.update {
                        it.copy(
                            busy = false,
                            message = if (shareOnFeed) "Project saved and shared on Campus Feed." else "Project added.",
                        )
                    }
                    loadProfile()
                    onDone()
                }
                is NetworkResult.Error -> _state.update { it.copy(busy = false, error = res.message) }
            }
        }
    }

    fun deleteProject(id: String) {
        viewModelScope.launch {
            when (val res = container.portfolioRepository.deleteProject(id)) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(message = "Project removed.") }
                    loadProfile()
                }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun addAchievement(
        title: String,
        category: String,
        issuer: String,
        description: String,
        achievedOn: String?,
        shareOnFeed: Boolean,
        onDone: () -> Unit,
    ) {
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val res = container.portfolioRepository.addAchievement(title, category, issuer, description, achievedOn, shareOnFeed)) {
                is NetworkResult.Success -> {
                    _state.update {
                        it.copy(
                            busy = false,
                            message = if (shareOnFeed) "Entry saved and shared on Campus Feed." else "Entry added.",
                        )
                    }
                    loadProfile()
                    onDone()
                }
                is NetworkResult.Error -> _state.update { it.copy(busy = false, error = res.message) }
            }
        }
    }

    fun uploadCertificate(id: String, photo: Uri) {
        if (_state.value.busy) return
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            val result = uploadPhoto(container.photoResolver, photo, 2048) {
                container.portfolioRepository.uploadCertificate(id, it)
            }
            when (result) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(busy = false, message = "Certificate saved.") }
                    loadProfile()
                }
                is NetworkResult.Error -> _state.update { it.copy(busy = false, error = result.message) }
            }
        }
    }

    fun deleteAchievement(id: String) {
        viewModelScope.launch {
            when (val res = container.portfolioRepository.deleteAchievement(id)) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(message = "Entry removed.") }
                    loadProfile()
                }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun toggleShare(kind: String, entryId: String, shareOnFeed: Boolean) {
        viewModelScope.launch {
            when (val res = container.campusRepository.toggleSharing(kind, entryId, shareOnFeed)) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(message = if (shareOnFeed) "Shared on Campus Feed." else "Removed from Campus Feed.") }
                    loadProfile()
                }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    // Peer directory
    fun setPeerFilters(query: String = _state.value.peerQuery, batch: String = _state.value.peerBatch, skill: String = _state.value.peerSkill) {
        _state.update { it.copy(peerQuery = query, peerBatch = batch, peerSkill = skill, peerPage = 1) }
    }

    fun applySkillFilter(skill: String) {
        _state.update { it.copy(peerSkill = skill, peerPage = 1) }
        loadPeers()
    }

    fun setPeerPage(page: Int) {
        _state.update { it.copy(peerPage = page) }
    }

    fun loadPeers() {
        val current = _state.value
        _state.update { it.copy(loadingPeers = true, error = null) }
        viewModelScope.launch {
            when (
                val res = container.portfolioRepository.fetchPeerDirectory(
                    current.peerQuery, null, current.peerBatch.ifEmpty { null }, current.peerSkill,
                )
            ) {
                is NetworkResult.Success -> _state.update { it.copy(loadingPeers = false, peers = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(loadingPeers = false, error = res.message) }
            }
        }
    }

    fun openPeer(studentId: String) {
        viewModelScope.launch {
            when (val res = container.portfolioRepository.fetchPeerPortfolio(studentId)) {
                is NetworkResult.Success -> _state.update { it.copy(selectedPeer = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun dismissPeer() {
        _state.update { it.copy(selectedPeer = null) }
    }

    fun clearMessage() {
        _state.update { it.copy(message = null, error = null) }
    }
}

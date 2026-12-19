package com.aman.campusfolio.ui.campus

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.FeedPost
import com.aman.campusfolio.domain.model.Notice
import com.aman.campusfolio.domain.model.TopSkill
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class CampusUiState(
    val topic: String = "all",
    val query: String = "",
    val feedPage: Int = 1,
    val posts: List<FeedPost> = emptyList(),
    val hasMoreFeed: Boolean = false,
    val topSkills: List<TopSkill> = emptyList(),
    val notices: List<Notice> = emptyList(),
    val noticesPage: Int = 1,
    val loadingFeed: Boolean = false,
    val loadingNotices: Boolean = false,
    val message: String? = null,
    val error: String? = null,
)

class CampusViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(CampusUiState())
    val state: StateFlow<CampusUiState> = _state.asStateFlow()

    init {
        refreshAll()
    }

    fun refreshAll() {
        loadFeed(page = 1)
        loadTopSkills()
        loadNotices()
    }

    fun setTopic(topic: String) {
        _state.update { it.copy(topic = topic, feedPage = 1) }
        loadFeed(page = 1)
    }

    fun setQuery(query: String) {
        _state.update { it.copy(query = query, feedPage = 1) }
    }

    fun searchFeed() {
        loadFeed(page = 1)
    }

    fun loadFeed(page: Int) {
        val current = _state.value
        _state.update { it.copy(loadingFeed = true, error = null, feedPage = page) }
        viewModelScope.launch {
            when (val res = container.campusRepository.fetchFeed(current.topic, page, current.query.trim())) {
                is NetworkResult.Success -> _state.update {
                    it.copy(loadingFeed = false, posts = res.data.posts, hasMoreFeed = res.data.hasMore)
                }
                is NetworkResult.Error -> _state.update { it.copy(loadingFeed = false, error = res.message) }
            }
        }
    }

    fun loadTopSkills() {
        viewModelScope.launch {
            val res = container.campusRepository.fetchTopSkills(8)
            if (res is NetworkResult.Success) _state.update { it.copy(topSkills = res.data) }
        }
    }

    fun loadNotices() {
        _state.update { it.copy(loadingNotices = true) }
        viewModelScope.launch {
            when (val res = container.campusRepository.fetchNotices()) {
                is NetworkResult.Success -> _state.update { it.copy(loadingNotices = false, notices = res.data, noticesPage = 1) }
                is NetworkResult.Error -> _state.update { it.copy(loadingNotices = false, error = res.message) }
            }
        }
    }

    fun setNoticesPage(page: Int) {
        _state.update { it.copy(noticesPage = page) }
    }

    fun postNotice(title: String, body: String, days: Int, onSuccess: () -> Unit) {
        if (title.isBlank() || body.isBlank() || days <= 0) {
            _state.update { it.copy(error = "Enter title, message, and duration in days.") }
            return
        }
        viewModelScope.launch {
            when (val res = container.campusRepository.postNotice(title, body, days)) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(message = "Notice published.", error = null) }
                    loadNotices()
                    onSuccess()
                }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun deleteNotice(noticeId: String) {
        viewModelScope.launch {
            when (val res = container.campusRepository.deleteNotice(noticeId)) {
                is NetworkResult.Success -> {
                    _state.update { it.copy(message = "Notice removed.") }
                    loadNotices()
                }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun clearMessage() {
        _state.update { it.copy(message = null, error = null) }
    }
}

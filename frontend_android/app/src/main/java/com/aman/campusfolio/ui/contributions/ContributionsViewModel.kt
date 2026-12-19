package com.aman.campusfolio.ui.contributions

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.CatalogSection
import com.aman.campusfolio.domain.model.ContributionEntry
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class ContributionsUiState(
    val catalog: List<CatalogSection> = emptyList(),
    val entries: List<ContributionEntry> = emptyList(),
    val activeGroup: String = "all",
    val statusFilter: String = "",
    val loading: Boolean = false,
    val busy: Boolean = false,
    val message: String? = null,
    val error: String? = null,
)

class ContributionsViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(ContributionsUiState())
    val state: StateFlow<ContributionsUiState> = _state.asStateFlow()

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val res = container.submissionRepository.fetchDashboard()) {
                is NetworkResult.Success -> _state.update {
                    it.copy(loading = false, catalog = res.data.catalog, entries = res.data.entries)
                }
                is NetworkResult.Error -> _state.update { it.copy(loading = false, error = res.message) }
            }
        }
    }

    fun setActiveGroup(group: String) {
        _state.update { it.copy(activeGroup = group) }
    }

    fun setStatusFilter(status: String) {
        _state.update { it.copy(statusFilter = status) }
    }

    fun saveSubmission(
        existing: ContributionEntry?,
        section: String,
        academicYear: String,
        title: String,
        credit: String,
        body: String,
        details: Map<String, String>,
        evidence: String,
        status: String,
        onDone: () -> Unit,
    ) {
        if (title.isBlank()) {
            _state.update { it.copy(error = "Add a headline before saving.") }
            return
        }
        if (status == "submitted" && (credit.isBlank() || body.isBlank())) {
            _state.update { it.copy(error = "Add credit and story before submitting.") }
            return
        }
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            val res = if (existing == null) {
                container.submissionRepository.createSubmission(
                    section, academicYear, title, credit, body, details, evidence, status,
                )
            } else {
                container.submissionRepository.updateSubmission(
                    existing.id, existing.version, section, academicYear, title, credit, body, details, evidence, status,
                )
            }
            when (res) {
                is NetworkResult.Success -> {
                    _state.update {
                        it.copy(
                            busy = false,
                            message = if (status == "submitted") "Sent for editorial review." else "Draft saved.",
                        )
                    }
                    load()
                    onDone()
                }
                is NetworkResult.Error -> _state.update { it.copy(busy = false, error = res.message) }
            }
        }
    }

    fun clearMessage() {
        _state.update { it.copy(message = null, error = null) }
    }
}

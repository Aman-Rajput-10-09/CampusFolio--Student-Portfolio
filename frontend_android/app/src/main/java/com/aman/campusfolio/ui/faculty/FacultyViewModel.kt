package com.aman.campusfolio.ui.faculty

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.RagQueryResult
import com.aman.campusfolio.domain.model.StudentPortfolio
import com.aman.campusfolio.domain.model.StudentSummary
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class FacultyUiState(
    val students: List<StudentSummary> = emptyList(),
    val loadingStudents: Boolean = false,
    val query: String = "",
    val batch: String = "",
    val skill: String = "",
    val minCgpa: String = "",
    val page: Int = 1,
    val selectedStudent: StudentPortfolio? = null,
    // AI RAG Assistant
    val ragHistory: List<RagQueryResult> = emptyList(),
    val ragLoading: Boolean = false,
    val ragPendingQuery: String = "",
    val error: String? = null,
)

class FacultyViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(FacultyUiState())
    val state: StateFlow<FacultyUiState> = _state.asStateFlow()

    fun setFilters(
        query: String = _state.value.query,
        batch: String = _state.value.batch,
        skill: String = _state.value.skill,
        minCgpa: String = _state.value.minCgpa,
    ) {
        _state.update { it.copy(query = query, batch = batch, skill = skill, minCgpa = minCgpa, page = 1) }
    }

    fun applySkillFilter(skill: String) {
        _state.update { it.copy(skill = skill, page = 1) }
        loadStudents()
    }

    fun setPage(page: Int) {
        _state.update { it.copy(page = page) }
    }

    fun loadStudents() {
        val current = _state.value
        _state.update { it.copy(loadingStudents = true, error = null) }
        viewModelScope.launch {
            when (
                val res = container.facultyRepository.searchStudents(
                    query = current.query,
                    department = null,
                    batch = current.batch.ifEmpty { null },
                    minCgpa = current.minCgpa.toDoubleOrNull(),
                    skill = current.skill,
                )
            ) {
                is NetworkResult.Success -> _state.update { it.copy(loadingStudents = false, students = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(loadingStudents = false, error = res.message) }
            }
        }
    }

    fun openStudent(studentId: String) {
        viewModelScope.launch {
            when (val res = container.facultyRepository.fetchStudentPortfolio(studentId)) {
                is NetworkResult.Success -> _state.update { it.copy(selectedStudent = res.data) }
                is NetworkResult.Error -> _state.update { it.copy(error = res.message) }
            }
        }
    }

    fun dismissStudent() {
        _state.update { it.copy(selectedStudent = null) }
    }

    fun queryRag(prompt: String, topK: Int, department: String?, minCgpa: Double?) {
        val trimmed = prompt.trim()
        if (trimmed.isEmpty() || _state.value.ragLoading) return
        _state.update { it.copy(ragLoading = true, ragPendingQuery = trimmed, error = null) }
        viewModelScope.launch {
            when (val res = container.facultyRepository.queryRag(trimmed, topK, department, minCgpa)) {
                is NetworkResult.Success -> _state.update {
                    it.copy(ragLoading = false, ragPendingQuery = "", ragHistory = it.ragHistory + res.data)
                }
                is NetworkResult.Error -> _state.update {
                    it.copy(ragLoading = false, ragPendingQuery = "", error = res.message)
                }
            }
        }
    }

    fun clearRagChat() {
        _state.update { it.copy(ragHistory = emptyList(), error = null) }
    }
}

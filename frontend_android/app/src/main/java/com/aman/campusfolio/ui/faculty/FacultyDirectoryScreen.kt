package com.aman.campusfolio.ui.faculty

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.core.util.BatchFormatter
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.EmptyStateCard
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SectionArt
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.PaginationBar
import com.aman.campusfolio.ui.components.SkillChipsRow
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Emerald50
import com.aman.campusfolio.ui.theme.Emerald700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FacultyDirectoryScreen(
    state: FacultyUiState,
    baseUrl: String,
    onQueryChange: (String) -> Unit,
    onBatchChange: (String) -> Unit,
    onSkillChange: (String) -> Unit,
    onMinCgpaChange: (String) -> Unit,
    onSearch: () -> Unit,
    onPageChange: (Int) -> Unit,
    onOpenStudent: (String) -> Unit,
    onDismissStudent: () -> Unit,
) {
    val pageSize = 12
    val start = (state.page - 1) * pageSize
    val pageItems = state.students.drop(start).take(pageSize)
    val canNext = start + pageSize < state.students.size

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val columns = if (maxWidth >= 700.dp) 2 else 1

        LazyVerticalGrid(
            columns = GridCells.Fixed(columns),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.fillMaxSize(),
        ) {
            item(span = { GridItemSpan(columns) }) {
                GradientBanner(
                    art = SectionArt.Directory,
                    eyebrow = "Faculty Talent Hub",
                    title = "Student Directory",
                    subtitle = "Filter ${state.students.size} active portfolios by batch, skill, or CGPA.",
                )
            }

            item(span = { GridItemSpan(columns) }) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = state.query,
                        onValueChange = onQueryChange,
                        placeholder = { Text("Name or roll no…") },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        trailingIcon = {
                            TextButton(onClick = onSearch) { Text("Search", fontWeight = FontWeight.Bold) }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth().background(Color.White, RoundedCornerShape(14.dp)),
                    )
                    val active = listOf(state.skill, state.batch, state.minCgpa).count { it.isNotBlank() }
                    val expanded = rememberSaveable { androidx.compose.runtime.mutableStateOf(active > 0) }
                    TextButton(onClick = { expanded.value = !expanded.value }) {
                        Icon(Icons.Rounded.Tune, null, modifier = Modifier.size(18.dp))
                        Text(if (expanded.value) "  Hide filters" else if (active > 0) "  Filters ($active)" else "  Show filters")
                    }
                    AnimatedVisibility(visible = expanded.value) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                OutlinedTextField(
                                    value = state.skill,
                                    onValueChange = onSkillChange,
                                    placeholder = { Text("Skill (e.g. FastAPI)") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.weight(1.2f).background(Color.White, RoundedCornerShape(14.dp)),
                                )
                                OutlinedTextField(
                                    value = state.minCgpa,
                                    onValueChange = onMinCgpaChange,
                                    placeholder = { Text("Min CGPA") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.weight(0.8f).background(Color.White, RoundedCornerShape(14.dp)),
                                )
                            }
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                item {
                                    FilterChip(
                                        selected = state.batch.isEmpty(),
                                        onClick = { onBatchChange(""); onSearch() },
                                        label = { Text("All Batches") },
                                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Brand700, selectedLabelColor = Color.White),
                                    )
                                }
                                items(BatchFormatter.BATCH_OPTIONS) { b ->
                                    FilterChip(
                                        selected = state.batch == b,
                                        onClick = { onBatchChange(b); onSearch() },
                                        label = { Text(b) },
                                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Brand700, selectedLabelColor = Color.White),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            state.error?.let { item(span = { GridItemSpan(columns) }) { ErrorBanner(it) } }

            if (state.loadingStudents) {
                item(span = { GridItemSpan(columns) }) { LoadingBox("Searching students…") }
            } else if (state.students.isEmpty()) {
                item(span = { GridItemSpan(columns) }) {
                    EmptyStateCard(
                        icon = Icons.Rounded.Groups,
                        title = "No matching students",
                        subtitle = "Try broadening your filters or ask the AI Assistant.",
                    )
                }
            } else {
                items(pageItems, key = { it.studentId }) { s ->
                    Card(
                        shape = RoundedCornerShape(22.dp),
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        border = BorderStroke(1.dp, Slate200),
                        modifier = Modifier.animateItem().fillMaxWidth().clickable { onOpenStudent(s.studentId) },
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                AvatarView(name = s.fullName, src = s.avatarUrl, baseUrl = baseUrl, size = 46.dp)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(s.fullName, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(
                                        "${s.rollNumber} • ${BatchFormatter.format(s.batch, s.yearOfStudy)}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Slate600,
                                    )
                                }
                                s.cgpa?.let {
                                    StatusPill("%.2f".format(it), Emerald50, Emerald700)
                                }
                            }
                            if (s.headline.isNotBlank()) {
                                Text(s.headline, style = MaterialTheme.typography.bodyMedium, color = Slate600, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            }
                            SkillChipsRow(s.skills, maxItems = 4)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Icon(Icons.Rounded.Code, contentDescription = null, tint = Slate600, modifier = Modifier.size(15.dp))
                                        Text("${s.projectCount}", style = MaterialTheme.typography.labelSmall, color = Slate600)
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = Slate600, modifier = Modifier.size(15.dp))
                                        Text("${s.achievementCount}", style = MaterialTheme.typography.labelSmall, color = Slate600)
                                    }
                                }
                                Text("Open Portfolio →", style = MaterialTheme.typography.labelLarge, color = Brand700, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
                item(span = { GridItemSpan(columns) }) {
                    PaginationBar(
                        page = state.page,
                        canNext = canNext,
                        onPageChange = onPageChange,
                        label = "Page ${state.page} of ${maxOf(1, (state.students.size + pageSize - 1) / pageSize)}",
                    )
                }
            }
        }
    }

    state.selectedStudent?.let { st ->
        ModalBottomSheet(onDismissRequest = onDismissStudent, containerColor = Color.White) {
            Column(
                modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AvatarView(name = st.fullName, src = st.avatarUrl, baseUrl = baseUrl, size = 58.dp)
                    Column(modifier = Modifier.weight(1f)) {
                        Text(st.fullName, style = MaterialTheme.typography.titleLarge)
                        Text(
                            "${st.rollNumber} • ${st.department} • ${BatchFormatter.format(st.batch, st.yearOfStudy)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = Slate600,
                        )
                        Text(st.email, style = MaterialTheme.typography.labelSmall, color = Brand700)
                    }
                    st.cgpa?.let { StatusPill("%.2f".format(it), Emerald50, Emerald700) }
                }
                if (st.headline.isNotBlank()) Text(st.headline, style = MaterialTheme.typography.titleMedium)
                if (st.bio.isNotBlank()) Text(st.bio, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                SkillChipsRow(st.skills, maxItems = 12)
                if (st.projects.isNotEmpty()) {
                    HorizontalDivider()
                    Text("Projects", style = MaterialTheme.typography.titleMedium)
                    st.projects.forEach { pr ->
                        Column {
                            Text(pr.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            if (pr.description.isNotBlank()) Text(pr.description, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        }
                    }
                }
                if (st.achievements.isNotEmpty()) {
                    HorizontalDivider()
                    Text("Achievements & Internships", style = MaterialTheme.typography.titleMedium)
                    st.achievements.forEach { ac ->
                        Column {
                            Text(ac.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            Text(listOfNotNull(ac.category, ac.issuer.ifBlank { null }, ac.achievedOn).joinToString(" • "), style = MaterialTheme.typography.labelSmall, color = Slate600)
                        }
                    }
                }
            }
        }
    }
}

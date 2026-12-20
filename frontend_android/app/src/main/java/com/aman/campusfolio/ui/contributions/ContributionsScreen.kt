package com.aman.campusfolio.ui.contributions

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Article
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.RocketLaunch
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.domain.model.CatalogSection
import com.aman.campusfolio.domain.model.ContributionEntry
import com.aman.campusfolio.ui.components.EmptyStateCard
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SectionArt
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Amber100
import com.aman.campusfolio.ui.theme.Amber600
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Emerald50
import com.aman.campusfolio.ui.theme.Emerald700
import com.aman.campusfolio.ui.theme.Indigo50
import com.aman.campusfolio.ui.theme.Indigo700
import com.aman.campusfolio.ui.theme.Rose50
import com.aman.campusfolio.ui.theme.Rose700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

private val HIDDEN_GROUPS = setOf("Editorial", "Portfolio")

private val GROUP_DESCRIPTIONS = mapOf(
    "Open Source & GSoC" to Triple(Icons.Rounded.Code, "GSoC, Outreachy, open-source PRs & maintainers.", Emerald50 to Emerald700),
    "Startups & Innovation" to Triple(Icons.Rounded.RocketLaunch, "Startups, patents, incubation & partnerships.", Amber100 to Amber600),
    "Research & Publications" to Triple(Icons.Rounded.Science, "Papers, M.Tech/PhD theses, grants & labs.", Indigo50 to Indigo700),
    "Awards & Academics" to Triple(Icons.Rounded.EmojiEvents, "Hackathons, scholarships, honours & certs.", Rose50 to Rose700),
    "Events & Campus Life" to Triple(Icons.Rounded.Groups, "Clubs, fests, workshops, sports & NSS.", Brand50 to Brand700),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ContributionsScreen(
    state: ContributionsUiState,
    onSelectGroup: (String) -> Unit,
    onSelectStatus: (String) -> Unit,
    onSave: (ContributionEntry?, String, String, String, String, String, Map<String, String>, String, String, () -> Unit) -> Unit,
) {
    var editingGroup by remember { mutableStateOf<String?>(null) }
    var editingEntry by remember { mutableStateOf<ContributionEntry?>(null) }

    val contributorCatalog = state.catalog.filterNot { it.group in HIDDEN_GROUPS }
    val groups = (GROUP_DESCRIPTIONS.keys.filter { g -> contributorCatalog.any { it.group == g } } +
        contributorCatalog.map { it.group }.distinct().filterNot { it in GROUP_DESCRIPTIONS.keys })
    val sectionsByGroup = contributorCatalog.groupBy { it.group }

    val filteredEntries = state.entries.filter { entry ->
        val entryGroup = state.catalog.firstOrNull { it.name == entry.section }?.group
        (state.activeGroup == "all" || entryGroup == state.activeGroup) &&
            (state.statusFilter.isEmpty() || entry.status == state.statusFilter)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            GradientBanner(
                art = SectionArt.Stories,
                eyebrow = "Department newsletter",
                title = "Your stories",
                subtitle = "Tap + to write. Select a section to filter your entries.",
            )
        }

        state.error?.let { item { ErrorBanner(it) } }

        items(groups, key = { it }) { groupName ->
            val info = GROUP_DESCRIPTIONS[groupName]
            val icon = info?.first ?: Icons.Rounded.Article
            val desc = info?.second ?: "Submit stories for this section."
            val colors = info?.third ?: (Brand50 to Brand700)
            val count = state.entries.count { e ->
                state.catalog.firstOrNull { it.name == e.section }?.group == groupName
            }
            val selected = state.activeGroup == groupName

            Card(
                shape = RoundedCornerShape(22.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) Brand700 else Slate200),
                modifier = Modifier.animateItem()
                    .fillMaxWidth()
                    .clickable { onSelectGroup(if (selected) "all" else groupName) },
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    androidx.compose.material3.Surface(shape = RoundedCornerShape(15.dp), color = colors.first) {
                        Icon(icon, null, tint = colors.second, modifier = Modifier.padding(11.dp).size(22.dp))
                    }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Text(groupName, style = MaterialTheme.typography.titleMedium)
                        Text(desc, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        if (count > 0) StatusPill(if (count == 1) "1 entry" else "$count entries", colors.first, colors.second)
                    }
                    androidx.compose.material3.FilledTonalIconButton(
                        onClick = {
                            editingEntry = null
                            editingGroup = groupName
                        },
                        colors = androidx.compose.material3.IconButtonDefaults.filledTonalIconButtonColors(
                            containerColor = colors.first, contentColor = colors.second),
                    ) {
                        Icon(Icons.Rounded.Add, contentDescription = "Write a story for $groupName")
                    }
                }
            }
        }

        item {
            Text("My contributions", style = MaterialTheme.typography.titleLarge)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("" to "All", "submitted" to "Submitted", "approved" to "Approved", "returned" to "Returned", "draft" to "Draft")) { (key, label) ->
                    FilterChip(
                        selected = state.statusFilter == key,
                        onClick = { onSelectStatus(key) },
                        label = { Text(label) },
                    )
                }
            }
        }

        if (state.loading) {
            item { LoadingBox("Loading submissions…") }
        } else if (filteredEntries.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Article,
                    title = "No submissions yet",
                    subtitle = "Tap + next to a section to start a story.",
                )
            }
        } else {
            items(filteredEntries, key = { it.id }) { entry ->
                val (bg, fg) = when (entry.status) {
                    "approved" -> Emerald50 to Emerald700
                    "submitted" -> Amber100 to Amber600
                    "returned" -> Rose50 to Rose700
                    else -> Brand50 to Brand700
                }
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.animateItem().fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("${entry.section} • ${entry.academicYear}", style = MaterialTheme.typography.labelSmall, color = Brand700)
                            StatusPill(entry.status.uppercase(), bg, fg)
                        }
                        Text(entry.title, style = MaterialTheme.typography.titleMedium)
                        if (entry.credit.isNotBlank()) Text(entry.credit, style = MaterialTheme.typography.bodyMedium)
                        if (entry.body.isNotBlank()) Text(entry.body, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        if (entry.feedback.isNotBlank()) {
                            Text("Feedback: ${entry.feedback}", style = MaterialTheme.typography.labelSmall, color = Amber600)
                        }
                        if (entry.status in listOf("draft", "returned")) {
                            TextButton(onClick = {
                                editingEntry = entry
                                editingGroup = state.catalog.firstOrNull { it.name == entry.section }?.group
                            }) { Text("Edit contribution", fontWeight = FontWeight.Bold) }
                        }
                    }
                }
            }
        }
    }

    val activeSheetGroup = editingGroup
    if (activeSheetGroup != null) {
        val groupSections = sectionsByGroup[activeSheetGroup].orEmpty()
        if (groupSections.isNotEmpty()) {
            SubmissionEditorSheet(
                groupName = activeSheetGroup,
                sections = groupSections,
                existing = editingEntry,
                busy = state.busy,
                onDismiss = { editingGroup = null; editingEntry = null },
                onSave = onSave,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SubmissionEditorSheet(
    groupName: String,
    sections: List<CatalogSection>,
    existing: ContributionEntry?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (ContributionEntry?, String, String, String, String, String, Map<String, String>, String, String, () -> Unit) -> Unit,
) {
    var selectedSection by remember {
        mutableStateOf(sections.firstOrNull { it.name == existing?.section } ?: sections.first())
    }
    var academicYear by remember { mutableStateOf(existing?.academicYear ?: "2026-27") }
    var title by remember { mutableStateOf(existing?.title ?: "") }
    var credit by remember { mutableStateOf(existing?.credit ?: "") }
    var body by remember { mutableStateOf(existing?.body ?: "") }
    var evidence by remember { mutableStateOf(existing?.evidence ?: "") }
    var details by remember { mutableStateOf(existing?.details ?: emptyMap()) }
    var expanded by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = Color.White) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            StatusPill(groupName)
            Text("Write for ${selectedSection.name}", style = MaterialTheme.typography.titleLarge)

            if (sections.size > 1) {
                ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = !expanded }) {
                    OutlinedTextField(
                        value = selectedSection.name,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Section") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                        modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                        sections.forEach { sec ->
                            DropdownMenuItem(text = { Text(sec.name) }, onClick = { selectedSection = sec; expanded = false })
                        }
                    }
                }
            }

            OutlinedTextField(academicYear, { academicYear = it }, label = { Text("Academic year") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(title, { title = it }, label = { Text("Headline") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            selectedSection.fields.forEachIndexed { idx, field ->
                OutlinedTextField(
                    value = if (idx == 0) credit else details[field].orEmpty(),
                    onValueChange = { value ->
                        if (idx == 0) credit = value else details = details + (field to value)
                    },
                    label = { Text(field) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            OutlinedTextField(body, { body = it }, label = { Text("Story") }, minLines = 4, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(evidence, { evidence = it }, label = { Text("Evidence link (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())

            Spacer(Modifier.height(4.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    enabled = !busy,
                    onClick = {
                        onSave(existing, selectedSection.name, academicYear, title, credit, body, details, evidence, "draft", onDismiss)
                    },
                    modifier = Modifier.weight(1f),
                ) { Text("Save draft") }
                Button(
                    enabled = !busy,
                    onClick = {
                        onSave(existing, selectedSection.name, academicYear, title, credit, body, details, evidence, "submitted", onDismiss)
                    },
                    modifier = Modifier.weight(1f),
                ) { Text(if (busy) "Sending…" else "Submit") }
            }
        }
    }
}

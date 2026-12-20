package com.aman.campusfolio.ui.campus

import com.aman.campusfolio.ui.theme.Brand700
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.FilterChip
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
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
import com.aman.campusfolio.ui.components.EmptyStateCard
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SectionArt
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.PaginationBar
import com.aman.campusfolio.ui.theme.Rose700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NoticeBoardScreen(
    state: CampusUiState,
    isFaculty: Boolean,
    onPostNotice: (String, String, Int, () -> Unit) -> Unit,
    onDeleteNotice: (String) -> Unit,
    onPageChange: (Int) -> Unit,
) {
    var showComposer by remember { mutableStateOf(false) }
    val pageSize = 6
    val start = (state.noticesPage - 1) * pageSize
    val pageItems = state.notices.drop(start).take(pageSize)
    val canNext = start + pageSize < state.notices.size

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            GradientBanner(
                art = SectionArt.Notices,
                eyebrow = "Announcements",
                title = "Notice Board",
                subtitle = "Updates from faculty and your department.",
                trailing = if (isFaculty) {
                    {
                        Button(onClick = { showComposer = true }) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("New")
                        }
                    }
                } else null,
            )
        }

        state.error?.let { item { ErrorBanner(it) } }

        if (state.loadingNotices) {
            item { LoadingBox("Loading notices…") }
        } else if (state.notices.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Campaign,
                    title = "No active notices",
                    subtitle = "Expired announcements are cleared automatically.",
                )
            }
        } else {
            items(pageItems, key = { it.id }) { notice ->
                Card(
                    shape = RoundedCornerShape(22.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.animateItem().fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top,
                        ) {
                            Text(notice.title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                            if (isFaculty && notice.canRemove) {
                                IconButton(onClick = { onDeleteNotice(notice.id) }) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Remove notice", tint = Rose700)
                                }
                            }
                        }
                        Text(campusTime(notice.postedAt), style = MaterialTheme.typography.labelLarge, color = Brand700)
                        Text(notice.body, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(notice.authorName, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                Text(notice.designation, style = MaterialTheme.typography.labelSmall, color = Slate600)
                            }
                            com.aman.campusfolio.ui.components.StatusPill(
                                "Until ${campusTime(notice.expiresAt).substringBefore(" · ")}",
                            )
                        }
                    }
                }
            }
            item {
                PaginationBar(
                    page = state.noticesPage,
                    canNext = canNext,
                    onPageChange = onPageChange,
                    label = "Page ${state.noticesPage} of ${maxOf(1, (state.notices.size + pageSize - 1) / pageSize)}",
                )
            }
        }
    }

    if (showComposer) {
        var title by remember { mutableStateOf("") }
        var body by remember { mutableStateOf("") }
        var days by remember { mutableStateOf("7") }
        ModalBottomSheet(onDismissRequest = { showComposer = false }, containerColor = Color.White) {
            Column(
                modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("Post a Notice", style = MaterialTheme.typography.titleLarge)
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = body,
                    onValueChange = { body = it },
                    label = { Text("Message") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth(),
                )
                Text("Keep this notice visible for", style = MaterialTheme.typography.titleMedium)
                androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("1", "3", "7", "14").forEach { value ->
                        FilterChip(selected = days == value, onClick = { days = value },
                            label = { Text(if (value == "1") "1 day" else "$value days") })
                    }
                }
                OutlinedTextField(
                    value = days,
                    keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.Number),
                    onValueChange = { days = it.filter(Char::isDigit) },
                    label = { Text("Number of days") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(4.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = { showComposer = false }, modifier = Modifier.weight(1f)) { Text("Cancel") }
                    Button(
                        enabled = title.isNotBlank() && body.isNotBlank() && (days.toIntOrNull() ?: 0) > 0,
                        onClick = {
                            onPostNotice(title, body, days.toIntOrNull() ?: 0) { showComposer = false }
                        },
                        modifier = Modifier.weight(1f),
                    ) { Text("Publish") }
                }
            }
        }
    }
}


private val campusDateFormat = java.time.format.DateTimeFormatter.ofPattern("d MMM yyyy · h:mm a")

internal fun campusTime(raw: String): String = runCatching {
    java.time.OffsetDateTime.parse(raw).atZoneSameInstant(java.time.ZoneId.systemDefault()).format(campusDateFormat)
}.getOrElse {
    runCatching { java.time.LocalDateTime.parse(raw).format(campusDateFormat) }.getOrDefault(raw)
}

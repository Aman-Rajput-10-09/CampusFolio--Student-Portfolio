package com.aman.campusfolio.ui.faculty

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.TextButton
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.DeleteSweep
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.core.util.BatchFormatter
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SectionArt
import com.aman.campusfolio.ui.components.SkillChipsRow
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Emerald50
import com.aman.campusfolio.ui.theme.Emerald700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600
import com.aman.campusfolio.ui.theme.Slate950
import kotlin.math.roundToInt

private val STARTER_PROMPTS = listOf(
    "Students experienced in FastAPI, RAG, and PyTorch",
    "Robotics or ROS2 autonomous systems projects",
    "Hackathon winners with high CGPA",
    "Students with research papers or deep learning publications",
)

@Composable
fun FacultyRagBotScreen(
    state: FacultyUiState,
    baseUrl: String,
    onQuery: (String, Int, String?, Double?) -> Unit,
    onClearChat: () -> Unit,
) {
    var input by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    var topK by rememberSaveable { mutableStateOf(5) }
    var department by rememberSaveable { mutableStateOf("") }
    var minimum by rememberSaveable { mutableStateOf("") }
    var showFilters by rememberSaveable { mutableStateOf(false) }
    fun submit(prompt: String) {
        onQuery(prompt, topK, department.ifBlank { null }, minimum.toDoubleOrNull())
    }

    if (showFilters) {
        var count by rememberSaveable { mutableStateOf(topK) }
        var dept by rememberSaveable { mutableStateOf(department) }
        var grade by rememberSaveable { mutableStateOf(minimum) }
        val valid = grade.isBlank() || grade.toDoubleOrNull()?.let { it in 0.0..10.0 } == true
        AlertDialog(
            onDismissRequest = { showFilters = false },
            title = { Text("Portfolio search filters") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Apply to your next questions and suggestions.")
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(3, 5, 10).forEach { k ->
                            FilterChip(selected = count == k, onClick = { count = k }, label = { Text("Top $k") })
                        }
                    }
                    OutlinedTextField(dept, { dept = it }, singleLine = true, label = { Text("Department (optional)") })
                    OutlinedTextField(grade, { grade = it }, singleLine = true, isError = !valid,
                        label = { Text("Minimum CGPA (0–10)") })
                }
            },
            confirmButton = {
                TextButton(enabled = valid, onClick = {
                    topK = count
                    department = dept.trim()
                    minimum = grade.trim()
                    showFilters = false
                }) { Text("Apply") }
            },
            dismissButton = {
                TextButton(onClick = {
                    topK = 5
                    department = ""
                    minimum = ""
                    showFilters = false
                }) { Text("Reset") }
            },
        )
    }

    LaunchedEffect(state.ragHistory.size, state.ragLoading) {
        if (state.ragHistory.isNotEmpty() || state.ragLoading) {
            listState.animateScrollToItem(listState.layoutInfo.totalItemsCount.coerceAtLeast(1) - 1)
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                GradientBanner(
                    art = SectionArt.Assistant,
                    eyebrow = "Faculty tools",
                    title = "Portfolio AI",
                    subtitle = "Find students by skills, projects or research.",
                    trailing = if (state.ragHistory.isNotEmpty()) {
                        {
                            IconButton(onClick = onClearChat) {
                                Icon(Icons.Rounded.DeleteSweep, contentDescription = "Clear chat", tint = Color.White)
                            }
                        }
                    } else null,
                )
            }

            if (state.ragHistory.isEmpty() && !state.ragLoading) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Try asking", style = MaterialTheme.typography.titleMedium)
                        STARTER_PROMPTS.forEach { prompt ->
                            Card(
                                shape = RoundedCornerShape(14.dp),
                                colors = CardDefaults.cardColors(containerColor = Color.White),
                                border = BorderStroke(1.dp, Slate200),
                                modifier = Modifier.fillMaxWidth().clickable { submit(prompt) },
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = Brand700, modifier = Modifier.size(18.dp))
                                    Text(prompt, style = MaterialTheme.typography.bodyMedium)
                                }
                            }
                        }
                    }
                }
            }

            items(state.ragHistory) { turn ->
                Column(Modifier.animateItem(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    // User bubble
                    Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.CenterEnd) {
                        Surface(
                            color = Slate950,
                            shape = RoundedCornerShape(18.dp, 4.dp, 18.dp, 18.dp),
                        ) {
                            Text(
                                text = turn.query,
                                color = Color.White,
                                style = MaterialTheme.typography.bodyMedium,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            )
                        }
                    }

                    // Assistant summary bubble
                    Surface(
                        color = Color.White,
                        shape = RoundedCornerShape(4.dp, 18.dp, 18.dp, 18.dp),
                        border = BorderStroke(1.dp, Slate200),
                    ) {
                        Text(
                            text = turn.answer,
                            style = MaterialTheme.typography.bodyMedium,
                            modifier = Modifier.padding(14.dp),
                        )
                    }

                    // Ranked student match cards
                    turn.results.forEachIndexed { idx, match ->
                        val pct = (match.matchScore * 100).roundToInt().coerceIn(0, 100)
                        val good = pct >= 75
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            border = BorderStroke(1.dp, Slate200),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    AvatarView(name = match.fullName, src = match.avatarUrl, baseUrl = baseUrl, size = 40.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("#${idx + 1}  ${match.fullName}", style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            listOfNotNull(
                                                match.department,
                                                BatchFormatter.format(match.batch, match.yearOfStudy),
                                                match.cgpa?.let { "CGPA %.2f".format(it) },
                                            ).joinToString(" • "),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = Slate600,
                                        )
                                    }
                                    StatusPill(
                                        label = "$pct%",
                                        containerColor = if (good) Emerald50 else Brand50,
                                        contentColor = if (good) Emerald700 else Brand700,
                                    )
                                }
                                val meter = remember(match) { androidx.compose.animation.core.Animatable(0f) }
                                LaunchedEffect(meter) { meter.animateTo(pct / 100f, androidx.compose.animation.core.tween(550)) }
                                LinearProgressIndicator(
                                    progress = { meter.value },
                                    modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(50)),
                                    color = if (good) Emerald700 else Brand700,
                                    trackColor = Color(0xFFF1F5F9),
                                )
                                SkillChipsRow(match.skills, maxItems = 5)
                                match.snippets.forEach { sn ->
                                    Surface(color = Color(0xFFF8FAFC), shape = RoundedCornerShape(10.dp)) {
                                        Text(
                                            text = "[${sn.sourceType.uppercase()}] ${sn.content}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = Slate600,
                                            modifier = Modifier.padding(10.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (state.ragLoading) {
                item {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.padding(vertical = 8.dp),
                    ) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = Brand700)
                        Text("Searching portfolios & ranking matches…", style = MaterialTheme.typography.bodyMedium, color = Slate600)
                    }
                }
            }

            state.error?.let { item { ErrorBanner(it) } }
        }

        TextButton(onClick = { showFilters = true }) {
            Text(listOfNotNull("Filters · Top $topK", department.takeIf { it.isNotBlank() },
                minimum.takeIf { it.isNotBlank() }?.let { "CGPA ≥ $it" }).joinToString(" · "))
        }
        // Pinned bottom chat composer
        Surface(
            color = Color.White,
            shadowElevation = 6.dp,
            border = BorderStroke(1.dp, Slate200),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    placeholder = { Text("Ask about skills, projects, research…") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f),
                )
                Surface(
                    color = if (input.isNotBlank() && !state.ragLoading) Brand700 else Slate200,
                    shape = RoundedCornerShape(14.dp),
                ) {
                    IconButton(
                        enabled = input.isNotBlank() && !state.ragLoading,
                        onClick = {
                            submit(input)
                            input = ""
                        },
                    ) {
                        Icon(
                            Icons.AutoMirrored.Rounded.Send,
                            contentDescription = "Send",
                            tint = Color.White,
                        )
                    }
                }
            }
        }
    }
}

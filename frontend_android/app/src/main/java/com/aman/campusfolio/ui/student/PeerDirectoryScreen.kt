package com.aman.campusfolio.ui.student

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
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
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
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
import androidx.compose.ui.platform.LocalContext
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
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PeerDirectoryScreen(
    state: StudentUiState,
    baseUrl: String,
    onQueryChange: (String) -> Unit,
    onBatchChange: (String) -> Unit,
    onSkillChange: (String) -> Unit,
    onSearch: () -> Unit,
    onPageChange: (Int) -> Unit,
    onOpenPeer: (String) -> Unit,
    onDismissPeer: () -> Unit,
) {
    val pageSize = 12
    val start = (state.peerPage - 1) * pageSize
    val pageItems = state.peers.drop(start).take(pageSize)
    val canNext = start + pageSize < state.peers.size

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
                    eyebrow = "Student network",
                    title = "Explore Peers",
                    subtitle = "Find classmates who share your interests.",
                )
            }

            item(span = { GridItemSpan(columns) }) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = state.peerQuery,
                            onValueChange = onQueryChange,
                            placeholder = { Text("Name or project…") },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                            trailingIcon = {
                                TextButton(onClick = onSearch) { Text("Search", fontWeight = FontWeight.Bold) }
                            },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f).background(Color.White, RoundedCornerShape(14.dp)),
                        )
                    }
                    val active = listOf(state.peerSkill, state.peerBatch).count { it.isNotBlank() }
                    val expanded = rememberSaveable { androidx.compose.runtime.mutableStateOf(active > 0) }
                    TextButton(onClick = { expanded.value = !expanded.value }) {
                        Icon(Icons.Rounded.Tune, null, modifier = Modifier.size(18.dp))
                        Text(if (expanded.value) "  Hide filters" else if (active > 0) "  Filters ($active)" else "  Show filters")
                    }
                    AnimatedVisibility(visible = expanded.value) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = state.peerSkill,
                                onValueChange = onSkillChange,
                                placeholder = { Text("Filter by skill (e.g. Python, React)") },
                                singleLine = true,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth().background(Color.White, RoundedCornerShape(14.dp)),
                            )
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                item {
                                    FilterChip(
                                        selected = state.peerBatch.isEmpty(),
                                        onClick = { onBatchChange(""); onSearch() },
                                        label = { Text("All Batches") },
                                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Brand700, selectedLabelColor = Color.White),
                                    )
                                }
                                items(BatchFormatter.BATCH_OPTIONS) { b ->
                                    FilterChip(
                                        selected = state.peerBatch == b,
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

            if (state.loadingPeers) {
                item(span = { GridItemSpan(columns) }) { LoadingBox("Loading peers…") }
            } else if (state.peers.isEmpty()) {
                item(span = { GridItemSpan(columns) }) {
                    EmptyStateCard(
                        icon = Icons.Rounded.Groups,
                        title = "No matching peers",
                        subtitle = "Try clearing the skill or batch filter.",
                    )
                }
            } else {
                items(pageItems, key = { it.studentId }) { peer ->
                    Card(
                        shape = RoundedCornerShape(22.dp),
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        border = BorderStroke(1.dp, Slate200),
                        modifier = Modifier.animateItem().fillMaxWidth().clickable { onOpenPeer(peer.studentId) },
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                AvatarView(name = peer.fullName, src = peer.avatarUrl, baseUrl = baseUrl, size = 46.dp)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(peer.fullName, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(
                                        "${peer.department} • ${BatchFormatter.format(peer.batch, peer.yearOfStudy)}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Slate600,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                            if (peer.headline.isNotBlank()) {
                                Text(peer.headline, style = MaterialTheme.typography.bodyMedium, color = Slate600, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            }
                            SkillChipsRow(peer.skills, maxItems = 4)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Icon(Icons.Rounded.Code, contentDescription = null, tint = Slate600, modifier = Modifier.size(15.dp))
                                        Text("${peer.projectCount}", style = MaterialTheme.typography.labelSmall, color = Slate600)
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = Slate600, modifier = Modifier.size(15.dp))
                                        Text("${peer.achievementCount}", style = MaterialTheme.typography.labelSmall, color = Slate600)
                                    }
                                }
                                Text("View Portfolio →", style = MaterialTheme.typography.labelLarge, color = Brand700, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
                item(span = { GridItemSpan(columns) }) {
                    PaginationBar(
                        page = state.peerPage,
                        canNext = canNext,
                        onPageChange = onPageChange,
                        label = "Page ${state.peerPage} of ${maxOf(1, (state.peers.size + pageSize - 1) / pageSize)}",
                    )
                }
            }
        }
    }

    state.selectedPeer?.let { peer ->
        val context = LocalContext.current
        ModalBottomSheet(onDismissRequest = onDismissPeer, containerColor = Color.White) {
            Column(
                modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AvatarView(name = peer.fullName, src = peer.avatarUrl, baseUrl = baseUrl, size = 58.dp)
                    Column {
                        Text(peer.fullName, style = MaterialTheme.typography.titleLarge)
                        Text(
                            "${peer.department} • ${BatchFormatter.format(peer.batch, peer.yearOfStudy)}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Slate600,
                        )
                    }
                }
                if (peer.headline.isNotBlank()) Text(peer.headline, style = MaterialTheme.typography.titleMedium)
                if (peer.bio.isNotBlank()) Text(peer.bio, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                val links = listOfNotNull(
                    peer.githubUrl?.takeIf { it.startsWith("http") }?.let { "GitHub" to it },
                    peer.linkedinUrl?.takeIf { it.startsWith("http") }?.let { "LinkedIn" to it },
                    peer.portfolioUrl?.takeIf { it.startsWith("http") }?.let { "Website" to it },
                )
                if (links.isNotEmpty()) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        links.forEach { (label, url) ->
                            TextButton(onClick = {
                                runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                            }) {
                                Text(label, fontWeight = FontWeight.Bold)
                                Spacer(Modifier.width(3.dp))
                                Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }
                SkillChipsRow(peer.skills, maxItems = 12)
                if (peer.projects.isNotEmpty()) {
                    HorizontalDivider()
                    Text("Projects", style = MaterialTheme.typography.titleMedium)
                    peer.projects.forEach { pr ->
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(pr.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            if (pr.description.isNotBlank()) {
                                Text(pr.description, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                            }
                        }
                    }
                }
                if (peer.achievements.isNotEmpty()) {
                    HorizontalDivider()
                    Text("Achievements", style = MaterialTheme.typography.titleMedium)
                    peer.achievements.forEach { ac ->
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(ac.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            Text(listOfNotNull(ac.issuer.ifBlank { null }, ac.achievedOn).joinToString(" • "), style = MaterialTheme.typography.labelSmall, color = Slate600)
                        }
                    }
                }
            }
        }
    }
}

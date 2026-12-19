package com.aman.campusfolio.ui.campus

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DynamicFeed
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.domain.model.FeedPost
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.EmptyStateCard
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.PaginationBar
import com.aman.campusfolio.ui.components.SkillChipsRow
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Amber100
import com.aman.campusfolio.ui.theme.Amber600
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Indigo50
import com.aman.campusfolio.ui.theme.Indigo700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@Composable
fun CampusFeedScreen(
    state: CampusUiState,
    baseUrl: String,
    onTopicChange: (String) -> Unit,
    onQueryChange: (String) -> Unit,
    onSearch: () -> Unit,
    onPageChange: (Int) -> Unit,
    onRefresh: () -> Unit,
    onSkillClick: (String) -> Unit,
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            GradientBanner(
                eyebrow = "Live Campus Stream",
                title = "Campus Feed",
                subtitle = "Explore projects, internships, and achievements shared by students.",
                trailing = {
                    IconButton(onClick = onRefresh) {
                        Icon(Icons.Rounded.Refresh, contentDescription = "Refresh", tint = Color.White)
                    }
                },
            )
        }

        if (state.topSkills.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = Brand700, modifier = Modifier.size(16.dp))
                        Text("Top Skills", style = MaterialTheme.typography.titleMedium)
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(state.topSkills, key = { it.skill }) { item ->
                            Surface(
                                color = Color.White,
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, Slate200),
                                modifier = Modifier.clickable { onSkillClick(item.skill) },
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Text(item.skill, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                    Surface(color = Brand50, shape = RoundedCornerShape(50)) {
                                        Text(
                                            "${item.count}",
                                            color = Brand700,
                                            style = MaterialTheme.typography.labelSmall,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = state.query,
                    onValueChange = onQueryChange,
                    placeholder = { Text("Search posts or students…") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    trailingIcon = {
                        TextButton(onClick = onSearch) { Text("Go", fontWeight = FontWeight.Bold) }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().background(Color.White, RoundedCornerShape(14.dp)),
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("all", "projects", "internships", "achievements")) { key ->
                        FilterChip(
                            selected = state.topic == key,
                            onClick = { onTopicChange(key) },
                            label = { Text(key.replaceFirstChar { it.uppercase() }) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = Brand700,
                                selectedLabelColor = Color.White,
                            ),
                        )
                    }
                }
            }
        }

        state.error?.let { item { ErrorBanner(it) } }

        if (state.loadingFeed) {
            item { LoadingBox("Loading campus feed…") }
        } else if (state.posts.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.DynamicFeed,
                    title = "No posts yet",
                    subtitle = "Try another topic or share your work from your portfolio.",
                )
            }
        } else {
            items(state.posts, key = { "${it.kind}_${it.id}" }) { post ->
                FeedPostCard(post = post, baseUrl = baseUrl)
            }
            item {
                PaginationBar(
                    page = state.feedPage,
                    canNext = state.hasMoreFeed,
                    onPageChange = onPageChange,
                    prevLabel = "Newer",
                    nextLabel = "Older",
                )
            }
        }
    }
}

@Composable
private fun FeedPostCard(post: FeedPost, baseUrl: String) {
    val context = LocalContext.current
    val (badgeLabel, badgeBg, badgeFg, icon) = when {
        post.kind == "project" -> listOf("Project", Brand50, Brand700, Icons.Rounded.Code)
        post.category.equals("internship", ignoreCase = true) -> listOf("Internship", Indigo50, Indigo700, Icons.Rounded.Work)
        else -> listOf("Achievement", Amber100, Amber600, Icons.Rounded.EmojiEvents)
    }

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, Slate200),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    AvatarView(name = post.authorName, src = post.avatarUrl, baseUrl = baseUrl, size = 42.dp)
                    Column {
                        Text(post.authorName, style = MaterialTheme.typography.titleMedium)
                        Text(post.department, style = MaterialTheme.typography.labelSmall, color = Slate600)
                    }
                }
                StatusPill(
                    label = badgeLabel as String,
                    containerColor = badgeBg as Color,
                    contentColor = badgeFg as Color,
                )
            }

            Text(post.title, style = MaterialTheme.typography.titleLarge)

            if (post.description.isNotBlank()) {
                Text(post.description, style = MaterialTheme.typography.bodyMedium, color = Slate600)
            }

            if (post.techStack.isNotEmpty()) {
                SkillChipsRow(post.techStack, maxItems = 6)
            }

            val metaParts = listOfNotNull(post.issuer?.takeIf { it.isNotBlank() }, post.achievedOn?.takeIf { it.isNotBlank() })
            if (metaParts.isNotEmpty()) {
                Text(metaParts.joinToString(" • "), style = MaterialTheme.typography.labelSmall, color = Slate600)
            }

            val links = listOfNotNull(
                post.repoUrl?.takeIf { it.startsWith("http") }?.let { "Source code" to it },
                post.liveUrl?.takeIf { it.startsWith("http") }?.let { "Live demo" to it },
            )
            if (links.isNotEmpty()) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    links.forEach { (label, url) ->
                        TextButton(
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                            onClick = {
                                runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                            },
                        ) {
                            Text(label, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.width(4.dp))
                            Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                        }
                    }
                }
            }
        }
    }
}

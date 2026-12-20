package com.aman.campusfolio.ui.student

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.PickVisualMediaRequest
import coil.compose.AsyncImage
import com.aman.campusfolio.core.config.AppConfig
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Switch
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.semantics.Role
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.core.util.BatchFormatter
import com.aman.campusfolio.domain.model.StudentPortfolio
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SectionArt
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.SkillChipsRow
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Emerald50
import com.aman.campusfolio.ui.theme.Emerald700
import com.aman.campusfolio.ui.theme.Rose700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@Composable
fun StudentPortfolioScreen(
    state: StudentUiState,
    baseUrl: String,
    onEditProfile: (String, String?, String?, Double?, String, String, String, String?, String?, String?, String, () -> Unit) -> Unit,
    onAddProject: (String, String, String, String?, String?, Boolean, () -> Unit) -> Unit,
    onDeleteProject: (String) -> Unit,
    onAddAchievement: (String, String, String, String, String?, Boolean, () -> Unit) -> Unit,
    onUploadCertificate: (String, Uri) -> Unit,
    onDeleteAchievement: (String) -> Unit,
    onToggleShare: (String, String, Boolean) -> Unit,
    onOpenAvatarPicker: () -> Unit,
) {
    val context = LocalContext.current
    var showEditProfile by remember { mutableStateOf(false) }
    var showAddProject by remember { mutableStateOf(false) }
    var showAddAchievement by remember { mutableStateOf(false) }

    var certificateFor by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf<String?>(null) }
    val certificatePicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        val id = certificateFor
        certificateFor = null
        if (uri != null && id != null) onUploadCertificate(id, uri)
    }
    val profile = state.profile
    if (state.loadingProfile && profile == null) {
        LoadingBox("Loading your portfolio…")
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        state.error?.let { item { ErrorBanner(it) } }
        if (profile != null) {
            item {
                GradientBanner(
                    art = SectionArt.Profile,
                    eyebrow = profile.rollNumber,
                    title = profile.fullName,
                    subtitle = listOfNotNull(
                        profile.programme,
                        profile.department,
                        BatchFormatter.format(profile.batch, profile.yearOfStudy),
                        profile.cgpa?.let { "CGPA %.2f".format(it) },
                    ).joinToString(" • "),
                    trailing = {
                        AvatarView(name = profile.fullName, src = profile.avatarUrl, baseUrl = baseUrl, size = 78.dp)
                    },
                    bottomContent = {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { showEditProfile = true }, colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = Brand50, contentColor = Brand700)) {
                                Icon(Icons.Rounded.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Edit profile")
                            }
                            OutlinedButton(onClick = onOpenAvatarPicker) {
                                Text("Avatar", color = Color.White)
                            }
                        }
                    },
                )
            }

            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    listOf(
                        "Projects" to profile.projects.size,
                        "Milestones" to profile.achievements.size,
                        "Skills" to profile.skills.size,
                    ).forEach { (label, count) ->
                        androidx.compose.material3.Surface(
                            modifier = Modifier.weight(1f), shape = RoundedCornerShape(18.dp), color = Color.White,
                        ) {
                            Column(Modifier.padding(vertical = 14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                androidx.compose.animation.AnimatedContent(count, label = "Portfolio count") {
                                    Text(it.toString(), style = MaterialTheme.typography.headlineSmall, color = Brand700)
                                }
                                Text(label, style = MaterialTheme.typography.labelLarge, color = Slate600)
                            }
                        }
                    }
                }
            }

            if (profile.headline.isNotBlank() || profile.bio.isNotBlank() || profile.skills.isNotEmpty() ||
                listOf(profile.githubUrl, profile.linkedinUrl, profile.portfolioUrl).any { it?.startsWith("http") == true }) item {
                Card(
                    shape = RoundedCornerShape(22.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (profile.headline.isNotBlank()) {
                            Text(profile.headline, style = MaterialTheme.typography.titleMedium)
                        }
                        if (profile.bio.isNotBlank()) {
                            Text(profile.bio, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        }
                        if (profile.skills.isNotEmpty()) {
                            SkillChipsRow(profile.skills, maxItems = 12)
                        }
                        val links = listOfNotNull(
                            profile.githubUrl?.takeIf { it.startsWith("http") }?.let { "GitHub" to it },
                            profile.linkedinUrl?.takeIf { it.startsWith("http") }?.let { "LinkedIn" to it },
                            profile.portfolioUrl?.takeIf { it.startsWith("http") }?.let { "Website" to it },
                        )
                        if (links.isNotEmpty()) {
                            androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
                    }
                }
            }

            // Projects header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Projects (${profile.projects.size})", style = MaterialTheme.typography.titleLarge)
                    Button(onClick = { showAddProject = true }, contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)) {
                        Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Add")
                    }
                }
            }

            items(profile.projects, key = { "p_${it.id}" }) { pr ->
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.animateItem().fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(Icons.Rounded.Code, contentDescription = null, tint = Brand700, modifier = Modifier.size(18.dp))
                                Text(pr.title, style = MaterialTheme.typography.titleMedium)
                            }
                            StatusPill(
                                label = if (pr.sharedAt != null) "Shared" else "Private",
                                containerColor = if (pr.sharedAt != null) Emerald50 else Brand50,
                                contentColor = if (pr.sharedAt != null) Emerald700 else Brand700,
                            )
                        }
                        if (pr.description.isNotBlank()) {
                            Text(pr.description, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        }
                        SkillChipsRow(pr.techStack, maxItems = 6)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            TextButton(onClick = { onToggleShare("projects", pr.id, pr.sharedAt == null) }) {
                                Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (pr.sharedAt != null) "Remove from Feed" else "Share on Feed")
                            }
                            IconButton(onClick = { onDeleteProject(pr.id) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = Rose700)
                            }
                        }
                    }
                }
            }

            // Achievements header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Achievements & internships (${profile.achievements.size})", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    Button(onClick = { showAddAchievement = true }, contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)) {
                        Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Add")
                    }
                }
            }

            items(profile.achievements, key = { "a_${it.id}" }) { ac ->
                val isIntern = ac.category.equals("internship", ignoreCase = true)
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.animateItem().fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(
                                    if (isIntern) Icons.Rounded.Work else Icons.Rounded.EmojiEvents,
                                    contentDescription = null,
                                    tint = Brand700,
                                    modifier = Modifier.size(18.dp),
                                )
                                Text(ac.title, style = MaterialTheme.typography.titleMedium)
                            }
                            StatusPill(
                                label = if (ac.sharedAt != null) "Shared" else "Private",
                                containerColor = if (ac.sharedAt != null) Emerald50 else Brand50,
                                contentColor = if (ac.sharedAt != null) Emerald700 else Brand700,
                            )
                        }
                        Text(
                            listOfNotNull(ac.category.replaceFirstChar { it.uppercase() }, ac.issuer.ifBlank { null }, ac.achievedOn).joinToString(" • "),
                            style = MaterialTheme.typography.labelSmall,
                            color = Slate600,
                        )
                        if (ac.description.isNotBlank()) {
                            Text(ac.description, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        }
                        if (!ac.imageUrl.isNullOrBlank()) {
                            AsyncImage(
                                model = AppConfig.resolveMediaUrl(baseUrl, ac.imageUrl),
                                contentDescription = "Certificate for " + ac.title,
                                modifier = Modifier.fillMaxWidth().height(160.dp),
                            )
                        }
                        OutlinedButton(enabled = !state.busy, onClick = {
                            certificateFor = ac.id
                            certificatePicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        }) { Text(if (ac.imageUrl.isNullOrBlank()) "Upload certificate" else "Replace certificate") }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            TextButton(onClick = { onToggleShare("achievements", ac.id, ac.sharedAt == null) }) {
                                Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (ac.sharedAt != null) "Remove from Feed" else "Share on Feed")
                            }
                            IconButton(onClick = { onDeleteAchievement(ac.id) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = Rose700)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showEditProfile && profile != null) {
        EditProfileSheet(profile = profile, busy = state.busy, onDismiss = { showEditProfile = false }, onSave = onEditProfile)
    }
    if (showAddProject) {
        AddProjectSheet(busy = state.busy, onDismiss = { showAddProject = false }, onSave = onAddProject)
    }
    if (showAddAchievement) {
        AddAchievementSheet(busy = state.busy, onDismiss = { showAddAchievement = false }, onSave = onAddAchievement)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EditProfileSheet(
    profile: StudentPortfolio,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (String, String?, String?, Double?, String, String, String, String?, String?, String?, String, () -> Unit) -> Unit,
) {
    var dept by remember { mutableStateOf(profile.department) }
    var programme by remember { mutableStateOf(profile.programme ?: "") }
    var batch by remember { mutableStateOf(profile.batch ?: "2023-27") }
    var cgpa by remember { mutableStateOf(profile.cgpa?.toString() ?: "") }
    var headline by remember { mutableStateOf(profile.headline) }
    var bio by remember { mutableStateOf(profile.bio) }
    var skills by remember { mutableStateOf(profile.skills.joinToString(", ")) }
    var github by remember { mutableStateOf(profile.githubUrl ?: "") }
    var linkedin by remember { mutableStateOf(profile.linkedinUrl ?: "") }
    var website by remember { mutableStateOf(profile.portfolioUrl ?: "") }
    var batchExpanded by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = Color.White) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Edit Profile", style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(headline, { headline = it }, label = { Text("Headline") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(bio, { bio = it }, label = { Text("Bio") }, minLines = 2, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedTextField(dept, { dept = it }, label = { Text("Department") }, singleLine = true, modifier = Modifier.weight(1f))
                OutlinedTextField(programme, { programme = it }, label = { Text("Programme") }, singleLine = true, modifier = Modifier.weight(0.7f))
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                ExposedDropdownMenuBox(
                    expanded = batchExpanded,
                    onExpandedChange = { batchExpanded = !batchExpanded },
                    modifier = Modifier.weight(1f),
                ) {
                    OutlinedTextField(
                        value = batch,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Batch") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = batchExpanded) },
                        modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = batchExpanded, onDismissRequest = { batchExpanded = false }) {
                        BatchFormatter.BATCH_OPTIONS.forEach { opt ->
                            DropdownMenuItem(text = { Text(opt) }, onClick = { batch = opt; batchExpanded = false })
                        }
                    }
                }
                OutlinedTextField(cgpa, { cgpa = it }, label = { Text("CGPA / 10") }, singleLine = true, modifier = Modifier.weight(1f))
            }
            OutlinedTextField(skills, { skills = it }, label = { Text("Skills (comma-separated)") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(github, { github = it }, label = { Text("GitHub URL") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(linkedin, { linkedin = it }, label = { Text("LinkedIn URL") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(website, { website = it }, label = { Text("Portfolio / Personal Website") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(onClick = onDismiss, enabled = !busy, modifier = Modifier.weight(1f)) { Text("Cancel") }
                Button(
                    enabled = !busy,
                    onClick = {
                        onSave(
                            dept, programme.ifBlank { null }, batch.ifBlank { null }, cgpa.toDoubleOrNull(),
                            headline, bio, skills, github.ifBlank { null }, linkedin.ifBlank { null },
                            website.ifBlank { null }, bio, onDismiss,
                        )
                    },
                    modifier = Modifier.weight(1f),
                ) { Text(if (busy) "Saving…" else "Save changes") }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddProjectSheet(
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String?, String?, Boolean, () -> Unit) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var stack by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var repo by remember { mutableStateOf("") }
    var live by remember { mutableStateOf("") }
    var share by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = Color.White) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Add Project", style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(title, { title = it }, label = { Text("Project name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(stack, { stack = it }, label = { Text("Tech stack (comma-separated)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(desc, { desc = it }, label = { Text("What you built & results") }, minLines = 3, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(repo, { repo = it }, label = { Text("Source code URL") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(live, { live = it }, label = { Text("Live demo URL") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            FeedVisibility(share) { share = it }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(onClick = onDismiss, enabled = !busy, modifier = Modifier.weight(1f)) { Text("Cancel") }
                Button(
                    enabled = !busy && title.isNotBlank(),
                    onClick = { onSave(title, desc, stack, repo, live, share, onDismiss) },
                    modifier = Modifier.weight(1f),
                ) { Text(if (busy) "Saving…" else if (share) "Save & share" else "Save project") }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddAchievementSheet(
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (String, String, String, String, String?, Boolean, () -> Unit) -> Unit,
) {
    val categories = listOf("award", "hackathon", "internship", "research", "open_source", "startup", "patent", "certification", "fellowship", "club", "sports", "arts", "community")
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("award") }
    var issuer by remember { mutableStateOf("") }
    var achievedOn by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var share by remember { mutableStateOf(false) }
    var expanded by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = Color.White) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Add Achievement / Internship", style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(title, { title = it }, label = { Text("Title / Role") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = !expanded }) {
                OutlinedTextField(
                    value = category.replace('_', ' ').replaceFirstChar { it.uppercase() },
                    onValueChange = {},
                    readOnly = true,
                    label = { Text("Category") },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                    modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                )
                ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                    categories.forEach { cat ->
                        DropdownMenuItem(
                            text = { Text(cat.replace('_', ' ').replaceFirstChar { it.uppercase() }) },
                            onClick = { category = cat; expanded = false },
                        )
                    }
                }
            }
            OutlinedTextField(issuer, { issuer = it }, label = { Text("Issuer / Company") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(achievedOn, { achievedOn = it }, label = { Text("Date (YYYY-MM)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(desc, { desc = it }, label = { Text("Description & impact") }, minLines = 2, modifier = Modifier.fillMaxWidth())
            FeedVisibility(share) { share = it }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(onClick = onDismiss, enabled = !busy, modifier = Modifier.weight(1f)) { Text("Cancel") }
                Button(
                    enabled = !busy && title.isNotBlank(),
                    onClick = { onSave(title, category, issuer, desc, achievedOn, share, onDismiss) },
                    modifier = Modifier.weight(1f),
                ) { Text(if (busy) "Saving…" else if (share) "Save & share" else "Save entry") }
            }
        }
    }
}

@Composable
private fun FeedVisibility(shared: Boolean, onChange: (Boolean) -> Unit) {
    val background = animateColorAsState(if (shared) Brand50 else Color(0xFFF2F5F8), label = "Sharing choice")
    androidx.compose.material3.Surface(
        color = background.value, shape = RoundedCornerShape(20.dp),
        modifier = Modifier.fillMaxWidth().toggleable(shared, role = Role.Switch, onValueChange = onChange),
    ) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f).animateContentSize()) {
                Text("Share on Campus Feed", style = MaterialTheme.typography.titleMedium)
                Text(if (shared) "Students and faculty will see this post." else "Save to your portfolio without posting.",
                    style = MaterialTheme.typography.bodyMedium, color = Slate600)
            }
            Switch(checked = shared, onCheckedChange = null)
        }
    }
}

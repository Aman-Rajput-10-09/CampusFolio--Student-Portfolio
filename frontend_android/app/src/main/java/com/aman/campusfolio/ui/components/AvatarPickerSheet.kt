package com.aman.campusfolio.ui.components

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.aman.campusfolio.core.util.AvatarPresets
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AvatarPickerSheet(
    userName: String,
    currentAvatarUrl: String?,
    baseUrl: String,
    onDismiss: () -> Unit,
    busy: Boolean,
    error: String?,
    onSave: (String?, Uri?) -> Unit,
) {
    val current = AvatarPresets.presetPath(currentAvatarUrl) ?: currentAvatarUrl
    var draft by rememberSaveable { mutableStateOf(current) }
    var photo by rememberSaveable { mutableStateOf<Uri?>(null) }
    val picker = rememberLauncherForActivityResult(PickVisualMedia()) { uri ->
        if (uri != null) photo = uri
    }
    fun choose(path: String?) {
        photo = null
        draft = path
    }

    ModalBottomSheet(
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = Color.White,
    ) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp).padding(bottom = 16.dp)) {
            Column(
                Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("Your profile picture", style = MaterialTheme.typography.headlineSmall)
                Text("Pick an avatar or use your own photo.", color = Slate600)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    if (photo != null) {
                        AsyncImage(
                            model = photo, contentDescription = "Selected photo preview",
                            contentScale = ContentScale.Crop, modifier = Modifier.size(68.dp).clip(CircleShape),
                        )
                    } else {
                        AvatarView(name = userName, src = draft, baseUrl = baseUrl, size = 68.dp)
                    }
                    Column(Modifier.weight(1f)) {
                        Text(userName, style = MaterialTheme.typography.titleMedium)
                        Text(
                            when {
                                photo != null -> "New photo"
                                draft == null -> "Initials"
                                draft == current -> "Current picture"
                                else -> "Avatar preview"
                            },
                            style = MaterialTheme.typography.bodyMedium, color = Slate600,
                        )
                    }
                }
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Avatars", Modifier.weight(1f), style = MaterialTheme.typography.titleMedium)
                    TextButton(
                        enabled = !busy,
                        onClick = { choose(AvatarPresets.paths.filterNot { it == draft }.random()) },
                    ) {
                        Icon(Icons.Rounded.Shuffle, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Shuffle")
                    }
                }
                Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    AvatarPresets.paths.chunked(4).forEach { row ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            row.forEach { path ->
                                val selected = photo == null && draft == path
                                val zoom by animateFloatAsState(if (selected) 1.1f else 1f, label = "Avatar selection")
                                val shape = RoundedCornerShape(18.dp)
                                Surface(
                                    color = if (selected) Brand50 else Color.White,
                                    border = if (selected) BorderStroke(2.dp, Brand700) else BorderStroke(1.dp, Slate200),
                                    shape = shape,
                                    modifier = Modifier.weight(1f).clip(shape).selectable(
                                        selected = selected, enabled = !busy, role = Role.RadioButton,
                                        onClick = { choose(path) },
                                    ),
                                ) {
                                    Box(Modifier.height(70.dp), contentAlignment = Alignment.Center) {
                                        Box(Modifier.scale(zoom)) {
                                            AvatarView(
                                                name = path.substringAfterLast('/').substringBefore('.').replaceFirstChar { it.uppercase() },
                                                src = path, baseUrl = baseUrl, size = 52.dp,
                                            )
                                        }
                                        if (selected) Icon(
                                            Icons.Rounded.CheckCircle, null, tint = Brand700,
                                            modifier = Modifier.align(Alignment.TopEnd).padding(3.dp).size(18.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    OutlinedButton(enabled = !busy, onClick = { picker.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly)) }) {
                        Icon(Icons.Rounded.PhotoLibrary, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Gallery photo")
                    }
                    TextButton(enabled = !busy && (draft != null || photo != null), onClick = { choose(null) }) {
                        Text("Use initials")
                    }
                }
                if (photo != null) {
                    TextButton(enabled = !busy, onClick = { photo = null }) { Text("Discard selected photo") }
                }
            }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error, maxLines = 3) }
            Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(enabled = !busy, onClick = onDismiss, modifier = Modifier.weight(1f)) { Text("Cancel") }
                Button(
                    enabled = !busy && (photo != null || draft != current),
                    onClick = { onSave(if (photo == null) draft else null, photo) },
                    modifier = Modifier.weight(1f),
                ) {
                    Text(when {
                        busy -> "Saving…"
                        photo != null -> "Save photo"
                        draft == null -> "Save initials"
                        else -> "Save avatar"
                    })
                }
            }
        }
    }
}

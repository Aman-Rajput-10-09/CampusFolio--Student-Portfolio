package com.aman.campusfolio.ui.components

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.PickVisualMediaRequest
import coil.compose.AsyncImage
import android.net.Uri
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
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
import androidx.compose.ui.unit.dp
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
    var draft by remember { mutableStateOf(currentAvatarUrl) }
    var photo by remember { mutableStateOf<Uri?>(null) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) {
        if (it != null) photo = it
    }
    val uploaded = AvatarPresets.isUploadedPhoto(draft)

    ModalBottomSheet(onDismissRequest = { if (!busy) onDismiss() }, containerColor = Color.White) {
        Column(
            modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Choose your avatar", style = MaterialTheme.typography.titleLarge)
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (photo != null) {
                    AsyncImage(model = photo, contentDescription = "New photo preview", modifier = Modifier.size(60.dp))
                } else AvatarView(name = userName, src = draft, baseUrl = baseUrl, size = 60.dp)
                Column {
                    Text(userName, style = MaterialTheme.typography.titleMedium)
                    Text(
                        when {
                            photo != null -> "New photo selected"
                            uploaded -> "Uploaded profile photo"
                            draft != null -> "Custom avatar selected"
                            else -> "Auto-assigned avatar"
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = Slate600,
                    )
                }
            }

            OutlinedButton(enabled = !busy, onClick = {
                picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
            }) { Text("Choose photo from gallery") }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            if (photo != null) {
                TextButton(enabled = !busy, onClick = { photo = null }) { Text("Discard selected photo") }
            } else if (uploaded) {
                Surface(
                    color = Color(0xFFF8FAFC),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            "You already have an uploaded photo. Remove it if you'd like to pick an avatar instead.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Slate600,
                        )
                        OutlinedButton(onClick = { draft = null }) {
                            Text("Remove uploaded photo")
                        }
                    }
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Avatar options", style = MaterialTheme.typography.labelLarge)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                val pool = AvatarPresets.PRESET_PATHS.filter { it != draft }
                                draft = pool.randomOrNull()
                            },
                        ) {
                            Icon(Icons.Rounded.Shuffle, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Random")
                        }
                        if (draft != null) {
                            OutlinedButton(onClick = { draft = null }) { Text("Auto") }
                        }
                    }
                }

                LazyVerticalGrid(
                    columns = GridCells.Fixed(4),
                    modifier = Modifier.fillMaxWidth().height(210.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    itemsIndexed(AvatarPresets.PRESET_PATHS) { idx, path ->
                        val selected = draft == path
                        Surface(
                            color = if (selected) Brand50 else Color.White,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) Brand700 else Slate200),
                            modifier = Modifier.clickable { draft = path },
                        ) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier.padding(vertical = 10.dp),
                            ) {
                                AvatarView(name = "Option ${idx + 1}", src = path, baseUrl = baseUrl, size = 46.dp)
                                if (selected) {
                                    Icon(
                                        Icons.Rounded.CheckCircle,
                                        contentDescription = "Selected",
                                        tint = Brand700,
                                        modifier = Modifier.align(Alignment.TopEnd).padding(4.dp).size(16.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedButton(enabled = !busy, onClick = onDismiss, modifier = Modifier.weight(1f)) { Text("Cancel") }
                Button(enabled = !busy, onClick = { onSave(draft, photo) }, modifier = Modifier.weight(1f)) { Text(if (busy) "Saving…" else "Save avatar") }
            }
        }
    }
}

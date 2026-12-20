package com.aman.campusfolio.ui.components

import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.domain.model.NotificationItem
import com.aman.campusfolio.ui.theme.Amber100
import com.aman.campusfolio.ui.theme.Amber600
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Emerald50
import com.aman.campusfolio.ui.theme.Emerald700
import com.aman.campusfolio.ui.theme.Indigo50
import com.aman.campusfolio.ui.theme.Indigo700
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationSheet(
    items: List<NotificationItem>,
    unreadCount: Int,
    onDismiss: () -> Unit,
    onItemClick: (NotificationItem) -> Unit,
    onMarkAllRead: () -> Unit,
) {
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = Color.White) {
        Column(modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp)) {
            androidx.compose.foundation.layout.FlowRow(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp),
                itemVerticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Notifications", style = MaterialTheme.typography.titleLarge)
                    if (unreadCount > 0) StatusPill("$unreadCount new")
                }
                if (unreadCount > 0) {
                    TextButton(onClick = onMarkAllRead) {
                        Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Mark all read")
                    }
                }
            }
            HorizontalDivider()
            if (items.isEmpty()) {
                Box(
                    modifier = Modifier.fillMaxWidth().padding(36.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.NotificationsNone, contentDescription = null, tint = Brand700, modifier = Modifier.size(32.dp))
                        Text("You're all caught up", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Live notice & campus feed updates appear here.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Slate600,
                        )
                    }
                }
            } else {
                LazyColumn(modifier = Modifier.fillMaxWidth().height(360.dp)) {
                    items(items, key = { it.id }) { item ->
                        val (icon, bg, fg) = when (item.kind) {
                            "notice" -> Triple(Icons.Rounded.Campaign, Amber100, Amber600)
                            "feed_project" -> Triple(Icons.Rounded.Code, Brand50, Brand700)
                            "feed_internship" -> Triple(Icons.Rounded.Work, Indigo50, Indigo700)
                            else -> Triple(Icons.Rounded.EmojiEvents, Emerald50, Emerald700)
                        }
                        Row(
                            modifier = Modifier.animateItem()
                                .fillMaxWidth()
                                .background(if (item.isRead) Color.White else Brand50.copy(alpha = 0.55f))
                                .clickable { onItemClick(item) }
                                .padding(horizontal = 20.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.Top,
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(10.dp)).background(bg),
                            ) {
                                Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.size(20.dp))
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(item.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                if (item.message.isNotBlank()) {
                                    Text(item.message, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                                }
                            }
                            if (!item.isRead) {
                                Box(modifier = Modifier.padding(top = 6.dp).size(8.dp).clip(CircleShape).background(Brand700))
                            }
                        }
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                    }
                }
            }
        }
    }
}

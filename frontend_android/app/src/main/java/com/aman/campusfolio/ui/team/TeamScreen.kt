package com.aman.campusfolio.ui.team

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.GroupAdd
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.domain.model.TeamMember
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.GradientBanner
import com.aman.campusfolio.ui.components.SkillChipsRow
import com.aman.campusfolio.ui.components.StatusPill
import com.aman.campusfolio.ui.theme.Brand50
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Slate200
import com.aman.campusfolio.ui.theme.Slate600

private val TEAM_MEMBERS = listOf(
    TeamMember(
        name = "Aman Anand",
        rollNumber = "UE238009",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Backend, GenAI & Full-Stack Engineer",
        headline = "",
        avatarPath = "/uploads/cba270d450264d34b99d194876b201fc.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/aman-anand-65221b2a0/",
    ),
    TeamMember(
        name = "Ankit Kumar",
        rollNumber = "UE238015",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Backend & AI Engineer",
        headline = "",
        avatarPath = "/assets/team/ue238015.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/ankit-kumar-rajera/",
    ),
    TeamMember(
        name = "Anurag",
        rollNumber = "UE238016",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Full-Stack & AI Integration Engineer",
        headline = "",
        avatarPath = "/assets/team/ue238016.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/anurag-a0342827b/",
    ),
    TeamMember(
        name = "Bhavesh Singh",
        rollNumber = "UE238028",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Team Leader, Architecture Designer & Backend Platform Engineer",
        headline = "",
        avatarPath = "/assets/team/ue238028.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/bhaveshsre/",
    ),
    TeamMember(
        name = "Prince Kumar",
        rollNumber = "UE238072",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Database Engineer & Data Architect",
        headline = "",
        avatarPath = "/assets/team/ue238073.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/prince-kumar-273b7441a/",
    ),
    TeamMember(
        name = "Prince Kumar",
        rollNumber = "UE238073",
        department = "Information Technology",
        batch = "Batch 2023-27",
        role = "Full-Stack & Cloud Deployment Engineer",
        headline = "",
        avatarPath = "/assets/team/ue238072.jpg",
        skills = emptyList(),
        linkedinUrl = "https://www.linkedin.com/in/prince-kumar-430862290/",
    ),
)

@Composable
fun TeamScreen(baseUrl: String) {
    val context = LocalContext.current

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            GradientBanner(
                eyebrow = "Built for our College",
                title = "Team CampusFolio",
                subtitle = "Engineered for students to showcase real work, faculty to discover talent, and our department to publish annual newsletters.",
                trailing = {
                    Icon(Icons.Rounded.Favorite, contentDescription = null, tint = Color(0xFFFDA4AF), modifier = Modifier.size(28.dp))
                },
            )
        }

        TEAM_MEMBERS.forEach { member ->
            item {
                Card(
                    shape = RoundedCornerShape(22.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .background(Brush.horizontalGradient(listOf(Brand700, Color(0xFF14B8A6), Color(0xFF34D399)))),
                        )
                        Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(14.dp),
                            ) {
                                AvatarView(
                                    name = member.name,
                                    src = member.avatarPath,
                                    baseUrl = baseUrl,
                                    size = 76.dp,
                                    borderColor = Brand700.copy(alpha = 0.35f),
                                )
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                    StatusPill(member.role, Brand50, Brand700)
                                    Text(member.name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                                    Text("Roll No: ${member.rollNumber}", style = MaterialTheme.typography.labelLarge, color = Brand700)
                                    Text("${member.department} • ${member.batch}", style = MaterialTheme.typography.labelSmall, color = Slate600)
                                }
                            }

                            if (member.headline.isNotBlank()) {
                                Text(member.headline, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                            }
                            if (member.skills.isNotEmpty()) {
                                SkillChipsRow(member.skills, maxItems = 10)
                            }

                            if (member.githubUrl != null || member.linkedinUrl != null || member.portfolioUrl != null) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                    member.githubUrl?.let { url ->
                                        OutlinedButton(
                                            onClick = { runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } },
                                            modifier = Modifier.weight(1f),
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
                                        ) { Text("GitHub") }
                                    }
                                    member.linkedinUrl?.let { url ->
                                        OutlinedButton(
                                            onClick = { runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } },
                                            modifier = Modifier.weight(1f),
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
                                        ) { Text("LinkedIn") }
                                    }
                                    member.portfolioUrl?.let { url ->
                                        Button(
                                            onClick = { runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) } },
                                            modifier = Modifier.weight(1f),
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
                                        ) {
                                            Text("Website")
                                            Spacer(Modifier.width(3.dp))
                                            Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Surface(
                color = Color.White,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, Slate200),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Icon(Icons.Rounded.GroupAdd, contentDescription = null, tint = Brand700, modifier = Modifier.size(26.dp))
                    Column {
                        Text("Open for Contributors", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Future student developers, designers & editors who contribute will be credited here.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Slate600,
                        )
                    }
                }
            }
        }

        item {
            Text("What powers CampusFolio", style = MaterialTheme.typography.titleMedium)
        }

        val highlights = listOf(
            Triple(Icons.Rounded.VerifiedUser, "Verified Portfolios", "Admin-approved accounts & privacy-safe peer discovery."),
            Triple(Icons.Rounded.AutoAwesome, "AI Portfolio Assistant", "Hybrid RAG search ranking students with excerpts."),
            Triple(Icons.Rounded.Campaign, "Live Feed & Alerts", "Real-time SSE notifications & auto-expiring notices."),
            Triple(Icons.Rounded.Newspaper, "Newsletter Studio", "Dynamic A4 editions & print-ready PDF export."),
        )
        highlights.forEach { (icon, title, desc) ->
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Slate200),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Icon(icon, contentDescription = null, tint = Brand700, modifier = Modifier.size(22.dp))
                        Column {
                            Text(title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            Text(desc, style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        }
                    }
                }
            }
        }
    }
}

package com.aman.campusfolio.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.DynamicFeed
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.Person
import androidx.compose.ui.graphics.vector.ImageVector
import com.aman.campusfolio.domain.model.UserRole

enum class AppDestination(
    val route: String,
    val label: String,
    val icon: ImageVector,
) {
    FEED("feed", "Feed", Icons.Rounded.DynamicFeed),
    NOTICES("notices", "Notices", Icons.Rounded.Campaign),
    PORTFOLIO("portfolio", "Portfolio", Icons.Rounded.Person),
    PEERS("peers", "Peers", Icons.Rounded.Groups),
    DIRECTORY("directory", "Students", Icons.Rounded.Groups),
    AI_BOT("ai_bot", "AI Bot", Icons.Rounded.AutoAwesome),
    CONTRIBUTIONS("contributions", "Stories", Icons.Rounded.Newspaper),
    TEAM("team", "Team", Icons.Rounded.Code);

    companion object {
        fun forRole(role: UserRole): List<AppDestination> = when (role) {
            UserRole.FACULTY -> listOf(FEED, DIRECTORY, AI_BOT, NOTICES, CONTRIBUTIONS)
            UserRole.ADMIN -> emptyList()
            UserRole.STUDENT -> listOf(FEED, PORTFOLIO, PEERS, NOTICES, CONTRIBUTIONS)
        }
    }
}

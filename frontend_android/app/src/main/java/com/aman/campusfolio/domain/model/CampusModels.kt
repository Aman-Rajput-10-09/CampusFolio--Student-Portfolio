package com.aman.campusfolio.domain.model

data class FeedPost(
    val id: String,
    val kind: String,
    val category: String,
    val authorName: String,
    val department: String,
    val avatarUrl: String? = null,
    val title: String,
    val description: String,
    val sharedAt: String,
    val techStack: List<String> = emptyList(),
    val repoUrl: String? = null,
    val liveUrl: String? = null,
    val issuer: String? = null,
    val achievedOn: String? = null,
)

data class FeedPage(
    val posts: List<FeedPost>,
    val hasMore: Boolean,
    val viewerDepartment: String? = null,
    val viewerAvatarUrl: String? = null,
)

data class Notice(
    val id: String,
    val title: String,
    val body: String,
    val authorName: String,
    val designation: String,
    val postedAt: String,
    val expiresAt: String,
    val canRemove: Boolean,
)

data class TopSkill(
    val skill: String,
    val count: Int,
)

data class NotificationItem(
    val id: String,
    val kind: String,
    val title: String,
    val message: String,
    val link: String,
    val isRead: Boolean,
    val createdAt: String,
)

data class NotificationFeed(
    val items: List<NotificationItem>,
    val unreadCount: Int,
)

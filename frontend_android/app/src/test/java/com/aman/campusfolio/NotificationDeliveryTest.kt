package com.aman.campusfolio

import com.aman.campusfolio.core.notifications.pendingAlerts
import com.aman.campusfolio.domain.model.NotificationItem
import org.junit.Assert.*
import org.junit.Test

class NotificationDeliveryTest {
    private val notice = NotificationItem("new", "notice", "Exam", "Staff", "/notices", false, "")

    @Test fun firstLaunchSeedsHistoryButLiveNoticesStillAlert() {
        assertTrue(pendingAlerts(listOf(notice), emptySet(), false, false).isEmpty())
        assertEquals(listOf(notice), pendingAlerts(listOf(notice), emptySet(), false, true))
    }

    @Test fun immediateResumeShowsOnlyUnseenUnreadNotices() {
        val items = listOf(notice, notice, notice.copy(id = "old"), notice.copy(id = "read", isRead = true))
        assertEquals(listOf(notice), pendingAlerts(items, setOf("old"), true, false))
        assertTrue(pendingAlerts(items, setOf("old", "new"), true, true).isEmpty())
    }
}

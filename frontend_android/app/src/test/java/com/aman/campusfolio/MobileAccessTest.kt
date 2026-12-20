package com.aman.campusfolio

import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.data.repository.mobileSession
import com.aman.campusfolio.domain.model.AccountStatus
import com.aman.campusfolio.domain.model.User
import com.aman.campusfolio.domain.model.UserRole
import com.aman.campusfolio.ui.navigation.AppDestination
import org.junit.Assert.*
import org.junit.Test

class MobileAccessTest {
    private fun user(role: UserRole) = User("1", "test@example.org", "Test", role, AccountStatus.ACTIVE)

    @Test fun adminClearsCachedSessionAndCannotSaveCredentials() {
        var cleared = false
        val result = NetworkResult.Success(user(UserRole.ADMIN)).mobileSession({ cleared = true }) {
            fail("Admin session was saved")
        } as NetworkResult.Error
        assertTrue(cleared)
        assertTrue(result.adminWebOnly)
        assertTrue(result.message.contains("website"))
        assertTrue(AppDestination.forRole(UserRole.ADMIN).isEmpty())
    }

    @Test fun studentsAndFacultyKeepTheirSessionAndStartOnFeed() {
        for (role in listOf(UserRole.STUDENT, UserRole.FACULTY)) {
            var saved: User? = null
            val response = NetworkResult.Success(user(role))
            assertEquals(response, response.mobileSession({ fail() }) { saved = it })
            assertEquals(user(role), saved)
            assertEquals(AppDestination.FEED, AppDestination.forRole(role).first())
        }
    }

    @Test fun ordinaryForbiddenResponseDoesNotTriggerAdminDialog() {
        val error = NetworkResult.Error("Approval pending", 403)
        assertFalse(error.adminWebOnly)
        assertSame(error, error.mobileSession({ fail() }) { fail() })
    }
}

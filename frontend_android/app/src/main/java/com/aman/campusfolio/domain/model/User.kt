package com.aman.campusfolio.domain.model

enum class UserRole(val wire: String) {
    ADMIN("admin"),
    FACULTY("faculty"),
    STUDENT("student");

    companion object {
        fun fromWire(value: String?): UserRole =
            entries.firstOrNull { it.wire.equals(value, ignoreCase = true) } ?: STUDENT
    }
}

enum class AccountStatus(val wire: String) {
    PENDING_APPROVAL("pending_approval"),
    ACTIVE("active"),
    REJECTED("rejected"),
    SUSPENDED("suspended");

    companion object {
        fun fromWire(value: String?): AccountStatus =
            entries.firstOrNull { it.wire.equals(value, ignoreCase = true) } ?: PENDING_APPROVAL
    }
}

data class User(
    val id: String,
    val email: String,
    val fullName: String,
    val role: UserRole,
    val status: AccountStatus,
    val avatarUrl: String? = null,
)

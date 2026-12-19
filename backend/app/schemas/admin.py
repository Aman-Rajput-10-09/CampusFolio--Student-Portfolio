from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import AccountStatus, UserRole


class AdminStatusUpdateRequest(BaseModel):
    action: Literal["approve", "reject", "suspend", "reactivate"]
    reason: str | None = Field(default=None, max_length=500)


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    status: AccountStatus
    rejection_reason: str | None = None
    verified_at: datetime | None = None
    created_at: datetime
    department: str | None = None
    identifier: str | None = None  # roll_number for student, employee_id for faculty
    avatar_url: str | None = None


class AdminStatsOut(BaseModel):
    total_users: int
    pending_approval: int
    active: int
    rejected: int
    suspended: int
    students: int
    faculty: int

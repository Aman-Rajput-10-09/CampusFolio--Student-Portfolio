from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

from app.models.user import AccountStatus, UserRole


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=200)
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["student", "faculty"]

    # Student-specific fields
    roll_number: str | None = Field(default=None, max_length=64)
    year_of_study: int | None = Field(default=None, ge=1, le=6)
    batch: str | None = Field(default=None, max_length=20)

    # Faculty-specific fields
    employee_id: str | None = Field(default=None, max_length=64)
    designation: str | None = Field(default="Assistant Professor", max_length=120)
    specialization: str | None = Field(default="", max_length=255)

    # Shared
    department: str = Field(..., min_length=2, max_length=120)

    @model_validator(mode="after")
    def validate_role_fields(self) -> "RegisterRequest":
        if self.role == "student":
            if not self.roll_number or not self.roll_number.strip():
                raise ValueError("roll_number is required for student registration")
            if self.year_of_study is None:
                self.year_of_study = 1
        elif self.role == "faculty":
            if not self.employee_id or not self.employee_id.strip():
                raise ValueError("employee_id is required for faculty registration")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class AvatarUpdateRequest(BaseModel):
    avatar_url: str | None = Field(default=None, max_length=500)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    status: AccountStatus
    avatar_url: str | None = None
    rejection_reason: str | None = None
    verified_at: datetime | None = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

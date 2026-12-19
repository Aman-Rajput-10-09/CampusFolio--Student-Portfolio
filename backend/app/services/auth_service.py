from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.batch import derive_batch
from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.services.notification_service import publish_notification
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut


async def register_user(db: AsyncSession, payload: RegisterRequest) -> User:
    normalized_email = payload.email.lower().strip()
    existing = await db.execute(select(User).where(User.email == normalized_email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    canonical_department = payload.department.strip()
    if payload.role == "student":
        allowed = get_settings().allowed_registration_department_list
        allowed_map = {d.lower(): d for d in allowed}
        if canonical_department.lower() not in allowed_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Student registration is currently open only for: {', '.join(allowed)}",
            )
        canonical_department = allowed_map[canonical_department.lower()]

        roll = payload.roll_number.strip()  # type: ignore[union-attr]
        dup_roll = await db.execute(
            select(StudentProfile).where(StudentProfile.roll_number == roll)
        )
        if dup_roll.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A student with this roll number already exists",
            )
    else:
        emp_id = payload.employee_id.strip()  # type: ignore[union-attr]
        dup_emp = await db.execute(
            select(FacultyProfile).where(FacultyProfile.employee_id == emp_id)
        )
        if dup_emp.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A faculty member with this employee ID already exists",
            )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=UserRole(payload.role),
        status=AccountStatus.PENDING_APPROVAL,
    )
    db.add(user)
    await db.flush()

    if payload.role == "student":
        batch_val = (payload.batch or "").strip() or derive_batch(
            payload.roll_number, payload.year_of_study
        )
        db.add(
            StudentProfile(
                user_id=user.id,
                roll_number=payload.roll_number.strip(),  # type: ignore[union-attr]
                department=canonical_department,
                year_of_study=payload.year_of_study or 1,
                batch=batch_val,
            )
        )
    else:
        db.add(
            FacultyProfile(
                user_id=user.id,
                employee_id=payload.employee_id.strip(),  # type: ignore[union-attr]
                department=canonical_department,
                designation=(payload.designation or "Assistant Professor").strip(),
                specialization=(payload.specialization or "").strip(),
            )
        )

    await db.commit()
    await db.refresh(user)
    await publish_notification(
        db,
        kind="verification_request",
        title=f"New {user.role.value} awaiting verification",
        message=f"{user.full_name} ({canonical_department}) requested access.",
        link="/admin",
        actor_id=user.id,
        target_role="admin",
    )
    return user


async def authenticate_user(db: AsyncSession, payload: LoginRequest) -> TokenResponse:
    normalized_email = payload.email.lower().strip()
    result = await db.execute(select(User).where(User.email == normalized_email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.status == AccountStatus.PENDING_APPROVAL:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is pending approval by an administrator.",
        )
    if user.status == AccountStatus.REJECTED:
        reason = f" Reason: {user.rejection_reason}" if user.rejection_reason else ""
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your account registration was rejected.{reason}",
        )
    if user.status == AccountStatus.SUSPENDED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended. Please contact an administrator.",
        )

    token = create_access_token({"sub": user.id, "role": user.role.value})
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))

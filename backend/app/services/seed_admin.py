import argparse
import asyncio
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.user import AccountStatus, User, UserRole


async def seed_admin_user(
    db: AsyncSession,
    email: str,
    full_name: str,
    password: str,
) -> tuple[User, bool]:
    normalized_email = email.lower().strip()
    result = await db.execute(select(User).where(User.email == normalized_email))
    existing = result.scalar_one_or_none()
    if existing is not None:
        return existing, False

    admin = User(
        email=normalized_email,
        full_name=full_name.strip(),
        password_hash=hash_password(password),
        role=UserRole.ADMIN,
        status=AccountStatus.ACTIVE,
        verified_at=datetime.now(timezone.utc),
    )
    db.add(admin)
    await db.commit()
    await db.refresh(admin)
    return admin, True


async def _run_cli(email: str, full_name: str, password: str) -> None:
    async with AsyncSessionLocal() as session:
        admin, created = await seed_admin_user(
            session,
            email=email,
            full_name=full_name,
            password=password,
        )
        if created:
            print(f"[OK] Created admin account: {admin.email} (id={admin.id})")
        else:
            print(f"[SKIP] Admin account already exists: {admin.email} (id={admin.id})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed an active admin account from terminal")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", default="System Administrator", help="Admin full name")
    parser.add_argument("--password", required=True, help="Admin password")
    args = parser.parse_args()
    asyncio.run(_run_cli(args.email, args.name, args.password))


if __name__ == "__main__":
    main()

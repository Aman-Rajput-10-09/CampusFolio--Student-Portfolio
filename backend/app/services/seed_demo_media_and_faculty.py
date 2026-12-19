import asyncio
import hashlib
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal, engine
from app.models.newsletter import Newsletter
from app.models.profile import Achievement, FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from sqlalchemy.orm.attributes import flag_modified

FACULTY_PASSWORD = "FacultyPass123!"
DEMO_DIR = Path(__file__).resolve().parents[2] / "uploads" / "demo"
DEMO_DIR.mkdir(parents=True, exist_ok=True)

AVATAR_PALETTES = [
    ("#0f1e36", "#60bce8", "#c9f0f3"),
    ("#1e293b", "#6366f1", "#e0e7ff"),
    ("#143326", "#10b981", "#d1fae5"),
    ("#3b1d2e", "#ec4899", "#fce7f3"),
    ("#2d1f3d", "#8b5cf6", "#ede9fe"),
    ("#332211", "#f59e0b", "#fef3c7"),
    ("#0f2c3a", "#06b6d4", "#cffafe"),
    ("#1f2937", "#38bdf8", "#e0f2fe"),
]

DEMO_FACULTY = [
    {
        "email": "amandeep.verma@univ.edu",
        "full_name": "Prof. Dr. Amandeep Verma",
        "employee_id": "FAC-IT-001",
        "designation": "Professor & Coordinator",
        "specialization": "Natural Language Processing & Software Engineering",
    },
    {
        "email": "krishan.kumar@univ.edu",
        "full_name": "Prof. Dr. Krishan Kumar",
        "employee_id": "FAC-IT-002",
        "designation": "Professor",
        "specialization": "Distributed Systems & Cloud Security",
    },
    {
        "email": "roopali.garg@univ.edu",
        "full_name": "Prof. Dr. Roopali Garg",
        "employee_id": "FAC-IT-003",
        "designation": "Professor",
        "specialization": "Wireless Networks & Cyber Security",
    },
    {
        "email": "veenu.mangat@univ.edu",
        "full_name": "Prof. Dr. Veenu Mangat",
        "employee_id": "FAC-IT-004",
        "designation": "Professor",
        "specialization": "Data Mining & Recommender Systems",
    },
    {
        "email": "mandeep.kaur@univ.edu",
        "full_name": "Prof. Dr. Mandeep Kaur",
        "employee_id": "FAC-IT-005",
        "designation": "Professor & Editorial Incharge",
        "specialization": "Computer Vision & Medical Imaging",
    },
    {
        "email": "raj.kumari@univ.edu",
        "full_name": "Dr. Raj Kumari",
        "employee_id": "FAC-IT-006",
        "designation": "Associate Professor & Editorial Incharge",
        "specialization": "Machine Learning & Deep Learning",
    },
    {
        "email": "neelam.goel@univ.edu",
        "full_name": "Dr. Neelam Goel",
        "employee_id": "FAC-IT-007",
        "designation": "Assistant Professor",
        "specialization": "Medical AI & Neuroimaging",
    },
    {
        "email": "vikas.bali@univ.edu",
        "full_name": "Dr. Vikas Bali",
        "employee_id": "FAC-IT-008",
        "designation": "Assistant Technical Officer",
        "specialization": "Ontology Engineering & Question Answering",
    },
]


def _initials(name: str) -> str:
    cleaned = name.replace("Prof.", "").replace("Dr.", "").replace("Mr.", "").strip()
    parts = [p for p in cleaned.split() if p]
    return "".join(p[0].upper() for p in parts[:2]) or "IT"


def _load_font(size: int):
    for path in (
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def generate_avatar_png(key: str, full_name: str, badge: str = "") -> str:
    slug = hashlib.md5(key.encode("utf-8")).hexdigest()[:12]
    filename = f"avatar_{slug}.png"
    out_path = DEMO_DIR / filename

    idx = int(slug[:2], 16) % len(AVATAR_PALETTES)
    bg, ring, fg = AVATAR_PALETTES[idx]

    size = 320
    img = Image.new("RGB", (size, size), bg)
    draw = ImageDraw.Draw(img)

    # Subtle decorative rings
    draw.ellipse((14, 14, size - 14, size - 14), outline=ring, width=10)
    draw.ellipse((34, 34, size - 34, size - 34), outline=fg, width=2)

    # Monogram
    text_str = _initials(full_name)
    font = _load_font(108)
    bbox = draw.textbbox((0, 0), text_str, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((size - tw) / 2, (size - th) / 2 - 18), text_str, fill=fg, font=font)

    if badge:
        small = _load_font(20)
        bb = draw.textbbox((0, 0), badge, font=small)
        bw = bb[2] - bb[0]
        draw.text(((size - bw) / 2, size - 78), badge, fill=ring, font=small)

    img.save(out_path, optimize=True)
    return f"/uploads/demo/{filename}"


def generate_certificate_png(key: str, title: str, issuer: str, recipient: str) -> str:
    slug = hashlib.md5(key.encode("utf-8")).hexdigest()[:12]
    filename = f"cert_{slug}.png"
    out_path = DEMO_DIR / filename

    w, h = 640, 380
    img = Image.new("RGB", (w, h), "#141c2b")
    draw = ImageDraw.Draw(img)

    # Outer & inner certificate frames
    draw.rectangle((14, 14, w - 14, h - 14), outline="#c9f0f3", width=4)
    draw.rectangle((26, 26, w - 26, h - 26), outline="#60bce8", width=2)
    draw.rectangle((26, 26, w - 26, 86), fill="#0f2c44")

    f_hdr = _load_font(22)
    f_title = _load_font(28)
    f_sub = _load_font(20)
    f_meta = _load_font(16)

    draw.text((48, 44), "CERTIFICATE OF ACHIEVEMENT", fill="#c9f0f3", font=f_hdr)

    # Wrap title cleanly
    words = title.split()
    lines, cur = [], ""
    for word in words:
        trial = f"{cur} {word}".strip()
        if len(trial) <= 32:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)

    y = 122
    for line in lines[:2]:
        draw.text((48, y), line, fill="#ffffff", font=f_title)
        y += 38

    draw.text((48, y + 18), f"Awarded to: {recipient}", fill="#c9f0f3", font=f_sub)
    if issuer:
        draw.text((48, y + 54), f"Issued by: {issuer}", fill="#94a3b8", font=f_meta)

    # Gold seal badge
    draw.ellipse((w - 130, h - 130, w - 48, h - 48), fill="#f59e0b", outline="#fde68a", width=4)
    draw.text((w - 108, h - 100), "2026", fill="#0f1e36", font=_load_font(18))

    img.save(out_path, optimize=True)
    return f"/uploads/demo/{filename}"


async def ensure_columns() -> None:
    stmts = [
        "ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)",
        "ALTER TABLE faculty_profiles ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)",
        "ALTER TABLE achievements ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)",
    ]
    async with engine.begin() as conn:
        for s in stmts:
            await conn.execute(text(s))


async def seed_all(db: AsyncSession) -> None:
    now = datetime.now(timezone.utc)
    hashed_pw = hash_password(FACULTY_PASSWORD)

    # 1. Seed IT Faculty with avatar images
    fac_created = 0
    for f in DEMO_FACULTY:
        existing = (
            await db.execute(select(User).where(User.email == f["email"]))
        ).scalar_one_or_none()
        avatar = generate_avatar_png(f["email"], f["full_name"], "FACULTY")
        if existing is not None:
            fp = (
                await db.execute(
                    select(FacultyProfile).where(FacultyProfile.user_id == existing.id)
                )
            ).scalar_one_or_none()
            if fp:
                fp.avatar_url = avatar
            continue

        u = User(
            email=f["email"],
            full_name=f["full_name"],
            password_hash=hashed_pw,
            role=UserRole.FACULTY,
            status=AccountStatus.ACTIVE,
            verified_at=now,
        )
        db.add(u)
        await db.flush()
        db.add(
            FacultyProfile(
                user_id=u.id,
                employee_id=f["employee_id"],
                department="Information Technology",
                designation=f["designation"],
                specialization=f["specialization"],
                avatar_url=avatar,
            )
        )
        fac_created += 1

    # 2. Attach generated avatar PNGs & certificate PNGs to all active students
    res = await db.execute(
        select(StudentProfile).options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.achievements),
        )
    )
    profiles = list(res.scalars().all())
    for p in profiles:
        p.avatar_url = generate_avatar_png(p.user.email, p.user.full_name, p.roll_number)
        for ach in p.achievements:
            ach.image_url = generate_certificate_png(
                f"{p.user.email}:{ach.title}",
                ach.title,
                ach.issuer or "UIET Panjab University",
                p.user.full_name,
            )

    # 3. Enrich the imported 36-slide newsletter with real avatar & certificate URLs
    nl_res = await db.execute(
        select(Newsletter).where(
            Newsletter.title == "I.T. Annual Newsletter",
            Newsletter.academic_year == "2024-25",
        )
    )
    nl = nl_res.scalar_one_or_none()
    if nl and nl.snapshot_data and nl.snapshot_data.get("pages"):
        snap = dict(nl.snapshot_data)
        pages = list(snap["pages"])
        for page in pages:
            pdata = page.get("data") or {}
            ptype = page.get("type")
            if ptype == "student_publication" and pdata.get("author"):
                pdata["avatar_url"] = generate_avatar_png(
                    f"pub:{pdata['author']}", pdata["author"], pdata.get("roll", "IT")
                )
            elif ptype == "doctoral_achievement" and pdata.get("name"):
                pdata["avatar_url"] = generate_avatar_png(
                    f"phd:{pdata['name']}", pdata["name"], "Ph.D."
                )
            elif ptype == "editorial_message" and pdata.get("author"):
                pdata["image_url"] = generate_avatar_png(
                    f"msg:{pdata['author']}", pdata["author"], "UIET IT"
                )
            elif ptype == "achievement_page":
                for st in pdata.get("students") or []:
                    st["avatar_url"] = generate_avatar_png(
                        st.get("email", st["full_name"]), st["full_name"], st.get("roll_number", "")
                    )
                    for ac in st.get("achievements") or []:
                        ac["image_url"] = generate_certificate_png(
                            f"{st['full_name']}:{ac['title']}",
                            ac["title"],
                            ac.get("issuer") or "UIET Panjab University",
                            st["full_name"],
                        )
            page["data"] = pdata
        snap["pages"] = pages
        nl.snapshot_data = snap
        flag_modified(nl, "snapshot_data")

    await db.commit()
    print(
        f"[OK] Faculty created={fac_created}, total student avatars/certs updated={len(profiles)}"
    )


async def main() -> None:
    await ensure_columns()
    async with AsyncSessionLocal() as session:
        await seed_all(session)


if __name__ == "__main__":
    asyncio.run(main())

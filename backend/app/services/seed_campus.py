"""Populate local Campus Feed and Notice Board examples without sharing existing records."""
import asyncio
import secrets
from datetime import datetime, timedelta, timezone
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy.engine import make_url

from app.api.routes.campus import feed, notices
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal, engine
from app.models.notice import Notice
from app.models.profile import Achievement, FacultyProfile, Project, StudentProfile
from app.models.user import AccountStatus, User, UserRole


def key(value):
    return str(uuid5(NAMESPACE_URL, "campusfolio.local/verification/" + value))


PEOPLE = [
    ("maya", "Maya Rao", "Information Technology"),
    ("dev", "Dev Kapoor", "Electronics"),
    ("tara", "Tara Bedi", "Computer Science"),
    ("zain", "Zain Ali", "Mechanical Engineering"),
]
STAFF = [("sen", "Dr Riya Sen", "Associate Professor"),
         ("roy", "Dr Ravi Roy", "Assistant Professor"),
         ("office", "Campus Office", "Administrator")]
PROJECTS = [
    ("maya", "QuietSeat", "A library floor map shows which desks are free. We tested the prototype with simulated occupancy data.", ["React", "FastAPI"]),
    ("dev", "Solar lab dashboard", "Compare hourly output from two roof panels and spot sudden drops in generation.", ["ESP32", "MQTT", "Grafana"]),
    ("tara", "Lecture captions", "A browser tool turns recorded lectures into searchable notes with timestamps.", ["Python", "Web Audio"]),
    ("zain", "Workshop booking calendar", "Teams can reserve machines and see upcoming maintenance windows.", ["TypeScript", "PostgreSQL"]),
    ("maya", "Unshared prototype", "This portfolio-only example must stay off Campus Feed.", []),
]
AWARDS = [
    ("dev", "internship", "Embedded systems internship", "Demo Sensor Lab", "Built a test bench for low-power environmental sensors."),
    ("tara", "research", "Poster on accessible search", "Demo Research Forum", "Presented a comparison of keyboard navigation patterns across search interfaces."),
    ("zain", "sports", "Relay team silver medal", "Demo Athletics Meet", "Our four-person team finished second in the 4 × 100 m relay."),
    ("maya", "internship", "Product design internship", "Demo Design Studio", "Tested an accessible sign-up flow and built a reusable component library."),
    ("dev", "club", "Robotics open house", "Demo Robotics Society", "First-year students assembled and programmed line-following robots."),
    ("tara", "hackathon", "Best accessibility prototype", "Demo Build Weekend", "Our team designed a voice-guided map for new students."),
    ("zain", "startup", "Repair café pilot", "Demo Incubator", "We paired student volunteers with residents to repair small appliances."),
    ("maya", "open_source", "First open-source contribution", "Demo Code Club", "Added screen reader examples to a community documentation project."),
]
# Author, title, message, original duration in days, age in minutes.
NOTICES = [
    ("sen", "Project showcase registration", "Bring a two-minute demo and a short team introduction. This is a sample notice. No registration is required.", 1, 10),
    ("office", "Library reading room hours", "Sample schedule for exam week. The reading room opens at 8 am and closes at 9 pm.", 7, 90),
    ("roy", "Internship review clinic", "Sample event in Lab 2. Bring a résumé and one project you would like to discuss.", 12, 180),
    ("sen", "Club orientation reminder", "Sample orientation for new members. Meet the student coordinators in the seminar hall.", 3, 600),
    ("office", "Expired test announcement", "This notice should never appear on the active board.", 1, 1500),
]


async def seed(db, now):
    async def ensure(model, name, **values):
        record = await db.get(model, key(name))
        if record is None:
            record = model(id=key(name), **values)
            db.add(record)
            await db.flush()
        return record

    users = {}
    for slug, name, detail in PEOPLE + STAFF:
        role = UserRole.STUDENT if (slug, name, detail) in PEOPLE else (
            UserRole.ADMIN if slug == "office" else UserRole.FACULTY)
        # No usable demo passwords. The attribution-only office account cannot sign in.
        email = f"campus-demo-{slug}@example.org"
        user = await db.get(User, key(slug))
        if user is None:
            user = await ensure(User, slug, email=email, full_name=f"{name} (Demo)", role=role,
                                password_hash=hash_password(secrets.token_urlsafe(32)),
                                status=AccountStatus.SUSPENDED if role == UserRole.ADMIN else AccountStatus.ACTIVE)
        if user.email != email or user.role != role:
            raise RuntimeError("Unexpected account at a reserved demo ID.")
        users[slug] = user
        if role == UserRole.STUDENT:
            profile = await ensure(StudentProfile, "profile/"+slug, user_id=user.id,
                         department=detail+" (Demo)", roll_number="DEMO-"+slug, year_of_study=2)
            if not profile.avatar_url:
                profile.avatar_url = f"/assets/portraits/{slug}.svg"
        elif role == UserRole.FACULTY:
            await ensure(FacultyProfile, "profile/"+slug, user_id=user.id, department="Demo",
                         employee_id="DEMO-"+slug, designation=detail)

    for i, (slug, title, body, tools) in enumerate(PROJECTS):
        posted = now - timedelta(minutes=5 + 120*i)
        await ensure(Project, "project/"+slug+title, student_profile_id=key("profile/"+slug),
                     title="[Demo] "+title, description=body + (" Links are placeholders." if i < 3 else ""), tech_stack=tools, created_at=posted,
                     shared_at=posted if tools else None,
                     live_url="https://example.org/" if i in (0, 2) else None,
                     repo_url="https://example.org/#source" if i in (0, 1) else None)
    for i, (slug, category, title, issuer, body) in enumerate(AWARDS):
        posted = now - timedelta(minutes=30 + 60*i)
        await ensure(Achievement, "award/"+slug+category, student_profile_id=key("profile/"+slug),
                     title="[Demo] "+title, category=category, description=body, issuer=issuer,
                     achieved_on=posted.strftime("%Y-%m"), created_at=posted, shared_at=posted)
    for slug, title, body, days, minutes in NOTICES:
        posted = now - timedelta(minutes=minutes)
        notice = await ensure(Notice, "notice/"+title, author_id=users[slug].id,
                              author_name=users[slug].full_name, designation=dict((s,d) for s,_,d in STAFF)[slug],
                              title="[Demo] "+title, body=body, posted_at=posted,
                              expires_at=posted+timedelta(days=days))
        if notice.expires_at.replace(tzinfo=timezone.utc) <= now and minutes < days*1440:
            notice.posted_at = posted
            notice.expires_at = posted + timedelta(days=days)
    await db.flush()
    return users


async def verify(db, users):
    expected = {key("project/"+s+t) for s,t,_,tools in PROJECTS if tools}
    expected.update(key("award/"+s+c) for s,c,*_ in AWARDS)
    ids = expected | {key("project/mayaUnshared prototype")}
    board_ids = {key("notice/"+title) for _,title,*_ in NOTICES}
    active = {key("notice/"+t) for _,t,_,d,m in NOTICES if m < d*1440}
    for slug in ("maya", "sen"):
        shown = set()
        page = 1
        while True:
            result = await feed(topic="all", page=page, size=50, user=users[slug], db=db)
            shown.update(post["id"] for post in result["posts"] if post["id"] in ids)
            if not result["has_more"]:
                break
            page += 1
        board = await notices(user=users[slug], db=db)
        if shown != expected or {n["id"] for n in board if n["id"] in board_ids} != active:
            raise RuntimeError("Unexpected demo visibility. Rolling back.")
    print(f"Verified {len(expected)} shared posts and {len(active)} active notices for student and faculty.")


async def main():
    settings = get_settings()
    if settings.environment.lower() not in {"development", "local", "test"} or make_url(settings.database_url).host not in (None, "127.0.0.1", "localhost", "::1"):
        raise RuntimeError("Campus examples are for local development only.")
    try:
        async with AsyncSessionLocal.begin() as db:
            users = await seed(db, datetime.now(timezone.utc))
            await verify(db, users)
        print("Campus examples saved.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

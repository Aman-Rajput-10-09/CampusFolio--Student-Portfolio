import re

from sqlalchemy import func, select

from app.models.newsletter import NewsletterSubmission
from app.models.user import AccountStatus, User


def year_key(value):
    value = value.strip().replace("–", "-").replace("—", "-")
    match = re.fullmatch(r"(\d{4})\s*[-/]\s*(?:\d{2})?(\d{2})", value)
    return "-".join(match.groups()) if match else value


async def approved_stories(db, department, academic_year):
    if not academic_year:
        return []
    query = (
        select(NewsletterSubmission).join(User, User.id == NewsletterSubmission.author_id)
        .where(NewsletterSubmission.status == "approved", User.status == AccountStatus.ACTIVE,
               NewsletterSubmission.academic_year == year_key(academic_year))
        .order_by(NewsletterSubmission.section, NewsletterSubmission.title, NewsletterSubmission.id)
    )
    if department.strip().lower() != "all":
        query = query.where(func.lower(func.trim(NewsletterSubmission.department)) == department.strip().lower())
    return list((await db.scalars(query)).all())

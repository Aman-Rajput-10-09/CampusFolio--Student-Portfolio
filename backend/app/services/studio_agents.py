import copy
import re
import uuid
from collections import defaultdict
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User
from app.schemas.studio import (
    DataBinding,
    ElementStyle,
    PageBackground,
    Position,
    Size,
    StudioDocument,
    StudioElement,
    StudioOperation,
    StudioPage,
    StudioTheme,
    StudioValidationIssue,
    StudioValidationOut,
)
from app.services.newsletter_agents import compute_overall_score
from app.services.rag_service import retrieve_top_students_rag
from app.services.studio_templates import (
    THEMES,
    build_about_page,
    build_back_cover_page,
    build_cover_page,
    build_hod_message_page,
    build_toc_page,
    get_theme,
    _footer_el,
)


def _uid() -> str:
    return str(uuid.uuid4())


def recompute_studio_toc(doc: StudioDocument) -> StudioDocument:
    """Recompute sequential page numbers and sync all TOC elements."""
    inner_num = 1
    entries: list[dict[str, str]] = []
    for page in doc.pages:
        if page.template_key in ("cover", "toc") or not page.show_in_toc:
            if page.template_key == "back_cover":
                page.page_number = inner_num
                inner_num += 1
            else:
                page.page_number = 0
        else:
            page.page_number = inner_num
            entries.append({"title": page.title, "page": str(inner_num).zfill(2)})
            inner_num += 1

        # Sync page_number elements
        for el in page.elements:
            if el.type == "page_number":
                el.content = str(page.page_number).zfill(2) if page.page_number > 0 else ""

    for page in doc.pages:
        for el in page.elements:
            if el.type == "toc":
                el.meta = {**(el.meta or {}), "entries": entries}

    return doc


def apply_studio_operations(
    doc: StudioDocument,
    operations: list[StudioOperation],
) -> StudioDocument:
    """Apply validated atomic operations to a deep copy of a StudioDocument."""
    updated = doc.model_copy(deep=True)
    page_by_id = {p.id: p for p in updated.pages}

    for op in operations:
        kind = op.op
        if kind == "add_page":
            new_page = op.page.model_copy(deep=True)
            if not new_page.id or new_page.id in page_by_id:
                new_page.id = _uid()
            if op.insert_at is not None and 0 <= op.insert_at <= len(updated.pages):
                updated.pages.insert(op.insert_at, new_page)
            else:
                if updated.pages and updated.pages[-1].template_key == "back_cover":
                    updated.pages.insert(len(updated.pages) - 1, new_page)
                else:
                    updated.pages.append(new_page)
            page_by_id[new_page.id] = new_page

        elif kind == "delete_page":
            updated.pages = [p for p in updated.pages if p.id != op.page_id]
            page_by_id.pop(op.page_id, None)

        elif kind == "duplicate_page":
            src = page_by_id.get(op.page_id)
            if src is not None:
                dup = src.model_copy(deep=True)
                dup.id = _uid()
                dup.title = f"{src.title} (Copy)"
                for el in dup.elements:
                    el.id = _uid()
                idx = updated.pages.index(src)
                updated.pages.insert(idx + 1, dup)
                page_by_id[dup.id] = dup

        elif kind == "reorder_pages":
            reordered = [page_by_id[pid] for pid in op.page_ids if pid in page_by_id]
            seen = {p.id for p in reordered}
            reordered.extend([p for p in updated.pages if p.id not in seen])
            updated.pages = reordered

        elif kind == "update_page":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                if op.title is not None:
                    pg.title = op.title
                if op.background is not None:
                    pg.background = op.background
                if op.show_in_toc is not None:
                    pg.show_in_toc = op.show_in_toc
                if op.orientation is not None:
                    pg.orientation = op.orientation
                    if op.orientation == "landscape":
                        pg.width_mm, pg.height_mm = 297.0, 210.0
                    else:
                        pg.width_mm, pg.height_mm = 210.0, 297.0

        elif kind == "add_element":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                el = op.element.model_copy(deep=True)
                if not el.id:
                    el.id = _uid()
                pg.elements.append(el)

        elif kind == "update_element":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                el = next((e for e in pg.elements if e.id == op.element_id), None)
                if el is not None:
                    if op.content is not None:
                        el.content = op.content
                    if op.style is not None:
                        merged = {**el.style.model_dump(), **op.style}
                        el.style = ElementStyle.model_validate(merged)
                    if op.meta is not None:
                        el.meta = {**(el.meta or {}), **op.meta}
                    if op.position is not None:
                        el.position = op.position
                    if op.size is not None:
                        el.size = op.size
                    if op.rotation is not None:
                        el.rotation = op.rotation
                    if op.z_index is not None:
                        el.z_index = op.z_index
                    if op.locked is not None:
                        el.locked = op.locked

        elif kind == "delete_element":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                pg.elements = [e for e in pg.elements if e.id != op.element_id]

        elif kind == "move_element":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                el = next((e for e in pg.elements if e.id == op.element_id), None)
                if el is not None:
                    el.position = op.position

        elif kind == "resize_element":
            pg = page_by_id.get(op.page_id)
            if pg is not None:
                el = next((e for e in pg.elements if e.id == op.element_id), None)
                if el is not None:
                    el.size = op.size

        elif kind == "apply_theme":
            old_bg = updated.theme.background_color.lower()
            old_primary = updated.theme.primary_color.lower()
            updated.theme = op.theme.model_copy(deep=True)
            if op.recolor_pages:
                for pg in updated.pages:
                    if pg.background.type == "solid":
                        pg.background.color = op.theme.background_color
                    for el in pg.elements:
                        if el.type == "heading":
                            el.style.font_family = op.theme.heading_font
                            if el.style.color.lower() == old_primary:
                                el.style.color = op.theme.primary_color
                            elif el.style.background_color.lower() == old_primary:
                                el.style.background_color = op.theme.primary_color
                        elif el.type in ("text", "footer"):
                            el.style.font_family = op.theme.body_font
                            if el.style.color.lower() == old_primary:
                                el.style.color = op.theme.primary_color
                        elif el.type == "page_number":
                            el.style.color = op.theme.primary_color
                        elif el.type == "shape" and el.style.background_color.lower() == old_bg:
                            el.style.background_color = op.theme.surface_color

        elif kind == "update_table_of_contents":
            recompute_studio_toc(updated)

    return recompute_studio_toc(updated)


class DesignValidationAgent:
    """Deterministic layout validator detecting clipping, overlaps, tiny text & missing images."""

    @staticmethod
    def validate(doc: StudioDocument) -> StudioValidationOut:
        issues: list[StudioValidationIssue] = []

        for page in doc.pages:
            content_els: list[StudioElement] = []
            for el in page.elements:
                # 1. Out of printable bounds (ignore decorative shapes z_index <= 0)
                if el.z_index > 0:
                    right = el.position.x + el.size.width
                    bottom = el.position.y + el.size.height
                    if el.position.x < 0 or el.position.y < 0 or right > 1.01 or bottom > 1.01:
                        issues.append(
                            StudioValidationIssue(
                                page_id=page.id,
                                page_title=page.title,
                                element_id=el.id,
                                severity="error",
                                code="out_of_bounds",
                                message=f"Element '{el.type}' extends outside page boundaries.",
                                suggestion="Move or resize this element inside the printable area.",
                            )
                        )

                # 2. Missing image source
                if el.type == "image" and not (el.content or "").strip():
                    issues.append(
                        StudioValidationIssue(
                            page_id=page.id,
                            page_title=page.title,
                            element_id=el.id,
                            severity="error",
                            code="missing_image",
                            message="Image element has no image URL.",
                            suggestion="Select an asset from the Media Library or upload a photo.",
                        )
                    )

                # 3. Tiny unreadable text
                if el.type in ("text", "heading") and el.style.font_size < 7.5:
                    issues.append(
                        StudioValidationIssue(
                            page_id=page.id,
                            page_title=page.title,
                            element_id=el.id,
                            severity="warning",
                            code="tiny_text",
                            message=f"Font size ({el.style.font_size}pt) may be unreadable in print.",
                            suggestion="Increase font size to at least 9pt for body text.",
                        )
                    )

                if el.type not in ("shape", "divider", "header", "footer", "page_number"):
                    content_els.append(el)

            # 4. Pairwise significant overlap check
            for i in range(len(content_els)):
                a = content_els[i]
                for j in range(i + 1, len(content_els)):
                    b = content_els[j]
                    x_ov = max(
                        0.0,
                        min(a.position.x + a.size.width, b.position.x + b.size.width)
                        - max(a.position.x, b.position.x),
                    )
                    y_ov = max(
                        0.0,
                        min(a.position.y + a.size.height, b.position.y + b.size.height)
                        - max(a.position.y, b.position.y),
                    )
                    ov_area = x_ov * y_ov
                    min_area = min(a.size.width * a.size.height, b.size.width * b.size.height)
                    if min_area > 0 and (ov_area / min_area) > 0.35:
                        issues.append(
                            StudioValidationIssue(
                                page_id=page.id,
                                page_title=page.title,
                                element_id=b.id,
                                severity="warning",
                                code="element_overlap",
                                message=f"'{a.type}' and '{b.type}' overlap significantly.",
                                suggestion="Adjust position or size so text and visuals stay clear.",
                            )
                        )

        return StudioValidationOut(
            is_valid=not any(i.severity == "error" for i in issues),
            issue_count=len(issues),
            issues=issues,
        )


async def _fetch_ranked_students(
    db: AsyncSession,
    department: str | None = None,
    top_n: int = 6,
) -> list[dict[str, Any]]:
    stmt = (
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .where(User.status == AccountStatus.ACTIVE)
    )
    if department and department.strip() and department.lower() != "all":
        stmt = stmt.where(StudentProfile.department.ilike(f"%{department.strip()}%"))

    profiles = list((await db.execute(stmt)).scalars().all())
    serialized: list[dict[str, Any]] = []
    for p in profiles:
        item = {
            "student_id": p.user_id,
            "full_name": p.user.full_name,
            "email": p.user.email,
            "roll_number": p.roll_number,
            "department": p.department,
            "year_of_study": p.year_of_study,
            "cgpa": p.cgpa,
            "headline": p.headline,
            "bio": p.bio,
            "resume_summary": p.resume_summary,
            "skills": list(p.skills or []),
            "avatar_url": p.avatar_url,
            "projects": [
                {
                    "id": pr.id,
                    "title": pr.title,
                    "description": pr.description,
                    "tech_stack": list(pr.tech_stack or []),
                }
                for pr in p.projects
            ],
            "achievements": [
                {
                    "id": ac.id,
                    "title": ac.title,
                    "category": ac.category,
                    "issuer": ac.issuer,
                    "description": ac.description,
                    "achieved_on": ac.achieved_on,
                    "image_url": ac.image_url,
                }
                for ac in p.achievements
            ],
        }
        item["overall_score"] = compute_overall_score(item)
        serialized.append(item)

    serialized.sort(key=lambda s: (-s["overall_score"], -(s["cgpa"] or 0.0), s["full_name"]))
    return serialized[:top_n] if top_n > 0 else serialized


async def _fetch_faculty(
    db: AsyncSession,
    department: str | None = None,
) -> list[dict[str, Any]]:
    stmt = (
        select(FacultyProfile)
        .join(User, User.id == FacultyProfile.user_id)
        .options(selectinload(FacultyProfile.user))
        .where(User.status == AccountStatus.ACTIVE)
    )
    if department and department.strip() and department.lower() != "all":
        stmt = stmt.where(FacultyProfile.department.ilike(f"%{department.strip()}%"))
    rows = list((await db.execute(stmt)).scalars().all())
    return [
        {
            "faculty_id": fp.user_id,
            "full_name": fp.user.full_name,
            "designation": fp.designation,
            "department": fp.department,
            "specialization": fp.specialization,
            "avatar_url": fp.avatar_url,
        }
        for fp in rows
    ]


def _build_faculty_page(theme: StudioTheme, dept: str, faculty: list[dict]) -> StudioPage:
    elements: list[StudioElement] = [
        StudioElement(
            id=_uid(),
            type="heading",
            position=Position(x=0.07, y=0.055),
            size=Size(width=0.86, height=0.065),
            content="Faculty Directory",
            style=ElementStyle(
                font_family=theme.heading_font,
                font_size=28,
                font_weight=800,
                color=theme.text_color,
            ),
            z_index=2,
        ),
        StudioElement(
            id=_uid(),
            type="divider",
            position=Position(x=0.07, y=0.125),
            size=Size(width=0.22, height=0.005),
            style=ElementStyle(background_color=theme.primary_color),
            z_index=2,
        ),
    ]
    cols = 2
    card_w, card_h = 0.415, 0.165
    gap_x, gap_y = 0.03, 0.025
    start_x, start_y = 0.07, 0.155
    for idx, fac in enumerate(faculty[:8]):
        r, c = divmod(idx, cols)
        elements.append(
            StudioElement(
                id=_uid(),
                type="faculty_profile_card",
                position=Position(
                    x=round(start_x + c * (card_w + gap_x), 4),
                    y=round(start_y + r * (card_h + gap_y), 4),
                ),
                size=Size(width=card_w, height=card_h),
                content=fac["full_name"],
                meta=fac,
                data_binding=DataBinding(
                    source="faculty",
                    entity_id=fac["faculty_id"],
                    fields=["full_name", "designation", "avatar_url", "specialization"],
                ),
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10,
                    color=theme.text_color,
                    background_color=theme.surface_color,
                    border_width=1,
                    border_color=theme.primary_color,
                    border_radius=12,
                    padding=12,
                ),
                z_index=2,
            )
        )
    elements.extend(_footer_el(theme, dept))
    return StudioPage(
        id=_uid(),
        title="Faculty Directory",
        template_key="faculty_directory",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=elements,
    )


def _build_student_pages(
    theme: StudioTheme,
    dept: str,
    students: list[dict],
    per_page: int = 2,
) -> list[StudioPage]:
    pages: list[StudioPage] = []
    if not students:
        return pages
    chunks = [students[i : i + per_page] for i in range(0, len(students), per_page)]
    for c_idx, chunk in enumerate(chunks):
        title = (
            f"Top Student Achievers (Part {c_idx + 1})"
            if len(chunks) > 1
            else "Top Student Achievers"
        )
        elements: list[StudioElement] = [
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.05),
                size=Size(width=0.86, height=0.065),
                content=title,
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=24,
                    font_weight=800,
                    text_align="center",
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.12, y=0.115),
                size=Size(width=0.76, height=0.03),
                content="RANKED BY OVERALL PROJECTS, ACHIEVEMENTS, PUBLICATIONS, INTERNSHIPS & ACADEMICS",
                style=ElementStyle(
                    font_size=7.5,
                    font_weight=700,
                    text_align="center",
                    color=theme.primary_color,
                    letter_spacing=1.2,
                ),
                z_index=2,
            ),
        ]
        slot_h = 0.35 if per_page == 2 else 0.72 / max(len(chunk), 1)
        start_y = 0.165
        for s_idx, st in enumerate(chunk):
            elements.append(
                StudioElement(
                    id=_uid(),
                    type="student_profile_card",
                    position=Position(x=0.07, y=round(start_y + s_idx * (slot_h + 0.03), 4)),
                    size=Size(width=0.86, height=round(slot_h, 4)),
                    content=st["full_name"],
                    meta={**st, "rank": c_idx * per_page + s_idx + 1},
                    data_binding=DataBinding(
                        source="students",
                        entity_id=st["student_id"],
                        fields=["full_name", "avatar_url", "department", "projects", "achievements"],
                    ),
                    style=ElementStyle(
                        font_family=theme.body_font,
                        font_size=10,
                        color=theme.text_color,
                        background_color=theme.surface_color,
                        border_width=1,
                        border_color="rgba(255,255,255,0.16)",
                        border_radius=14,
                        padding=16,
                    ),
                    z_index=2,
                )
            )
        elements.extend(_footer_el(theme, dept))
        pages.append(
            StudioPage(
                id=_uid(),
                title=title,
                template_key="academic_achievements",
                background=PageBackground(type="solid", color=theme.background_color),
                elements=elements,
            )
        )
    return pages


def _build_analytics_page(
    theme: StudioTheme,
    dept: str,
    students: list[dict],
) -> StudioPage:
    skill_counts: dict[str, int] = defaultdict(int)
    cgpa_buckets = {"9.0+": 0, "8.0–8.99": 0, "<8.0": 0}
    for s in students:
        for sk in s.get("skills") or []:
            skill_counts[sk] += 1
        c = s.get("cgpa")
        if c is not None:
            if c >= 9.0:
                cgpa_buckets["9.0+"] += 1
            elif c >= 8.0:
                cgpa_buckets["8.0–8.99"] += 1
            else:
                cgpa_buckets["<8.0"] += 1

    top_skills = [
        {"label": k, "count": v}
        for k, v in sorted(skill_counts.items(), key=lambda x: (-x[1], x[0]))[:7]
    ]
    total_projects = sum(len(s.get("projects") or []) for s in students)
    total_awards = sum(len(s.get("achievements") or []) for s in students)

    return StudioPage(
        id=_uid(),
        title="Placement & Cohort Analytics",
        template_key="placement_stats",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.05),
                size=Size(width=0.86, height=0.065),
                content="Placement & Cohort Analytics",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=26,
                    font_weight=800,
                    text_align="center",
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.07, y=0.135),
                size=Size(width=0.265, height=0.12),
                content="Top Students",
                meta={"value": str(len(students)), "caption": "Featured Merit Rank"},
                style=ElementStyle(
                    background_color=theme.surface_color,
                    color=theme.primary_color,
                    border_radius=12,
                    padding=12,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.367, y=0.135),
                size=Size(width=0.265, height=0.12),
                content="Projects",
                meta={"value": str(total_projects), "caption": "Verified Builds"},
                style=ElementStyle(
                    background_color=theme.surface_color,
                    color=theme.secondary_color,
                    border_radius=12,
                    padding=12,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.665, y=0.135),
                size=Size(width=0.265, height=0.12),
                content="Achievements",
                meta={"value": str(total_awards), "caption": "Awards & Papers"},
                style=ElementStyle(
                    background_color=theme.surface_color,
                    color=theme.primary_color,
                    border_radius=12,
                    padding=12,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="bar_chart",
                position=Position(x=0.07, y=0.285),
                size=Size(width=0.86, height=0.305),
                content="Top Skills Among Featured Students",
                meta={
                    "x_key": "label",
                    "series": [{"key": "count", "name": "Students", "color": theme.secondary_color}],
                    "rows": top_skills or [{"label": "Python", "count": 1}],
                },
                style=ElementStyle(
                    background_color=theme.surface_color,
                    border_radius=12,
                    padding=14,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="donut_chart",
                position=Position(x=0.07, y=0.615),
                size=Size(width=0.415, height=0.28),
                content="CGPA Distribution",
                meta={"rows": [{"name": k, "value": v} for k, v in cgpa_buckets.items() if v > 0]},
                style=ElementStyle(
                    background_color=theme.surface_color,
                    border_radius=12,
                    padding=12,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="pie_chart",
                position=Position(x=0.515, y=0.615),
                size=Size(width=0.415, height=0.28),
                content="Placement Snapshot (Sample)",
                meta={
                    "rows": [
                        {"name": "Placed (67%)", "value": 67},
                        {"name": "Higher Studies / Other", "value": 33},
                    ]
                },
                style=ElementStyle(
                    background_color=theme.surface_color,
                    border_radius=12,
                    padding=12,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            *_footer_el(theme, dept),
        ],
    )


def _detect_theme_from_prompt(prompt: str) -> StudioTheme | None:
    p = prompt.lower()
    if "navy" in p and "gold" in p:
        return get_theme("editorial_navy")
    if "forest" in p or ("green" in p and "gold" in p):
        return get_theme("classic_forest")
    if "ivory" in p or "light" in p or "magazine" in p:
        return get_theme("clean_ivory")
    if "slate" in p or "indigo" in p:
        return get_theme("modern_slate")
    if "dark" in p or "uiet" in p or "cyan" in p:
        return get_theme("uiet_dark")
    return None


def _detect_color_hex(prompt: str) -> str | None:
    p = prompt.lower()
    color_map = {
        "gold": "#D4AF37",
        "cyan": "#C9F0F3",
        "blue": "#60BCE8",
        "navy": "#14213D",
        "emerald": "#10B981",
        "green": "#22C55E",
        "red": "#EF4444",
        "crimson": "#DC2626",
        "amber": "#F59E0B",
        "white": "#FFFFFF",
        "black": "#111827",
        "indigo": "#6366F1",
        "purple": "#A855F7",
    }
    for name, hex_code in color_map.items():
        if name in p:
            return hex_code
    m = re.search(r"#[0-9a-fA-F]{6}", prompt)
    return m.group(0).upper() if m else None


async def generate_studio_document_from_prompt(
    db: AsyncSession,
    *,
    title: str,
    subtitle: str,
    academic_year: str,
    department: str,
    theme_key: str,
    prompt: str | None = None,
    top_n: int = 6,
) -> StudioDocument:
    """Planner + Data Retrieval + Chart + Layout + Pagination pipeline."""
    theme = (_detect_theme_from_prompt(prompt or "") if prompt else None) or get_theme(theme_key)
    students = await _fetch_ranked_students(db, department=department, top_n=top_n)
    faculty = await _fetch_faculty(db, department=department)

    hod_name = faculty[0]["full_name"] if faculty else "Prof. Dr. Amandeep Verma"
    hod_avatar = faculty[0].get("avatar_url") or "" if faculty else ""

    pages: list[StudioPage] = [
        build_cover_page(title, academic_year, department, subtitle, theme),
        build_toc_page(theme),
        build_about_page(theme, department),
        build_hod_message_page(theme, department, author=hod_name, avatar_url=hod_avatar),
    ]
    if faculty:
        pages.append(_build_faculty_page(theme, department, faculty))
    pages.extend(_build_student_pages(theme, department, students, per_page=2))
    pages.append(_build_analytics_page(theme, department, students))
    pages.append(build_back_cover_page(theme, title=title, academic_year=academic_year))

    doc = StudioDocument(
        schema_version=2,
        title=title,
        subtitle=subtitle,
        academic_year=academic_year,
        department=department,
        theme=theme,
        pages=pages,
    )
    return recompute_studio_toc(doc)


async def plan_ai_operations(
    db: AsyncSession,
    doc: StudioDocument,
    *,
    prompt: str,
    selected_page_id: str | None = None,
    selected_element_ids: list[str] | None = None,
) -> tuple[str, list[dict[str, Any]]]:
    """Editor Agent converting natural-language instructions into validated atomic operations."""
    p = prompt.lower().strip()
    ops: list[dict[str, Any]] = []
    messages: list[str] = []

    target_page = next((pg for pg in doc.pages if pg.id == selected_page_id), None)
    if target_page is None and doc.pages:
        target_page = doc.pages[0]

    # 1. Theme change request
    detected_theme = _detect_theme_from_prompt(p)
    if detected_theme and any(w in p for w in ("theme", "look", "palette", "cover page", "dark editorial", "consistent")):
        ops.append({"op": "apply_theme", "theme": detected_theme.model_dump(), "recolor_pages": True})
        messages.append(f"Applied the **{detected_theme.name}** theme across the newsletter.")

    # 2. Scoped color change on heading or selected element
    detected_color = _detect_color_hex(p)
    if detected_color and ("heading" in p or "color" in p) and target_page is not None and "theme" not in p:
        changed = 0
        for el in target_page.elements:
            if (selected_element_ids and el.id in selected_element_ids) or (
                not selected_element_ids and el.type == "heading"
            ):
                ops.append(
                    {
                        "op": "update_element",
                        "page_id": target_page.id,
                        "element_id": el.id,
                        "style": {"color": detected_color},
                    }
                )
                changed += 1
        if changed:
            messages.append(
                f"Updated {changed} heading/element(s) on **{target_page.title}** to `{detected_color}`."
            )

    # 3. Resize text / font size edits
    if ("bigger" in p or "larger" in p or "increase" in p) and target_page is not None:
        for el in target_page.elements:
            if (selected_element_ids and el.id in selected_element_ids) or el.type == "heading":
                ops.append(
                    {
                        "op": "update_element",
                        "page_id": target_page.id,
                        "element_id": el.id,
                        "style": {"font_size": min(72, el.style.font_size + 6)},
                    }
                )
        messages.append(f"Increased font size on **{target_page.title}**.")

    # 4. Add Top N students page (RAG or holistic ranked)
    if any(k in p for k in ("top ", "student", "hackathon", "internship", "achievement")) and "add" in p:
        m_num = re.search(r"top\s+(\d+)", p)
        n = int(m_num.group(1)) if m_num else 4
        if "hackathon" in p or "internship" in p or "research" in p:
            rag_res = await retrieve_top_students_rag(db, query=prompt, top_k=min(n, 8), department=doc.department)
            ids = {r["student_id"] for r in rag_res["results"]}
            all_st = await _fetch_ranked_students(db, department=doc.department, top_n=50)
            chosen = [s for s in all_st if s["student_id"] in ids][:n] or all_st[:n]
        else:
            chosen = await _fetch_ranked_students(db, department=doc.department, top_n=min(n, 10))
        new_pages = _build_student_pages(doc.theme, doc.department, chosen, per_page=2)
        for npg in new_pages:
            ops.append({"op": "add_page", "page": npg.model_dump()})
        messages.append(f"Added {len(new_pages)} page(s) featuring {len(chosen)} matching student(s).")

    # 5. Add Faculty Directory
    if "faculty" in p and ("add" in p or "directory" in p or "create" in p):
        fac = await _fetch_faculty(db, department=doc.department)
        f_page = _build_faculty_page(doc.theme, doc.department, fac)
        ops.append({"op": "add_page", "page": f_page.model_dump()})
        messages.append(f"Added a **Faculty Directory** page with {len(fac)} active faculty member(s).")

    # 6. Add Placement / Analytics Charts page
    if any(k in p for k in ("chart", "placement", "stat", "bar", "pie")) and (
        "add" in p or "create" in p or "generate" in p
    ):
        st = await _fetch_ranked_students(db, department=doc.department, top_n=20)
        c_page = _build_analytics_page(doc.theme, doc.department, st)
        ops.append({"op": "add_page", "page": c_page.model_dump()})
        messages.append("Added a **Placement & Cohort Analytics** page with Bar, Donut & Pie charts.")

    # 7. Add HOD Message
    if "hod" in p and ("add" in p or "message" in p):
        fac = await _fetch_faculty(db, department=doc.department)
        hod_name = fac[0]["full_name"] if fac else "Prof. Dr. Amandeep Verma"
        hod_avatar = fac[0].get("avatar_url") or "" if fac else ""
        h_page = build_hod_message_page(doc.theme, doc.department, author=hod_name, avatar_url=hod_avatar)
        ops.append({"op": "add_page", "page": h_page.model_dump()})
        messages.append(f"Added a **Words from the HOD** page featuring {hod_name}.")

    # 8. Add Divider or Heading element on current page
    if "divider" in p and target_page is not None:
        ops.append(
            {
                "op": "add_element",
                "page_id": target_page.id,
                "element": StudioElement(
                    type="divider",
                    position=Position(x=0.07, y=0.5),
                    size=Size(width=0.86, height=0.005),
                    style=ElementStyle(background_color=doc.theme.primary_color),
                ).model_dump(),
            }
        )
        messages.append(f"Added an accent divider line to **{target_page.title}**.")

    # 9. Update Table of Contents
    if "table of contents" in p or "toc" in p:
        ops.append({"op": "update_table_of_contents"})
        messages.append("Synchronized page numbers and the Table of Contents.")

    # 10. Delete selected element
    if ("delete" in p or "remove" in p) and selected_element_ids and target_page is not None:
        for eid in selected_element_ids:
            ops.append({"op": "delete_element", "page_id": target_page.id, "element_id": eid})
        messages.append(f"Removed {len(selected_element_ids)} selected element(s).")

    # Fallback: add a polished editorial callout on current page if nothing matched
    if not ops and target_page is not None:
        ops.append(
            {
                "op": "add_element",
                "page_id": target_page.id,
                "element": StudioElement(
                    type="text",
                    position=Position(x=0.08, y=0.72),
                    size=Size(width=0.84, height=0.14),
                    content=prompt.strip(),
                    style=ElementStyle(
                        font_family=doc.theme.body_font,
                        font_size=11,
                        color=doc.theme.text_color,
                        background_color=doc.theme.surface_color,
                        border_width=1,
                        border_color=doc.theme.primary_color,
                        border_radius=10,
                        padding=14,
                    ),
                ).model_dump(),
            }
        )
        messages.append(f"Added a styled text block to **{target_page.title}** with your note.")

    return " ".join(messages), ops


def convert_legacy_newsletter_to_studio(
    title: str,
    subtitle: str,
    academic_year: str,
    department: str,
    theme_key: str,
    snapshot_data: dict,
) -> StudioDocument:
    """Losslessly wrap an existing v1 newsletter into a v2 StudioDocument so it opens in the editor."""
    theme = get_theme(theme_key)
    legacy_pages = snapshot_data.get("pages") or []
    if not legacy_pages:
        return recompute_studio_toc(
            StudioDocument(
                title=title,
                subtitle=subtitle,
                academic_year=academic_year,
                department=department,
                theme=theme,
                pages=[
                    build_cover_page(title, academic_year, department, subtitle, theme),
                    build_toc_page(theme),
                    build_about_page(theme, department),
                    build_back_cover_page(theme, title, academic_year),
                ],
            )
        )

    studio_pages: list[StudioPage] = []
    for lp in legacy_pages:
        ptype = lp.get("type", "text")
        pdata = lp.get("data") or {}
        if ptype == "cover":
            studio_pages.append(build_cover_page(title, academic_year, department, subtitle, theme))
        elif ptype == "toc":
            studio_pages.append(build_toc_page(theme))
        elif ptype == "about":
            studio_pages.append(build_about_page(theme, department))
        elif ptype == "back_cover":
            studio_pages.append(build_back_cover_page(theme, title, academic_year))
        elif ptype == "achievement_page":
            sts = pdata.get("students") or []
            built = _build_student_pages(theme, department, sts, per_page=max(1, len(sts)))
            if built:
                built[0].title = lp.get("title") or built[0].title
                studio_pages.extend(built)
        elif ptype == "faculty_directory":
            groups = pdata.get("groups") or []
            flat_fac = [
                {
                    "faculty_id": str(uuid.uuid4()),
                    "full_name": m,
                    "designation": g.get("role", "Faculty"),
                    "department": department,
                    "specialization": "",
                    "avatar_url": None,
                }
                for g in groups
                for m in g.get("members") or []
            ]
            studio_pages.append(_build_faculty_page(theme, department, flat_fac))
        else:
            body_text = (
                pdata.get("body")
                or pdata.get("abstract")
                or pdata.get("bio")
                or pdata.get("description")
                or lp.get("title", "")
            )
            studio_pages.append(
                StudioPage(
                    id=lp.get("id") or _uid(),
                    title=lp.get("title") or ptype.replace("_", " ").title(),
                    template_key=ptype,
                    background=PageBackground(type="solid", color=theme.background_color),
                    elements=[
                        StudioElement(
                            id=_uid(),
                            type="heading",
                            position=Position(x=0.07, y=0.06),
                            size=Size(width=0.86, height=0.07),
                            content=lp.get("title") or ptype.replace("_", " ").title(),
                            style=ElementStyle(
                                font_family=theme.heading_font,
                                font_size=26,
                                font_weight=800,
                                color=theme.text_color,
                            ),
                            z_index=2,
                        ),
                        StudioElement(
                            id=_uid(),
                            type="text",
                            position=Position(x=0.07, y=0.16),
                            size=Size(width=0.86, height=0.72),
                            content=str(body_text),
                            style=ElementStyle(
                                font_family=theme.body_font,
                                font_size=11,
                                color=theme.muted_text_color,
                                background_color=theme.surface_color,
                                border_radius=12,
                                padding=20,
                                line_height=1.65,
                            ),
                            z_index=2,
                        ),
                        *_footer_el(theme, department),
                    ],
                )
            )

    return recompute_studio_toc(
        StudioDocument(
            title=title,
            subtitle=subtitle,
            academic_year=academic_year,
            department=department,
            theme=theme,
            pages=studio_pages,
        )
    )

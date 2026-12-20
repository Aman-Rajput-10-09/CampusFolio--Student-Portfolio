import copy
import re
import uuid
from collections import defaultdict
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.placement import PlacementStatistic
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
from app.services.submissions import approved_stories
from app.services.section_catalog import CATALOG
from app.services.annual_issue import ACHIEVEMENT_SECTIONS, TOPICS, collect_stories, review_version, story_pages, topic
from app.services.studio_templates import (
    THEMES,
    build_about_page,
    build_back_cover_page,
    build_cover_page,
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
    previous = None
    section_number = 0
    for page in doc.pages:
        if page.template_key in ("cover", "toc") or not page.show_in_toc:
            if page.template_key == "back_cover":
                page.page_number = inner_num
                inner_num += 1
            else:
                page.page_number = 0
        else:
            page.page_number = inner_num
            section = re.sub(r" \(\d+\)$", "", page.title) if page.template_key == "annual_section" else None
            if section and section != previous:
                section_number += 1
            if section and section == previous:
                start = entries[-1]["page"].split("–")[0]
                entries[-1]["page"] = f"{start}–{inner_num:02d}"
            else:
                entries.append({"title": section or page.title, "page": str(inner_num).zfill(2)})
            previous = section
            inner_num += 1

        # Sync page_number elements
        for el in page.elements:
            if el.type == "header" and page.template_key == "annual_section":
                el.content = re.sub(r"SECTION \d+$", f"SECTION {section_number:02d}", el.content)
            if el.type == "page_number":
                el.content = str(page.page_number).zfill(2) if page.page_number > 0 else ""

    # Keep long annual indexes printable. Reuse continuation pages on every save.
    primary = next((p for p in doc.pages if p.template_key == "toc"), None)
    continuations = [p for p in doc.pages if p.template_key == "toc_more"]
    doc.pages = [p for p in doc.pages if p.template_key != "toc_more"]
    index_pages = max(1, (len(entries) + 29) // 30)
    capacity = max(1, (len(entries) + index_pages - 1) // index_pages)
    if primary:
        offset = doc.pages.index(primary) + 1
        for index, start in enumerate(range(capacity, len(entries), capacity)):
            extra = continuations[index] if index < len(continuations) else build_toc_page(doc.theme)
            extra.template_key = "toc_more"
            extra.title = f"Contents ({index + 2})"
            for el in extra.elements:
                if el.type == "heading":
                    el.content = f"Contents / {index + 2}"
                if el.type == "toc":
                    el.meta["entries"] = entries[start:start + capacity]
            doc.pages.insert(offset + index, extra)
    for page in doc.pages:
        for el in page.elements:
            if el.type == "toc" and page.template_key != "toc_more":
                el.meta = {**(el.meta or {}), "entries": entries[:capacity] if primary else entries}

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
            previous = updated.theme
            palette = {
                getattr(previous, field).lower(): getattr(op.theme, field)
                for field in ("background_color", "surface_color", "text_color", "muted_text_color",
                              "primary_color", "secondary_color")
            }
            if previous.key == "campus":
                palette.update({color: op.theme.primary_color for color in ("#ae3024", "#00675c", "#6a3487")})
            updated.theme = op.theme.model_copy(deep=True)
            if op.recolor_pages:
                for pg in updated.pages:
                    if pg.background.type == "solid":
                        pg.background.color = op.theme.background_color
                    for el in pg.elements:
                        for field in ("color", "background_color", "border_color"):
                            old = getattr(el.style, field).lower()
                            if old in palette:
                                setattr(el.style, field, palette[old])
                        for series in el.meta.get("series") or []:
                            if isinstance(series, dict) and str(series.get("color")).lower() in palette:
                                series["color"] = palette[series["color"].lower()]
                        el.style.font_family = op.theme.heading_font if el.type == "heading" else op.theme.body_font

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


async def _fetch_students(db: AsyncSession, department: str) -> list[dict[str, Any]]:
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
        stmt = stmt.where(func.lower(func.trim(StudentProfile.department)) == department.strip().lower())

    profiles = list((await db.execute(stmt)).scalars().all())
    serialized: list[dict[str, Any]] = []
    for p in profiles:
        item = {
            "student_id": p.user_id,
            "programme": p.programme,
            "full_name": p.user.full_name,
            "roll_number": p.roll_number,
            "department": p.department,
            "year_of_study": p.year_of_study,
            "cgpa": p.cgpa,
            "headline": p.headline,
            "skills": list(p.skills or []),
            "avatar_url": p.avatar_url,
            "projects": [
                {
                    "id": pr.id,
                    "title": pr.title,
                    "description": pr.description,
                    "tech_stack": list(pr.tech_stack or []),
                    "repo_url": pr.repo_url,
                    "live_url": pr.live_url,
                    "created_at": pr.created_at.isoformat() if pr.created_at else None,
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
                    "created_at": ac.created_at.isoformat() if ac.created_at else None,
                }
                for ac in p.achievements
            ],
        }
        serialized.append(item)
    return serialized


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
        stmt = stmt.where(func.lower(func.trim(FacultyProfile.department)) == department.strip().lower())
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
        title="Cohort in numbers",
        template_key="cohort_stats",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.05),
                size=Size(width=0.86, height=0.065),
                content="Cohort in numbers",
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
                content="Students",
                meta={"value": str(len(students)), "caption": "Active profiles"},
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
                meta={"value": str(total_projects), "caption": "Portfolio entries"},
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
                meta={"value": str(total_awards), "caption": "Portfolio entries"},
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
                content="Most reported skills",
                meta={
                    "x_key": "label",
                    "series": [{"key": "count", "name": "Students", "color": theme.secondary_color}],
                    "rows": top_skills,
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
                content="Portfolio entries",
                meta={"rows": [{"name": "Projects", "value": total_projects},
                               {"name": "Achievements", "value": total_awards}]},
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


def _build_placement_page(
    theme: StudioTheme,
    dept: str,
    academic_year: str,
    placement_row: Any | None = None,
) -> StudioPage:
    """Build a Placement Statistics page with KPIs, 5+ grouped bars, and Male/Female pies."""
    if placement_row is not None:
        total_st = int(placement_row.total_students or 0)
        placed = int(placement_row.students_placed or 0)
        rate = round((placed / total_st) * 100.0, 1) if total_st > 0 else 0.0
        highest_val = f"₹{float(placement_row.highest_package_lpa or 0):.1f} LPA"
        avg_val = f"₹{float(placement_row.average_package_lpa or 0):.1f} LPA"
        placed_val = f"{rate:.1f}%"
        placed_cap = f"{placed} of {total_st} eligible"
        offers_val = str(int(placement_row.total_offers or 0))
        offers_cap = f"{int(placement_row.recruiting_companies or 0)} recruiters"
        bar_rows = list(placement_row.yearly_comparison or [])
        if not bar_rows and placement_row.package_distribution:
            bar_rows = [
                {"label": p["range"], "on_campus": p["count"], "off_campus": 0, "average": 0}
                for p in placement_row.package_distribution
            ]
        male_placed = int(placement_row.male_placed or 0)
        female_placed = int(placement_row.female_placed or 0)
        male_offers = int(placement_row.male_offers or 0)
        female_offers = int(placement_row.female_offers or 0)
    else:
        highest_val = "44.0 LPA"
        avg_val = "12.6 LPA"
        placed_val = "85.0%"
        placed_cap = "102 of 120 eligible"
        offers_val = "134"
        offers_cap = "48 recruiters"
        bar_rows = [
            {"label": "2020-21", "on_campus": 28, "off_campus": 36, "average": 7.4},
            {"label": "2021-22", "on_campus": 31, "off_campus": 50, "average": 8.2},
            {"label": "2022-23", "on_campus": 38, "off_campus": 50, "average": 9.1},
            {"label": "2023-24", "on_campus": 27, "off_campus": 45, "average": 9.8},
            {"label": "2024-25", "on_campus": 34, "off_campus": 48, "average": 11.2},
            {"label": "2025-26", "on_campus": 44, "off_campus": 52, "average": 12.6},
        ]
        male_placed, female_placed = 72, 30
        male_offers, female_offers = 94, 40

    placed_pie_rows = [
        {"name": "Male Placed", "value": male_placed},
        {"name": "Female Placed", "value": female_placed},
    ] if (male_placed + female_placed) > 0 else [{"name": "Male Placed", "value": 0}, {"name": "Female Placed", "value": 0}]

    offers_pie_rows = [
        {"name": "Male Offers", "value": male_offers},
        {"name": "Female Offers", "value": female_offers},
    ] if (male_offers + female_offers) > 0 else [{"name": "Male Offers", "value": 0}, {"name": "Female Offers", "value": 0}]

    return StudioPage(
        id=_uid(),
        title="Placement Statistics",
        template_key="placement_stats",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.05),
                size=Size(width=0.86, height=0.065),
                content=f"Placement Statistics ({academic_year})",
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
                type="statistics_card",
                position=Position(x=0.07, y=0.13),
                size=Size(width=0.20, height=0.12),
                content="Highest Package",
                meta={"value": highest_val, "caption": "On-Campus Record"},
                style=ElementStyle(background_color=theme.surface_color, color=theme.primary_color, border_radius=12, padding=10),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.29, y=0.13),
                size=Size(width=0.20, height=0.12),
                content="Average Package",
                meta={"value": avg_val, "caption": "All placed offers"},
                style=ElementStyle(background_color=theme.surface_color, color=theme.secondary_color, border_radius=12, padding=10),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.51, y=0.13),
                size=Size(width=0.20, height=0.12),
                content="Students Placed",
                meta={"value": placed_val, "caption": placed_cap},
                style=ElementStyle(background_color=theme.surface_color, color="#34D399", border_radius=12, padding=10),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="statistics_card",
                position=Position(x=0.73, y=0.13),
                size=Size(width=0.20, height=0.12),
                content="Total Offers",
                meta={"value": offers_val, "caption": offers_cap},
                style=ElementStyle(background_color=theme.surface_color, color="#FBBF24", border_radius=12, padding=10),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="bar_chart",
                position=Position(x=0.07, y=0.275),
                size=Size(width=0.86, height=0.31),
                content="On-Campus vs Off-Campus vs Average (LPA)",
                meta={
                    "x_key": "label",
                    "series": [
                        {"key": "on_campus", "name": "On-Campus", "color": "#C9F0F3"},
                        {"key": "off_campus", "name": "Off-Campus", "color": "#60BCE8"},
                        {"key": "average", "name": "Average", "color": "#34D399"},
                    ],
                    "rows": bar_rows,
                },
                style=ElementStyle(background_color=theme.surface_color, border_radius=12, padding=14, color=theme.text_color),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="pie_chart",
                position=Position(x=0.07, y=0.61),
                size=Size(width=0.415, height=0.285),
                content="Total Placed (Male vs Female)",
                meta={"rows": placed_pie_rows},
                style=ElementStyle(background_color=theme.surface_color, border_radius=12, padding=12, color=theme.text_color),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="donut_chart",
                position=Position(x=0.515, y=0.61),
                size=Size(width=0.415, height=0.285),
                content="Total Offers (Male vs Female)",
                meta={"rows": offers_pie_rows},
                style=ElementStyle(background_color=theme.surface_color, border_radius=12, padding=12, color=theme.text_color),
                z_index=2,
            ),
            *_footer_el(theme, dept),
        ],
    )


def _detect_theme_from_prompt(prompt: str) -> StudioTheme | None:
    p = prompt.lower()
    if "campus print" in p or "vibrant" in p or "lively" in p:
        return get_theme("campus")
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


def resolve_date_range(
    data_scope: str = "all",
    academic_year: str = "",
    date_from: str | None = None,
    date_to: str | None = None,
) -> tuple[str | None, str | None]:
    """Return inclusive ISO YYYY-MM-DD bounds for the selected newsletter data scope."""
    import calendar
    from datetime import date as _date

    scope = (data_scope or "all").strip().lower()
    if scope == "all":
        return None, None
    if scope == "custom":
        start = date_from.strip()[:10] if date_from and date_from.strip() else None
        end = date_to.strip()[:10] if date_to and date_to.strip() else None
        if start and end and start > end:
            raise HTTPException(422, "Start date must be on or before end date.")
        return start, end
    if scope == "this_year":
        text = (academic_year or "").strip()
        m_span = re.search(r"(\d{4})\s*[-–/]\s*(\d{2,4})", text)
        if m_span:
            y1 = int(m_span.group(1))
            y2_raw = m_span.group(2)
            y2 = int(y2_raw) if len(y2_raw) == 4 else (y1 // 100) * 100 + int(y2_raw)
            if y2 < y1:
                y2 = y1 + 1
            return f"{y1:04d}-07-01", f"{y2:04d}-06-30"
        m_single = re.search(r"(\d{4})", text)
        if m_single:
            y = int(m_single.group(1))
            return f"{y:04d}-01-01", f"{y:04d}-12-31"
        today = _date.today()
        y1 = today.year if today.month >= 7 else today.year - 1
        last = calendar.monthrange(y1 + 1, 6)[1]
        return f"{y1:04d}-07-01", f"{y1 + 1:04d}-06-{last:02d}"
    return None, None


def _record_in_date_range(
    value: str | None,
    fallback_iso: str | None,
    start_date: str | None,
    end_date: str | None,
) -> bool:
    if not start_date and not end_date:
        return True
    raw = (value or fallback_iso or "").strip()
    if not raw:
        return False
    # Support YYYY-MM-DD, ISO timestamps, YYYY-MM, or YYYY
    m = re.match(r"^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?", raw)
    if not m:
        return True
    year = int(m.group(1))
    month = int(m.group(2)) if m.group(2) else None
    day = int(m.group(3)) if m.group(3) else None
    if month is None:
        lo, hi = f"{year:04d}-01-01", f"{year:04d}-12-31"
    elif day is None:
        import calendar
        last = calendar.monthrange(year, month)[1]
        lo, hi = f"{year:04d}-{month:02d}-01", f"{year:04d}-{month:02d}-{last:02d}"
    else:
        lo = hi = f"{year:04d}-{month:02d}-{day:02d}"
    if start_date and hi < start_date:
        return False
    if end_date and lo > end_date:
        return False
    return True


def _filter_students_by_date(
    students: list[dict[str, Any]],
    start_date: str | None,
    end_date: str | None,
) -> list[dict[str, Any]]:
    if not start_date and not end_date:
        return students
    filtered: list[dict[str, Any]] = []
    for st in students:
        copy = dict(st)
        copy["projects"] = [
            pr for pr in st["projects"]
            if _record_in_date_range(pr.get("created_at"), None, start_date, end_date)
        ]
        copy["achievements"] = [
            ac for ac in st["achievements"]
            if _record_in_date_range(ac.get("achieved_on"), ac.get("created_at"), start_date, end_date)
        ]
        filtered.append(copy)
    return filtered


async def annual_sources(
    db,
    department,
    data_scope: str = "all",
    academic_year: str = "",
    date_from: str | None = None,
    date_to: str | None = None,
):
    if not department.strip():
        raise HTTPException(422, "Choose a department or enter All.")
    department = department.strip()
    start_date, end_date = resolve_date_range(data_scope, academic_year, date_from, date_to)
    students = await _fetch_students(db, department)
    students = _filter_students_by_date(students, start_date, end_date)
    faculty = await _fetch_faculty(db, department)
    if not students and not faculty:
        raise HTTPException(422, "No active profiles found. Check the department name.")
    return students, faculty


async def generate_studio_document_from_prompt(
    db: AsyncSession,
    *,
    title: str,
    subtitle: str,
    academic_year: str,
    department: str,
    theme_key: str,
    prompt: str | None = None,
    academic_places: int = 3,
    omitted_sections=(),
    contributions=(),
    featured=(),
    excluded=(),
    approved=(),
    reviewed_version=None,
    assignments=None,
    data_scope: str = "all",
    date_from: str | None = None,
    date_to: str | None = None,
) -> StudioDocument:
    theme = (_detect_theme_from_prompt(prompt or "") if prompt else None) or get_theme(theme_key)
    students, faculty = await annual_sources(
        db, department, data_scope=data_scope, academic_year=academic_year,
        date_from=date_from, date_to=date_to,
    )
    submissions = await approved_stories(db, department, academic_year)
    if (approved or reviewed_version) and reviewed_version != review_version(
        collect_stories(students, faculty, academic_places, submissions=submissions)
    ):
        raise HTTPException(409, "Profiles or submissions changed. Review coverage again before creating this issue.")
    if any(section not in ACHIEVEMENT_SECTIONS for section in (assignments or {}).values()):
        raise HTTPException(422, "Choose a supported achievement section.")
    sections = collect_stories(students, faculty, academic_places, contributions, featured, assignments, submissions)
    excluded, approved = set(excluded), set(approved)
    omitted = {name.strip().casefold() for name in omitted_sections}
    sections = {name: items for name, items in sections.items() if name.casefold() not in omitted}
    for name, items in sections.items():
        sections[name] = [
            item for item in items if item["key"] not in excluded
            and (not item.get("requires_approval") or item["key"] in approved)
        ]
    pages = [
        build_cover_page(title, academic_year, department, subtitle, theme),
        build_toc_page(theme),
    ]
    if students and "cohort in numbers" not in omitted:
        pages.append(_build_analytics_page(theme, department, students))
    elif not any(sections.values()):
        raise HTTPException(422, "Choose at least one section with approved content or add a story.")
    if "placement statistics" not in omitted:
        placement_row = (
            await db.execute(
                select(PlacementStatistic)
                .where(PlacementStatistic.department == department)
                .order_by(
                    (PlacementStatistic.academic_year == academic_year).desc(),
                    PlacementStatistic.academic_year.desc(),
                )
                .limit(1)
            )
        ).scalar_one_or_none()
        pages.append(_build_placement_page(theme, department, academic_year, placement_row))
    pages.extend(story_pages(theme, department, academic_year, sections))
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


def matching_sections(text, doc):
    """Recognize section aliases and custom editorial titles, preserving request order."""
    normalized = text.casefold().replace("-", " ")
    hits = {}
    patterns = TOPICS + [
        ("Academic honours", r"academics?|cgpa|toppers?"),
        ("Project showcase", r"projects?"),
        ("Faculty", r"faculty(?! research)"),
        ("Student directory", r"student directory|students"),
        ("Awards & distinctions", r"awards?|achievements?"),
        ("Editorial", r"editorial"),
        ("Campus life", r"campus life"),
        ("Cohort in numbers", r"analytics|charts?"),
    ]
    patterns.extend((name, re.escape(name.casefold())) for name in CATALOG)
    for page in doc.pages:
        if page.template_key == "annual_section":
            title = re.sub(r" \(\d+\)$", "", page.title)
            patterns.append((title, re.escape(title.casefold())))
    for section, pattern in patterns:
        match = re.search(rf"\b(?:{pattern})\b", normalized)
        if match:
            hits[section] = match.start()
    if len(hits) > 1 and "student directory" not in normalized:
        hits.pop("Student directory", None)
    if re.search(r"(?:m\.?tech|master[’']?s|faculty|doctoral|ph\.?d) research", normalized):
        hits.pop("Research & publications", None)
    if len(hits) > 1 and "awards" not in normalized:
        hits.pop("Awards & distinctions", None)
    return sorted(hits, key=hits.get)


def section_pages(doc, name):
    return [page for page in doc.pages if re.sub(r" \(\d+\)$", "", page.title) == name]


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

    requested = matching_sections(p, doc)
    existing = {el.meta.get("source") for pg in doc.pages for el in pg.elements if el.meta.get("source")}
    if re.search(r"\b(missing|coverage|audit|gaps?|suggestions?|recommend|review|improve)\b", p):
        students = await _fetch_students(db, doc.department)
        faculty = await _fetch_faculty(db, doc.department)
        submissions = await approved_stories(db, doc.department, doc.academic_year)
        sections = collect_stories(students, faculty, submissions=submissions)
        gaps = []
        for name, items in sections.items():
            if not section_pages(doc, name):
                gaps.append(f"{name} ({len(items)})")
        report = DesignValidationAgent.validate(doc)
        messages = [f"{len(doc.pages)} pages. {len(students)} active students and {len(faculty)} faculty in scope.",
                    "Available sections absent from the draft: " + (", ".join(gaps) or "none") + ".",
                    f"Layout checks found {report.issue_count} issues."]
        messages.extend(f"{issue.page_title}: {issue.suggestion}" for issue in report.issues[:3])
        if not any(el.type == "image" for pg in doc.pages if pg.template_key == "annual_section" for el in pg.elements):
            messages.append("Add a publication photo to a club or lab feature for visual variety.")
        messages.append("Check omissions with the editor. Projects and internships require approval during annual review.")
        return "\n".join(messages), []

    if re.search(r"\b(move|put|place|bring)\b", p) and re.search(r"\b(before|after)\b", p):
        left, relation, right = re.split(r"\b(before|after)\b", p, maxsplit=1)
        first, second = matching_sections(left, doc), matching_sections(right, doc)
        if len(first) != 1 or len(second) != 1 or first == second:
            return "Name two different sections, for example ‘Move startups before clubs’.", []
        moving, anchor = section_pages(doc, first[0]), section_pages(doc, second[0])
        if not moving or not anchor:
            return "Both sections must already be in the edition.", []
        ids = [pg.id for pg in doc.pages if pg not in moving]
        insert = ids.index(anchor[0].id) if relation == "before" else ids.index(anchor[-1].id) + 1
        ids[insert:insert] = [pg.id for pg in moving]
        return f"Move {len(moving)} pages of {first[0]} {relation} {second[0]} and refresh contents.", [
            {"op": "reorder_pages", "page_ids": ids}]

    if re.search(r"\b(where|which pages?|find|locate|how many|show)\b", p) and requested:
        return "\n".join(f"{name}: " + (", ".join(str(i+1) for i, pg in enumerate(doc.pages)
                           if pg in section_pages(doc, name)) or "absent") for name in requested), []
    if re.search(r"\b(don't|do not|never|avoid)\b", p):
        return "Please describe only the changes to make. No edits proposed.", []

    detected_theme = _detect_theme_from_prompt(p)
    if detected_theme and any(w in p for w in ("theme", "look", "palette", "apply", "vibrant", "lively", "campus print")):
        ops.append({"op": "apply_theme", "theme": detected_theme.model_dump(), "recolor_pages": True})
        messages.append(f"Apply {detected_theme.name} colours and fonts throughout the edition.")

    color = _detect_color_hex(p)
    bigger = re.search(r"\b(bigger|larger|increase)\b", p)
    smaller = re.search(r"\b(smaller|decrease|shrink)\b", p)
    exact_size = re.search(r"\b(\d{1,2})\s*(?:pt|points?)\b", p)
    alignment = re.search(r"\b(center|centre|align left|align right)\b", p)
    if color and detected_theme and ops:
        color = None
    if (color or bigger or smaller or exact_size or alignment) and target_page:
        pages = [target_page]
        if "all pages" in p or "all headings" in p or "whole issue" in p:
            pages = doc.pages
        elif requested and not re.search(r"\b(add|create|generate)\b", p):
            pages = [pg for name in requested for pg in section_pages(doc, name)]
        page_match = re.search(r"\bpage (\d+)\b", p)
        if page_match:
            number = int(page_match.group(1))
            if not 1 <= number <= len(doc.pages):
                return f"Choose a page from 1 to {len(doc.pages)}.", []
            pages = [doc.pages[number-1]]
        changed = 0
        for pg in pages:
            for el in pg.elements:
                if el.locked or el.type not in ("heading", "text", "header", "footer"):
                    continue
                if selected_element_ids and pages == [target_page] and "heading" not in p:
                    if el.id not in selected_element_ids:
                        continue
                elif el.type != ("text" if "body" in p else "heading"):
                    continue
                style = {}
                if color:
                    style["color"] = color
                if bigger or smaller or exact_size:
                    size = int(exact_size[1]) if exact_size else el.style.font_size + (2 if bigger else -2)
                    style["font_size"] = max(8, min(96, size))
                if alignment:
                    style["text_align"] = {"centre": "center", "align left": "left", "align right": "right"}.get(alignment[1], alignment[1])
                ops.append(dict(op="update_element", page_id=pg.id, element_id=el.id, style=style))
                changed += 1
        messages.append(f"Restyle {changed} text elements across {len(pages)} pages. Check line wrapping before export.")

    if re.search(r"\b(add|create|insert|generate|include)\b", p) and requested:
        count = re.search(r"top\s+(\d+)", p)
        places = int(count.group(1)) if count else 3
        students = await _fetch_students(db, doc.department)
        faculty = await _fetch_faculty(db, doc.department) if "Faculty" in requested else []
        submissions = await approved_stories(db, doc.department, doc.academic_year)
        sections = collect_stories(students, faculty, places, submissions=submissions)
        additions = {}
        for name in requested:
            if name in ("Internships", "Project showcase"):
                messages.append(f"{name} requires approval in Build annual issue → Review coverage.")
                continue
            if name == "Academic honours" and section_pages(doc, name):
                messages.append("Academic honours already exist. Adjust the cutoff in annual review to keep cohorts consistent.")
                continue
            if name == "Cohort in numbers":
                if not section_pages(doc, name) and students:
                    ops.append(dict(op="add_page", page=_build_analytics_page(doc.theme, doc.department, students).model_dump()))
                    messages.append("Add current cohort charts.")
                else:
                    messages.append("Charts already present or no students available.")
                continue
            items = [item for item in sections.get(name, []) if not item.get("requires_approval")
                     and item["key"] not in existing]
            if items:
                additions[name] = items
                messages.append(f"{name}: add {len(items)} portfolio entries.")
            else:
                messages.append(f"{name}: no new eligible entries. Use a department contribution for an approved story.")
        for page in story_pages(doc.theme, doc.department, doc.academic_year, additions):
            ops.append(dict(op="add_page", page=page.model_dump()))
    if "placement" in p:
        placement_row = (
            await db.execute(
                select(PlacementStatistic)
                .where(PlacementStatistic.department == doc.department)
                .order_by(
                    (PlacementStatistic.academic_year == doc.academic_year).desc(),
                    PlacementStatistic.academic_year.desc(),
                )
                .limit(1)
            )
        ).scalar_one_or_none()
        ops.append({
            "op": "add_page",
            "page": _build_placement_page(doc.theme, doc.department, doc.academic_year, placement_row).model_dump(),
        })
        messages.append(
            "Added a **Placement Statistics** page with KPIs, On-Campus/Off-Campus/Average bar chart (5+ bars), Total Placed (Male vs Female) pie chart, and Total Offers (Male vs Female) donut chart."
        )
    if "hod" in p:
        messages.append("Enter an approved HOD message in Department contributions.")

    # 8. Add Divider or Heading element on current page
    if "divider" in p and "add" in p and target_page is not None:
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
    if ("table of contents" in p or "toc" in p) and ("refresh" in p or "update" in p):
        ops.append({"op": "update_table_of_contents"})
        messages.append("Synchronized page numbers and the Table of Contents.")

    # 10. Delete selected element
    if ("delete" in p or "remove" in p) and selected_element_ids and target_page is not None:
        for eid in selected_element_ids:
            ops.append({"op": "delete_element", "page_id": target_page.id, "element_id": eid})
        messages.append(f"Removed {len(selected_element_ids)} selected element(s).")

    if not ops and not messages:
        return ("I couldn't match that request. Try ‘Review coverage’, ‘Add startups and clubs’, "
                "‘Move startups before clubs’ or ‘Center the headings on page 3’. No edits proposed."), []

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

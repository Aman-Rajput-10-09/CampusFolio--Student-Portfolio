import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from app.core.deps import get_db, require_roles
from app.db.session import AsyncSessionLocal
from app.models.newsletter import (
    Newsletter,
    NewsletterExportJob,
    NewsletterRevision,
    NewsletterTemplate,
)
from app.models.user import User, UserRole
from app.schemas.studio import (
    PageBackground,
    StudioAiAssistOut,
    StudioAiAssistRequest,
    StudioDocument,
    StudioEditionCreate,
    StudioEditionOut,
    StudioEditionSummaryOut,
    StudioExportJobOut,
    StudioOperationsRequest,
    StudioPage,
    StudioRevisionOut,
    StudioSaveDocumentRequest,
    StudioTemplateCreate,
    StudioTemplateOut,
    StudioValidationOut,
)
from app.services.submissions import approved_stories
from app.services.section_catalog import CATALOG
from app.services.pdf_export_service import export_studio_document_to_pdf
from app.services.annual_issue import ACHIEVEMENT_SECTIONS, collect_stories, review_version, section_templates
from app.services.studio_agents import (
    annual_sources,
    DesignValidationAgent,
    apply_studio_operations,
    convert_legacy_newsletter_to_studio,
    generate_studio_document_from_prompt,
    plan_ai_operations,
    recompute_studio_toc,
    resolve_date_range,
)
from app.services.studio_templates import (
    THEMES,
    build_cover_page,
    build_toc_page,
    get_system_templates,
    get_theme,
)

router = APIRouter(prefix="/admin/studio", tags=["admin-studio"])


def _ensure_studio_doc(n: Newsletter) -> StudioDocument:
    if n.document_data and isinstance(n.document_data, dict) and n.document_data.get("pages"):
        return StudioDocument.model_validate(n.document_data)
    return convert_legacy_newsletter_to_studio(
        title=n.title,
        subtitle=n.subtitle,
        academic_year=n.academic_year,
        department=n.department or "Information Technology",
        theme_key=n.theme or "uiet_dark",
        snapshot_data=n.snapshot_data or {},
    )


def _to_edition_out(n: Newsletter) -> StudioEditionOut:
    doc = _ensure_studio_doc(n)
    return StudioEditionOut(
        id=n.id,
        title=n.title,
        subtitle=n.subtitle,
        academic_year=n.academic_year,
        department=n.department,
        theme=doc.theme.key,
        status=n.status or "draft",
        schema_version=n.schema_version or 2,
        doc_version=n.doc_version or 1,
        document=doc,
        published_snapshot=n.published_snapshot,
        published_at=n.published_at,
        created_at=n.created_at,
        updated_at=n.updated_at,
    )


def _to_summary_out(n: Newsletter) -> StudioEditionSummaryOut:
    doc = _ensure_studio_doc(n)
    return StudioEditionSummaryOut(
        id=n.id,
        title=n.title,
        academic_year=n.academic_year,
        department=n.department,
        theme=doc.theme.key,
        status=n.status or "draft",
        schema_version=n.schema_version or 2,
        doc_version=n.doc_version or 1,
        page_count=len(doc.pages),
        published_at=n.published_at,
        created_at=n.created_at,
        updated_at=n.updated_at,
    )


async def _get_edition(db: AsyncSession, edition_id: str) -> Newsletter:
    res = await db.execute(select(Newsletter).where(Newsletter.id == edition_id))
    n = res.scalar_one_or_none()
    if n is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Newsletter not found")
    return n


async def _record_revision(
    db: AsyncSession,
    n: Newsletter,
    summary: str,
    admin_id: str | None,
) -> None:
    db.add(
        NewsletterRevision(
            newsletter_id=n.id,
            version=n.doc_version,
            summary=summary[:300],
            document_data=n.document_data or {},
            created_by_id=admin_id,
        )
    )


@router.get("/themes")
async def list_themes(_: User = Depends(require_roles(UserRole.ADMIN))) -> list[dict]:
    return [t.model_dump() for t in THEMES.values()]


@router.get("/templates", response_model=list[StudioTemplateOut])
async def list_templates(
    edition_id: str | None = None,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudioTemplateOut]:
    custom = (
        await db.execute(select(NewsletterTemplate).order_by(NewsletterTemplate.created_at.desc()))
    ).scalars().all()
    theme, department, year = get_theme("campus"), "Information Technology", "Annual edition"
    if edition_id:
        edition = await _get_edition(db, edition_id)
        theme, department, year = get_theme(edition.theme), edition.department or "UIET", edition.academic_year
    out = [StudioTemplateOut.model_validate(t) for t in section_templates(theme, department, year)]
    out.extend(StudioTemplateOut.model_validate(t) for t in get_system_templates())
    out.extend([StudioTemplateOut.model_validate(c) for c in custom])
    return out


@router.post("/templates", response_model=StudioTemplateOut, status_code=status.HTTP_201_CREATED)
async def create_template(
    payload: StudioTemplateCreate,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioTemplateOut:
    tpl = NewsletterTemplate(
        name=payload.name.strip(),
        category=payload.category.strip() or "custom",
        description=payload.description.strip(),
        page_data=payload.page_data,
        is_system=False,
        created_by_id=admin_user.id,
    )
    db.add(tpl)
    await db.commit()
    await db.refresh(tpl)
    return StudioTemplateOut.model_validate(tpl)


@router.get("/editions", response_model=list[StudioEditionSummaryOut])
async def list_editions(
    academic_year: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    department: str | None = Query(default=None),
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudioEditionSummaryOut]:
    stmt = select(Newsletter).order_by(Newsletter.updated_at.desc(), Newsletter.created_at.desc())
    if academic_year:
        stmt = stmt.where(Newsletter.academic_year == academic_year)
    if status_filter:
        stmt = stmt.where(Newsletter.status == status_filter)
    if department:
        stmt = stmt.where(Newsletter.department == department)
    rows = list((await db.execute(stmt)).scalars().all())
    return [_to_summary_out(n) for n in rows]


@router.get("/coverage")
async def coverage(
    department: str,
    academic_year: str = "",
    academic_places: int = Query(default=3, ge=0, le=50),
    data_scope: str = Query(default="all"),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    resolved_from, resolved_to = resolve_date_range(data_scope, academic_year, date_from, date_to)
    students, faculty = await annual_sources(
        db, department, data_scope=data_scope, academic_year=academic_year,
        date_from=date_from, date_to=date_to,
    )
    entries = await approved_stories(db, department, academic_year)
    sections = collect_stories(students, faculty, academic_places, submissions=entries)
    return {
        "catalog": CATALOG,
        "approved_count": len(entries),
        "version": review_version(sections),
        "topics": ACHIEVEMENT_SECTIONS,
        "skipped_projects": sum(len(student["projects"]) for student in students)
                            - len(sections.get("Project showcase", [])),
        "students": len(students), "faculty": len(faculty),
        "missing_cgpa": sum(s["cgpa"] is None for s in students),
        "data_scope": data_scope,
        "date_from": resolved_from,
        "date_to": resolved_to,
        "sections": sections,
    }


@router.post("/editions", response_model=StudioEditionOut, status_code=status.HTTP_201_CREATED)
async def create_edition(
    payload: StudioEditionCreate,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    theme = get_theme(payload.theme_key)
    if payload.mode == "prompt":
        doc = await generate_studio_document_from_prompt(
            db,
            title=payload.title.strip(),
            subtitle=payload.subtitle.strip(),
            academic_year=payload.academic_year.strip(),
            department=payload.department.strip(),
            theme_key=payload.theme_key,
            prompt=payload.prompt,
            academic_places=payload.academic_places,
            omitted_sections=payload.omitted_sections,
            contributions=payload.contributions,
            featured=payload.featured,
            excluded=payload.excluded,
            approved=payload.approved,
            reviewed_version=payload.reviewed_version,
            assignments=payload.assignments,
            data_scope=payload.data_scope,
            date_from=payload.date_from,
            date_to=payload.date_to,
        )
    else:
        doc = StudioDocument(
            schema_version=2,
            title=payload.title.strip(),
            subtitle=payload.subtitle.strip(),
            academic_year=payload.academic_year.strip(),
            department=payload.department.strip(),
            theme=theme,
            pages=[
                StudioPage(
                    title="Page 1",
                    template_key="blank",
                    background=PageBackground(type="solid", color=theme.background_color),
                    elements=[],
                )
            ],
        )
        doc = recompute_studio_toc(doc)

    n = Newsletter(
        title=doc.title,
        subtitle=doc.subtitle,
        academic_year=doc.academic_year,
        scope="department",
        department=doc.department,
        theme=doc.theme.key,
        editor_note="",
        selected_student_ids=[],
        snapshot_data={},
        status="draft",
        schema_version=2,
        doc_version=1,
        document_data=doc.model_dump(),
        created_by_id=admin_user.id,
    )
    db.add(n)
    await db.flush()
    await _record_revision(db, n, "Initial creation", admin_user.id)
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


@router.get("/editions/{edition_id}", response_model=StudioEditionOut)
async def get_edition(
    edition_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    return _to_edition_out(n)


@router.post("/editions/{edition_id}/duplicate", response_model=StudioEditionOut, status_code=status.HTTP_201_CREATED)
async def duplicate_edition(
    edition_id: str,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    src = await _get_edition(db, edition_id)
    doc = _ensure_studio_doc(src).model_copy(deep=True)
    doc.title = f"{src.title} (Copy)"
    copy_n = Newsletter(
        title=doc.title,
        subtitle=doc.subtitle,
        academic_year=doc.academic_year,
        scope=src.scope,
        department=src.department,
        theme=doc.theme.key,
        editor_note=src.editor_note,
        selected_student_ids=[],
        snapshot_data={},
        status="draft",
        schema_version=2,
        doc_version=1,
        document_data=doc.model_dump(),
        created_by_id=admin_user.id,
    )
    db.add(copy_n)
    await db.flush()
    await _record_revision(db, copy_n, f"Duplicated from {src.title}", admin_user.id)
    await db.commit()
    await db.refresh(copy_n)
    return _to_edition_out(copy_n)


@router.put("/editions/{edition_id}", response_model=StudioEditionOut)
async def save_edition_document(
    edition_id: str,
    payload: StudioSaveDocumentRequest,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    if payload.expected_version is not None and payload.expected_version != n.doc_version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Version conflict: expected {payload.expected_version}, current is {n.doc_version}",
        )
    doc = recompute_studio_toc(payload.document)
    n.document_data = doc.model_dump()
    flag_modified(n, "document_data")
    if payload.title:
        n.title = payload.title.strip()
        doc.title = n.title
    n.theme = doc.theme.key
    n.schema_version = 2
    n.doc_version = (n.doc_version or 1) + 1
    await _record_revision(db, n, payload.summary, admin_user.id)
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


@router.post("/editions/{edition_id}/operations", response_model=StudioEditionOut)
async def apply_operations_endpoint(
    edition_id: str,
    payload: StudioOperationsRequest,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    if payload.expected_version is not None and payload.expected_version != n.doc_version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Version conflict: expected {payload.expected_version}, current is {n.doc_version}",
        )
    current_doc = _ensure_studio_doc(n)
    new_doc = apply_studio_operations(current_doc, payload.operations)
    n.document_data = new_doc.model_dump()
    flag_modified(n, "document_data")
    n.theme = new_doc.theme.key
    n.schema_version = 2
    n.doc_version = (n.doc_version or 1) + 1
    await _record_revision(db, n, payload.summary, admin_user.id)
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


@router.post("/editions/{edition_id}/ai-assist", response_model=StudioAiAssistOut)
async def ai_assist_endpoint(
    edition_id: str,
    payload: StudioAiAssistRequest,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioAiAssistOut:
    n = await _get_edition(db, edition_id)
    doc = _ensure_studio_doc(n)
    assistant_msg, raw_ops = await plan_ai_operations(
        db,
        doc,
        prompt=payload.prompt,
        selected_page_id=payload.selected_page_id,
        selected_element_ids=payload.selected_element_ids,
    )

    if payload.apply and raw_ops:
        validated = StudioOperationsRequest(
            summary=f"AI: {payload.prompt[:80]}",
            operations=raw_ops,  # Pydantic validates every op strictly
        )
        new_doc = apply_studio_operations(doc, validated.operations)
        n.document_data = new_doc.model_dump()
        flag_modified(n, "document_data")
        n.theme = new_doc.theme.key
        n.schema_version = 2
        n.doc_version = (n.doc_version or 1) + 1
        await _record_revision(db, n, f"AI: {payload.prompt[:80]}", admin_user.id)
        await db.commit()
        await db.refresh(n)
        doc = new_doc

    validation = DesignValidationAgent.validate(doc)
    return StudioAiAssistOut(
        assistant_message=assistant_msg,
        operations=raw_ops,
        applied=bool(payload.apply and raw_ops),
        edition=_to_edition_out(n),
        validation=validation,
    )


@router.get("/editions/{edition_id}/validate", response_model=StudioValidationOut)
async def validate_edition(
    edition_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioValidationOut:
    n = await _get_edition(db, edition_id)
    return DesignValidationAgent.validate(_ensure_studio_doc(n))


@router.get("/editions/{edition_id}/revisions", response_model=list[StudioRevisionOut])
async def list_revisions(
    edition_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudioRevisionOut]:
    rows = (
        await db.execute(
            select(NewsletterRevision)
            .where(NewsletterRevision.newsletter_id == edition_id)
            .order_by(NewsletterRevision.version.desc())
        )
    ).scalars().all()
    return [StudioRevisionOut.model_validate(r) for r in rows]


@router.post("/editions/{edition_id}/revisions/{revision_id}/restore", response_model=StudioEditionOut)
async def restore_revision(
    edition_id: str,
    revision_id: str,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    rev = (
        await db.execute(
            select(NewsletterRevision).where(
                NewsletterRevision.id == revision_id,
                NewsletterRevision.newsletter_id == edition_id,
            )
        )
    ).scalar_one_or_none()
    if rev is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Revision not found")
    n.document_data = rev.document_data
    flag_modified(n, "document_data")
    n.doc_version = (n.doc_version or 1) + 1
    await _record_revision(db, n, f"Restored v{rev.version}", admin_user.id)
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


@router.post("/editions/{edition_id}/publish", response_model=StudioEditionOut)
async def publish_edition(
    edition_id: str,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    doc = recompute_studio_toc(_ensure_studio_doc(n))
    n.status = "published"
    n.published_at = datetime.now(timezone.utc)
    n.published_snapshot = doc.model_dump()
    flag_modified(n, "published_snapshot")
    n.document_data = doc.model_dump()
    flag_modified(n, "document_data")
    await _record_revision(db, n, "Published edition (frozen snapshot)", admin_user.id)
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


@router.post("/editions/{edition_id}/archive", response_model=StudioEditionOut)
async def archive_edition(
    edition_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioEditionOut:
    n = await _get_edition(db, edition_id)
    n.status = "archived"
    await db.commit()
    await db.refresh(n)
    return _to_edition_out(n)


async def _run_pdf_job(job_id: str, doc: StudioDocument) -> None:
    async with AsyncSessionLocal() as db:
        job = (
            await db.execute(select(NewsletterExportJob).where(NewsletterExportJob.id == job_id))
        ).scalar_one_or_none()
        if job is None:
            return
        job.status = "running"
        job.progress = 25
        await db.commit()
        try:
            pdf_url, page_count = await asyncio.to_thread(export_studio_document_to_pdf, doc, job_id)
            job.status = "completed"
            job.progress = 100
            job.pdf_url = pdf_url
            job.page_count = page_count
            job.completed_at = datetime.now(timezone.utc)
        except Exception as exc:
            job.status = "failed"
            job.error_message = str(exc)[:500]
            job.completed_at = datetime.now(timezone.utc)
        await db.commit()


@router.post("/editions/{edition_id}/export-pdf", response_model=StudioExportJobOut, status_code=status.HTTP_202_ACCEPTED)
async def trigger_pdf_export(
    edition_id: str,
    background_tasks: BackgroundTasks,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioExportJobOut:
    n = await _get_edition(db, edition_id)
    doc = _ensure_studio_doc(n)
    job = NewsletterExportJob(
        newsletter_id=n.id,
        status="queued",
        progress=10,
        page_count=len(doc.pages),
        created_by_id=admin_user.id,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    background_tasks.add_task(_run_pdf_job, job.id, doc)
    return StudioExportJobOut.model_validate(job)


@router.get("/exports/{job_id}", response_model=StudioExportJobOut)
async def get_export_job(
    job_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudioExportJobOut:
    job = (
        await db.execute(select(NewsletterExportJob).where(NewsletterExportJob.id == job_id))
    ).scalar_one_or_none()
    if job is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Export job not found")
    return StudioExportJobOut.model_validate(job)

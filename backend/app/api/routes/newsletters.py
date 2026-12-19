from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.user import User, UserRole
from app.schemas.faculty import RagQueryRequest, RagQueryResponse
from app.schemas.newsletter import (
    NewsletterCreateRequest,
    NewsletterDetailOut,
    NewsletterOptionsOut,
    NewsletterPageCreateRequest,
    NewsletterPageReorderRequest,
    NewsletterPageUpdateRequest,
    NewsletterSummaryOut,
)
from app.services.newsletter_service import (
    add_newsletter_page,
    create_newsletter,
    delete_newsletter,
    delete_newsletter_page,
    get_newsletter_by_id,
    get_newsletter_options,
    list_newsletters,
    reorder_newsletter_pages,
    update_newsletter_page,
)
from app.services.rag_service import retrieve_top_students_rag

router = APIRouter(prefix="/admin/newsletters", tags=["admin-newsletters"])


@router.get("/options", response_model=NewsletterOptionsOut)
async def newsletter_options(
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterOptionsOut:
    return await get_newsletter_options(db)


@router.post("/suggest", response_model=RagQueryResponse)
async def suggest_students_for_newsletter(
    payload: RagQueryRequest,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> RagQueryResponse:
    data = await retrieve_top_students_rag(
        db,
        query=payload.query,
        top_k=payload.top_k,
        department=payload.department,
        year_of_study=payload.year_of_study,
        min_cgpa=payload.min_cgpa,
    )
    return RagQueryResponse.model_validate(data)


@router.post("", response_model=NewsletterDetailOut, status_code=status.HTTP_201_CREATED)
async def generate_newsletter(
    payload: NewsletterCreateRequest,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await create_newsletter(db, admin_user, payload)


@router.get("", response_model=list[NewsletterSummaryOut])
async def get_all_newsletters(
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[NewsletterSummaryOut]:
    return await list_newsletters(db)


@router.get("/{newsletter_id}", response_model=NewsletterDetailOut)
async def get_newsletter(
    newsletter_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await get_newsletter_by_id(db, newsletter_id)


@router.delete("/{newsletter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_newsletter(
    newsletter_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await delete_newsletter(db, newsletter_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{newsletter_id}/pages",
    response_model=NewsletterDetailOut,
    status_code=status.HTTP_201_CREATED,
)
async def add_page(
    newsletter_id: str,
    payload: NewsletterPageCreateRequest,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await add_newsletter_page(db, newsletter_id, payload)


@router.patch("/{newsletter_id}/pages/{page_id}", response_model=NewsletterDetailOut)
async def edit_page(
    newsletter_id: str,
    page_id: str,
    payload: NewsletterPageUpdateRequest,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await update_newsletter_page(db, newsletter_id, page_id, payload)


@router.delete("/{newsletter_id}/pages/{page_id}", response_model=NewsletterDetailOut)
async def remove_page(
    newsletter_id: str,
    page_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await delete_newsletter_page(db, newsletter_id, page_id)


@router.post("/{newsletter_id}/pages/reorder", response_model=NewsletterDetailOut)
async def reorder_pages(
    newsletter_id: str,
    payload: NewsletterPageReorderRequest,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> NewsletterDetailOut:
    return await reorder_newsletter_pages(db, newsletter_id, payload)

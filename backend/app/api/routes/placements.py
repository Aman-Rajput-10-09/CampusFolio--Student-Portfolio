from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db, require_roles
from app.models.placement import PlacementStatistic
from app.models.user import User, UserRole
from app.schemas.placement import (
    ChartDatum,
    ChartSeries,
    CompanyHighlight,
    PackageBucket,
    PlacementKpi,
    PlacementStatisticResponse,
    PlacementUpsertRequest,
    SectorSlice,
)

router = APIRouter(prefix="/placements", tags=["placements"])
staff = require_roles(UserRole.FACULTY, UserRole.ADMIN)


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _serialize(row: PlacementStatistic) -> PlacementStatisticResponse:
    rate = (
        round((row.students_placed / row.total_students) * 100.0, 1)
        if row.total_students > 0
        else 0.0
    )
    unplaced = max(0, row.total_students - row.students_placed)

    packages = [PackageBucket(**item) for item in (row.package_distribution or [])]
    sectors = [SectorSlice(**item) for item in (row.sector_breakdown or [])]
    companies = [CompanyHighlight(**item) for item in (row.company_highlights or [])]

    kpis = [
        PlacementKpi(
            key="placement_rate",
            label="Placement Rate",
            value=f"{rate:.1f}%",
            raw_value=rate,
            sublabel=f"{row.students_placed} of {row.total_students} eligible",
        ),
        PlacementKpi(
            key="total_offers",
            label="Total Offers",
            value=str(row.total_offers),
            raw_value=row.total_offers,
            sublabel=f"{row.recruiting_companies} recruiters",
        ),
        PlacementKpi(
            key="highest_package",
            label="Highest Package",
            value=f"₹{row.highest_package_lpa:.1f} LPA",
            raw_value=row.highest_package_lpa,
            sublabel=row.academic_year,
        ),
        PlacementKpi(
            key="average_package",
            label="Average Package",
            value=f"₹{row.average_package_lpa:.1f} LPA",
            raw_value=row.average_package_lpa,
            sublabel="Across placed offers",
        ),
        PlacementKpi(
            key="median_package",
            label="Median Package",
            value=f"₹{row.median_package_lpa:.1f} LPA",
            raw_value=row.median_package_lpa,
            sublabel=row.department,
        ),
        PlacementKpi(
            key="recruiting_companies",
            label="Recruiting Companies",
            value=str(row.recruiting_companies),
            raw_value=row.recruiting_companies,
            sublabel="Visited campus",
        ),
    ]

    bar_chart = ChartSeries(
        title="Package Distribution (LPA)",
        chart_type="bar",
        x_label="Package Band",
        y_label="Students",
        data=[ChartDatum(name=p.range, value=p.count) for p in packages],
    )

    company_bar_chart = ChartSeries(
        title="Top Recruiters by Offers",
        chart_type="bar",
        x_label="Company",
        y_label="Offers",
        data=[
            ChartDatum(
                name=c.company,
                value=c.offers,
                extra={"ctc_lpa": c.ctc_lpa} if c.ctc_lpa is not None else {},
            )
            for c in sorted(companies, key=lambda x: (-x.offers, x.company))
        ],
    )

    pie_chart = ChartSeries(
        title="Sector-wise Hiring Breakdown",
        chart_type="pie",
        data=[ChartDatum(name=s.sector, value=s.count) for s in sectors if s.count > 0],
    )

    placed_vs_unplaced_pie = ChartSeries(
        title="Batch Placement Status",
        chart_type="pie",
        data=[
            d
            for d in (
                ChartDatum(name="Placed", value=row.students_placed),
                ChartDatum(name="Unplaced / Higher Studies", value=unplaced),
            )
            if d.value > 0
        ],
    )

    return PlacementStatisticResponse(
        id=row.id,
        academic_year=row.academic_year,
        department=row.department,
        total_students=row.total_students,
        students_placed=row.students_placed,
        total_offers=row.total_offers,
        placement_rate=rate,
        highest_package_lpa=row.highest_package_lpa,
        average_package_lpa=row.average_package_lpa,
        median_package_lpa=row.median_package_lpa,
        recruiting_companies=row.recruiting_companies,
        notes=row.notes,
        package_distribution=packages,
        sector_breakdown=sectors,
        company_highlights=companies,
        kpis=kpis,
        bar_chart=bar_chart,
        company_bar_chart=company_bar_chart,
        pie_chart=pie_chart,
        placed_vs_unplaced_pie=placed_vs_unplaced_pie,
        updated_at=_utc(row.updated_at),
    )


@router.get("", response_model=list[PlacementStatisticResponse])
async def list_placements(
    department: str | None = Query(default=None),
    academic_year: str | None = Query(default=None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[PlacementStatisticResponse]:
    stmt = select(PlacementStatistic)
    if department and department.strip():
        stmt = stmt.where(PlacementStatistic.department == department.strip())
    if academic_year and academic_year.strip():
        stmt = stmt.where(PlacementStatistic.academic_year == academic_year.strip())
    stmt = stmt.order_by(PlacementStatistic.academic_year.desc(), PlacementStatistic.department.asc())
    rows = (await db.execute(stmt)).scalars().all()
    return [_serialize(r) for r in rows]


@router.get("/summary", response_model=PlacementStatisticResponse)
async def get_placement_summary(
    department: str | None = Query(default=None),
    academic_year: str | None = Query(default=None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PlacementStatisticResponse:
    stmt = select(PlacementStatistic)
    if department and department.strip():
        stmt = stmt.where(PlacementStatistic.department == department.strip())
    if academic_year and academic_year.strip():
        stmt = stmt.where(PlacementStatistic.academic_year == academic_year.strip())
    stmt = stmt.order_by(PlacementStatistic.academic_year.desc(), PlacementStatistic.updated_at.desc()).limit(1)
    row = (await db.execute(stmt)).scalar_one_or_none()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No placement statistics found for the selected criteria.",
        )
    return _serialize(row)


@router.get("/{placement_id}", response_model=PlacementStatisticResponse)
async def get_placement(
    placement_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PlacementStatisticResponse:
    row = await db.get(PlacementStatistic, placement_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Placement record not found.")
    return _serialize(row)


@router.put("", response_model=PlacementStatisticResponse)
async def upsert_placement(
    payload: PlacementUpsertRequest,
    user: User = Depends(staff),
    db: AsyncSession = Depends(get_db),
) -> PlacementStatisticResponse:
    if payload.total_students > 0 and payload.students_placed > payload.total_students:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="students_placed cannot exceed total_students.",
        )

    existing = (
        await db.execute(
            select(PlacementStatistic).where(
                PlacementStatistic.academic_year == payload.academic_year,
                PlacementStatistic.department == payload.department,
            )
        )
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if existing is None:
        row = PlacementStatistic(
            academic_year=payload.academic_year,
            department=payload.department,
            total_students=payload.total_students,
            students_placed=payload.students_placed,
            total_offers=payload.total_offers,
            highest_package_lpa=payload.highest_package_lpa,
            average_package_lpa=payload.average_package_lpa,
            median_package_lpa=payload.median_package_lpa,
            recruiting_companies=payload.recruiting_companies,
            package_distribution=[p.model_dump() for p in payload.package_distribution],
            sector_breakdown=[s.model_dump() for s in payload.sector_breakdown],
            company_highlights=[c.model_dump() for c in payload.company_highlights],
            notes=payload.notes,
            updated_by_id=user.id,
            created_at=now,
            updated_at=now,
        )
        db.add(row)
    else:
        row = existing
        row.total_students = payload.total_students
        row.students_placed = payload.students_placed
        row.total_offers = payload.total_offers
        row.highest_package_lpa = payload.highest_package_lpa
        row.average_package_lpa = payload.average_package_lpa
        row.median_package_lpa = payload.median_package_lpa
        row.recruiting_companies = payload.recruiting_companies
        row.package_distribution = [p.model_dump() for p in payload.package_distribution]
        row.sector_breakdown = [s.model_dump() for s in payload.sector_breakdown]
        row.company_highlights = [c.model_dump() for c in payload.company_highlights]
        row.notes = payload.notes
        row.updated_by_id = user.id
        row.updated_at = now

    await db.commit()
    await db.refresh(row)
    return _serialize(row)


@router.delete("/{placement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_placement(
    placement_id: str,
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    row = await db.get(PlacementStatistic, placement_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Placement record not found.")
    await db.delete(row)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

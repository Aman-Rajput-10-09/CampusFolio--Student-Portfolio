from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class PackageBucket(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    range: str = Field(min_length=1, max_length=60)
    count: int = Field(ge=0)


class SectorSlice(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    sector: str = Field(min_length=1, max_length=80)
    count: int = Field(ge=0)


class CompanyHighlight(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    company: str = Field(min_length=1, max_length=120)
    offers: int = Field(ge=0)
    ctc_lpa: float | None = Field(default=None, ge=0)


class YearlyComparisonBar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    label: str = Field(min_length=1, max_length=60)
    on_campus: float = Field(default=0.0, ge=0)
    off_campus: float = Field(default=0.0, ge=0)
    average: float = Field(default=0.0, ge=0)


class PlacementUpsertRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    academic_year: str = Field(min_length=4, max_length=40)
    department: str = Field(default="Information Technology", min_length=2, max_length=120)
    total_students: int = Field(ge=0)
    students_placed: int = Field(ge=0)
    total_offers: int = Field(ge=0)
    highest_package_lpa: float = Field(ge=0)
    average_package_lpa: float = Field(ge=0)
    median_package_lpa: float = Field(default=0.0, ge=0)
    recruiting_companies: int = Field(ge=0)
    on_campus_placed: int = Field(default=0, ge=0)
    off_campus_placed: int = Field(default=0, ge=0)
    male_placed: int = Field(default=0, ge=0)
    female_placed: int = Field(default=0, ge=0)
    male_offers: int = Field(default=0, ge=0)
    female_offers: int = Field(default=0, ge=0)
    yearly_comparison: list[YearlyComparisonBar] = Field(default_factory=list)
    package_distribution: list[PackageBucket] = Field(default_factory=list)
    sector_breakdown: list[SectorSlice] = Field(default_factory=list)
    company_highlights: list[CompanyHighlight] = Field(default_factory=list)
    notes: str = Field(default="", max_length=1000)


class PlacementKpi(BaseModel):
    key: str
    label: str
    value: str
    raw_value: float | int
    sublabel: str = ""


class ChartDatum(BaseModel):
    name: str
    value: float | int
    extra: dict[str, Any] = Field(default_factory=dict)


class ChartSeries(BaseModel):
    title: str
    chart_type: str  # "bar" | "pie"
    x_label: str = ""
    y_label: str = ""
    data: list[ChartDatum]


class PlacementStatisticResponse(BaseModel):
    id: str
    academic_year: str
    department: str
    total_students: int
    students_placed: int
    total_offers: int
    placement_rate: float
    highest_package_lpa: float
    average_package_lpa: float
    median_package_lpa: float
    recruiting_companies: int
    on_campus_placed: int
    off_campus_placed: int
    male_placed: int
    female_placed: int
    male_offers: int
    female_offers: int
    notes: str
    yearly_comparison: list[YearlyComparisonBar]
    package_distribution: list[PackageBucket]
    sector_breakdown: list[SectorSlice]
    company_highlights: list[CompanyHighlight]
    # Presentation-ready KPIs & charts
    kpis: list[PlacementKpi]
    comparison_bar_chart: dict[str, Any]
    bar_chart: ChartSeries
    company_bar_chart: ChartSeries
    pie_chart: ChartSeries
    placed_gender_pie: ChartSeries
    offers_gender_pie: ChartSeries
    placed_vs_unplaced_pie: ChartSeries
    updated_at: datetime

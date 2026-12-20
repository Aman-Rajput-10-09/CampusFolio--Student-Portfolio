import re
import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ElementType = Literal[
    "heading",
    "text",
    "image",
    "shape",
    "divider",
    "icon",
    "student_profile_card",
    "faculty_profile_card",
    "achievement_card",
    "research_publication_card",
    "project_showcase",
    "image_gallery",
    "data_table",
    "bar_chart",
    "pie_chart",
    "donut_chart",
    "line_chart",
    "statistics_card",
    "timeline",
    "qr_code",
    "page_number",
    "header",
    "footer",
    "toc",
]


class Position(BaseModel):
    x: float = Field(default=0.08, ge=-0.2, le=1.2)
    y: float = Field(default=0.08, ge=-0.2, le=1.2)


class Size(BaseModel):
    width: float = Field(default=0.84, gt=0.001, le=1.5)
    height: float = Field(default=0.1, gt=0.001, le=1.5)


class ElementStyle(BaseModel):
    font_family: str = "Plus Jakarta Sans"
    font_size: float = Field(default=12, ge=6, le=96)
    font_weight: int = Field(default=400, ge=100, le=900)
    font_style: Literal["normal", "italic"] = "normal"
    text_align: Literal["left", "center", "right", "justify"] = "left"
    color: str = "#FFFFFF"
    background_color: str = "transparent"
    border_width: float = Field(default=0, ge=0, le=20)
    border_color: str = "transparent"
    border_radius: float = Field(default=0, ge=0, le=9999)
    opacity: float = Field(default=1.0, ge=0.0, le=1.0)
    padding: float = Field(default=0, ge=0, le=80)
    line_height: float = Field(default=1.4, ge=0.8, le=3.0)
    letter_spacing: float = Field(default=0, ge=-4, le=16)
    object_fit: Literal["cover", "contain", "fill"] = "cover"


class DataBinding(BaseModel):
    source: Literal["students", "faculty", "achievements", "publications", "analytics"]
    entity_id: str | None = None
    fields: list[str] = Field(default_factory=list)


class StudioElement(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: ElementType
    position: Position = Field(default_factory=Position)
    size: Size = Field(default_factory=Size)
    rotation: float = Field(default=0, ge=-360, le=360)
    z_index: int = 1
    locked: bool = False
    content: str = ""
    meta: dict[str, Any] = Field(default_factory=dict)
    style: ElementStyle = Field(default_factory=ElementStyle)
    data_binding: DataBinding | None = None


class PageBackground(BaseModel):
    type: Literal["solid", "gradient", "image"] = "solid"
    color: str = "#141618"
    gradient: str | None = None
    image_url: str | None = None


class StudioPage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = Field(default="Untitled Page", min_length=1, max_length=200)
    template_key: str | None = None
    width_mm: float = 210.0
    height_mm: float = 297.0
    orientation: Literal["portrait", "landscape"] = "portrait"
    background: PageBackground = Field(default_factory=PageBackground)
    elements: list[StudioElement] = Field(default_factory=list)
    show_in_toc: bool = True
    page_number: int = 1


class StudioTheme(BaseModel):
    name: str = "UIET Dark"
    key: str = "uiet_dark"
    primary_color: str = "#C9F0F3"
    secondary_color: str = "#60BCE8"
    background_color: str = "#141618"
    surface_color: str = "#1C2228"
    text_color: str = "#FFFFFF"
    muted_text_color: str = "#C8D1D9"
    heading_font: str = "Plus Jakarta Sans"
    body_font: str = "Inter"


class StudioDocument(BaseModel):
    schema_version: int = 2
    title: str = "I.T. Annual Newsletter"
    subtitle: str = ""
    academic_year: str = "2026-27"
    department: str = "Information Technology"
    theme: StudioTheme = Field(default_factory=StudioTheme)
    pages: list[StudioPage] = Field(default_factory=list)


# ─────────── Atomic AI / Editor Operations (Strict Discriminated Union) ───────────


class OpAddPage(BaseModel):
    op: Literal["add_page"]
    page: StudioPage
    insert_at: int | None = Field(default=None, ge=0)


class OpDeletePage(BaseModel):
    op: Literal["delete_page"]
    page_id: str


class OpDuplicatePage(BaseModel):
    op: Literal["duplicate_page"]
    page_id: str


class OpReorderPages(BaseModel):
    op: Literal["reorder_pages"]
    page_ids: list[str]


class OpUpdatePage(BaseModel):
    op: Literal["update_page"]
    page_id: str
    title: str | None = None
    background: PageBackground | None = None
    show_in_toc: bool | None = None
    orientation: Literal["portrait", "landscape"] | None = None


class OpAddElement(BaseModel):
    op: Literal["add_element"]
    page_id: str
    element: StudioElement


class OpUpdateElement(BaseModel):
    op: Literal["update_element"]
    page_id: str
    element_id: str
    content: str | None = None
    style: dict[str, Any] | None = None
    meta: dict[str, Any] | None = None
    position: Position | None = None
    size: Size | None = None
    rotation: float | None = None
    z_index: int | None = None
    locked: bool | None = None


class OpDeleteElement(BaseModel):
    op: Literal["delete_element"]
    page_id: str
    element_id: str


class OpMoveElement(BaseModel):
    op: Literal["move_element"]
    page_id: str
    element_id: str
    position: Position


class OpResizeElement(BaseModel):
    op: Literal["resize_element"]
    page_id: str
    element_id: str
    size: Size


class OpApplyTheme(BaseModel):
    op: Literal["apply_theme"]
    theme: StudioTheme
    recolor_pages: bool = True


class OpUpdateToc(BaseModel):
    op: Literal["update_table_of_contents"]


StudioOperation = Annotated[
    OpAddPage
    | OpDeletePage
    | OpDuplicatePage
    | OpReorderPages
    | OpUpdatePage
    | OpAddElement
    | OpUpdateElement
    | OpDeleteElement
    | OpMoveElement
    | OpResizeElement
    | OpApplyTheme
    | OpUpdateToc,
    Field(discriminator="op"),
]


# ─────────── API Request / Response Models ───────────


class EditorialContribution(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    section: str = Field(min_length=2, max_length=28, pattern=r"^[^\r\n]+$")
    details: dict[str, str] = Field(default_factory=dict, max_length=5)
    photo: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def protect_review_sections(self):
        from app.services.image_storage import is_cloud_image
        if self.photo is not None and not (
            re.fullmatch(r"/uploads/[a-f0-9]{32}\.(png|jpg|webp)", self.photo)
            or is_cloud_image(self.photo, newsletter_only=True)
        ):
            raise ValueError("Use an uploaded newsletter image")
        from app.services.section_catalog import AUTOMATIC, CATALOG
        if any(k not in CATALOG.get(self.section, {}).get("fields", [])[1:] or len(v) > 120
               for k, v in self.details.items()):
            raise ValueError("Use the section’s suggested fields")
        if self.section.casefold() in {name.casefold() for name in AUTOMATIC}:
            raise ValueError("Use profile review for this section")
        return self
    title: str = Field(min_length=1, max_length=200)
    credit: str = Field(min_length=1, max_length=220)
    body: str = Field(min_length=1, max_length=10000)


class StudioEditionCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=220)
    subtitle: str = Field(default="", max_length=400)
    academic_year: str = Field(default="2026-27", min_length=4, max_length=40)
    department: str = Field(default="Information Technology", max_length=120)
    theme_key: str = "uiet_dark"
    mode: Literal["blank", "prompt", "from_template"] = "blank"
    prompt: str | None = None
    # Legacy clients may still send top_n. Only academic honours have a cutoff.
    omitted_sections: list[str] = Field(default_factory=list)
    assignments: dict[str, str] = Field(default_factory=dict)
    approved: list[str] = Field(default_factory=list)
    reviewed_version: str | None = None
    academic_places: int = Field(default=3, ge=0, le=50)
    contributions: list[EditorialContribution] = Field(default_factory=list)
    featured: list[str] = Field(default_factory=list)
    excluded: list[str] = Field(default_factory=list)
    data_scope: Literal["all", "this_year", "custom"] = "all"
    date_from: str | None = Field(default=None, max_length=20)
    date_to: str | None = Field(default=None, max_length=20)


class StudioOperationsRequest(BaseModel):
    expected_version: int | None = None
    summary: str = Field(default="Updated newsletter", max_length=300)
    operations: list[StudioOperation] = Field(..., min_length=1)


class StudioSaveDocumentRequest(BaseModel):
    expected_version: int | None = None
    summary: str = Field(default="Autosaved draft", max_length=300)
    title: str | None = None
    document: StudioDocument


class StudioAiAssistRequest(BaseModel):
    prompt: str = Field(..., min_length=2, max_length=2000)
    selected_page_id: str | None = None
    selected_element_ids: list[str] = Field(default_factory=list)
    apply: bool = True


class StudioValidationIssue(BaseModel):
    page_id: str
    page_title: str
    element_id: str | None = None
    severity: Literal["warning", "error"]
    code: str
    message: str
    suggestion: str = ""


class StudioValidationOut(BaseModel):
    is_valid: bool
    issue_count: int
    issues: list[StudioValidationIssue]


class StudioTemplateCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    category: str = Field(default="custom", max_length=60)
    description: str = Field(default="", max_length=400)
    page_data: dict[str, Any]


class StudioTemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    category: str
    description: str
    page_data: dict[str, Any]
    is_system: bool


class StudioRevisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    newsletter_id: str
    version: int
    summary: str
    created_at: datetime


class StudioExportJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    newsletter_id: str
    status: str
    progress: int
    pdf_url: str | None = None
    error_message: str | None = None
    page_count: int
    created_at: datetime
    completed_at: datetime | None = None


class StudioEditionSummaryOut(BaseModel):
    id: str
    title: str
    academic_year: str
    department: str | None = None
    theme: str
    status: str
    schema_version: int
    doc_version: int
    page_count: int
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class StudioEditionOut(BaseModel):
    id: str
    title: str
    subtitle: str
    academic_year: str
    department: str | None = None
    theme: str
    status: str
    schema_version: int
    doc_version: int
    document: StudioDocument
    published_snapshot: dict[str, Any] | None = None
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class StudioAiAssistOut(BaseModel):
    assistant_message: str
    operations: list[dict[str, Any]]
    applied: bool
    edition: StudioEditionOut
    validation: StudioValidationOut

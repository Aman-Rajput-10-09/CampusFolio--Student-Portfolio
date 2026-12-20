import uuid

from app.schemas.studio import (
    ElementStyle,
    PageBackground,
    Position,
    Size,
    StudioElement,
    StudioPage,
    StudioTheme,
)

THEMES: dict[str, StudioTheme] = {
    "campus": StudioTheme(
        name="Campus Print", key="campus", primary_color="#193BA2", secondary_color="#D83C24",
        background_color="#FFF8E9", surface_color="#F0EADA", text_color="#142346",
        muted_text_color="#434D65", heading_font="Georgia", body_font="Arial",
    ),
    "uiet_dark": StudioTheme(
        name="UIET Dark",
        key="uiet_dark",
        primary_color="#C9F0F3",
        secondary_color="#60BCE8",
        background_color="#141618",
        surface_color="#1C2228",
        text_color="#FFFFFF",
        muted_text_color="#C8D1D9",
        heading_font="Plus Jakarta Sans",
        body_font="Inter",
    ),
    "editorial_navy": StudioTheme(
        name="Editorial Navy & Gold",
        key="editorial_navy",
        primary_color="#D4AF37",
        secondary_color="#3B82F6",
        background_color="#14213D",
        surface_color="#1E2F54",
        text_color="#FFFFFF",
        muted_text_color="#DCE3EE",
        heading_font="Playfair Display",
        body_font="Inter",
    ),
    "modern_slate": StudioTheme(
        name="Modern Slate",
        key="modern_slate",
        primary_color="#A5B4FC",
        secondary_color="#6366F1",
        background_color="#0F172A",
        surface_color="#1E293B",
        text_color="#FFFFFF",
        muted_text_color="#CBD5E1",
        heading_font="Plus Jakarta Sans",
        body_font="Inter",
    ),
    "classic_forest": StudioTheme(
        name="Classic Forest & Gold",
        key="classic_forest",
        primary_color="#EAB308",
        secondary_color="#34D399",
        background_color="#11281E",
        surface_color="#18392B",
        text_color="#FFFFFF",
        muted_text_color="#D1FAE5",
        heading_font="Playfair Display",
        body_font="Inter",
    ),
    "clean_ivory": StudioTheme(
        name="Clean Ivory Magazine",
        key="clean_ivory",
        primary_color="#14213D",
        secondary_color="#C2410C",
        background_color="#FAF8F4",
        surface_color="#FFFFFF",
        text_color="#0F172A",
        muted_text_color="#475569",
        heading_font="Playfair Display",
        body_font="Inter",
    ),
}


def get_theme(key: str | None) -> StudioTheme:
    if not key:
        return THEMES["uiet_dark"].model_copy(deep=True)
    return THEMES.get(key, THEMES["uiet_dark"]).model_copy(deep=True)


def _uid() -> str:
    return str(uuid.uuid4())


def _footer_el(theme: StudioTheme, dept: str = "Information Technology") -> list[StudioElement]:
    return [
        StudioElement(
            id=_uid(),
            type="divider",
            position=Position(x=0.06, y=0.935),
            size=Size(width=0.88, height=0.003),
            style=ElementStyle(background_color=theme.muted_text_color, opacity=0.35),
            z_index=5,
        ),
        StudioElement(
            id=_uid(),
            type="footer",
            position=Position(x=0.06, y=0.945),
            size=Size(width=0.72, height=0.03),
            content=f"Department of {dept} • UIET, Panjab University",
            style=ElementStyle(
                font_family=theme.body_font,
                font_size=8.5,
                color=theme.muted_text_color,
            ),
            z_index=5,
        ),
        StudioElement(
            id=_uid(),
            type="page_number",
            position=Position(x=0.84, y=0.945),
            size=Size(width=0.1, height=0.03),
            content="01",
            style=ElementStyle(
                font_family=theme.heading_font,
                font_size=9.5,
                font_weight=700,
                text_align="right",
                color=theme.primary_color,
            ),
            z_index=5,
        ),
    ]


def campus_cover(title, year, department, subtitle, theme):
    page = StudioPage(title="Cover Page", template_key="cover", show_in_toc=False,
                      background=PageBackground(color=theme.background_color))

    def place(kind, x, y, w, h, text="", size=11, color=None, fill="transparent", weight=700):
        page.elements.append(StudioElement(
            type=kind, position=Position(x=x/794, y=y/1123), size=Size(width=w/794, height=h/1123),
            content=text, z_index=0 if kind == "shape" else 2,
            style=ElementStyle(font_family=theme.heading_font if kind == "heading" else theme.body_font,
                               font_size=size, font_weight=weight, line_height=1.05,
                               color=color or theme.text_color, background_color=fill, object_fit="contain"
                               if "logo" in text else "cover")))

    place("image", 42, 30, 88, 75, "/assets/uiet-logo.png")
    place("text", 152, 42, 590, 21, "UIET     /     PANJAB UNIVERSITY     /     CHANDIGARH", 11, theme.primary_color)
    place("text", 152, 72, 590, 37, department.upper(), 10 if len(department) < 65 else 8)
    place("shape", 44, 116, 706, 4, fill=theme.secondary_color)
    place("heading", 39, 145, 718, 228, title, min(62, max(18, 370 / max(1, len(title)) ** 0.6)), theme.primary_color)
    place("image", 0, 385, 794, 530, "/assets/campus-print.png")
    place("shape", 0, 915, 794, 208, fill=theme.primary_color)
    place("text", 44, 948, 705, 48, "ANNUAL EDITION     /     " + year, 16 if len(year) < 16 else 12, theme.background_color)
    place("text", 44, 1010, 705, 95, subtitle or "Department of " + department,
          13 if len(subtitle) < 180 else 9, theme.background_color, weight=400)
    return page


def build_cover_page(
    title: str,
    academic_year: str,
    department: str,
    subtitle: str,
    theme: StudioTheme,
) -> StudioPage:
    if theme.key == "campus":
        return campus_cover(title, academic_year, department, subtitle, theme)
    return StudioPage(
        id=_uid(),
        title="Cover Page",
        template_key="cover",
        show_in_toc=False,
        page_number=0,
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            # Decorative top-right sweeping circle
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=0.42, y=-0.12),
                size=Size(width=0.76, height=0.52),
                style=ElementStyle(
                    background_color=theme.secondary_color,
                    border_radius=999,
                    opacity=0.9,
                ),
                z_index=0,
            ),
            # Bottom-right accent circle
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=0.72, y=0.86),
                size=Size(width=0.4, height=0.25),
                style=ElementStyle(
                    background_color=theme.primary_color,
                    border_radius=999,
                    opacity=0.85,
                ),
                z_index=0,
            ),
            # PU Seal top-right
            StudioElement(
                id=_uid(),
                type="image",
                position=Position(x=0.78, y=0.04),
                size=Size(width=0.15, height=0.105),
                content="/assets/pu-seal.png",
                meta={"alt": "Panjab University Seal"},
                style=ElementStyle(
                    background_color="#FFFFFF",
                    border_radius=999,
                    object_fit="contain",
                    padding=4,
                ),
                z_index=2,
            ),
            # UIET Emblem centered
            StudioElement(
                id=_uid(),
                type="image",
                position=Position(x=0.27, y=0.18),
                size=Size(width=0.46, height=0.31),
                content="/assets/uiet-logo.png",
                meta={"alt": "UIET Panjab University Emblem"},
                style=ElementStyle(object_fit="contain"),
                z_index=2,
            ),
            # Edition pill
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.24, y=0.505),
                size=Size(width=0.52, height=0.036),
                content=f"DEPARTMENT OF {department.upper()}",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=8.5,
                    font_weight=700,
                    text_align="center",
                    color=theme.primary_color,
                    background_color="rgba(0,0,0,0.45)",
                    border_width=1,
                    border_color=theme.primary_color,
                    border_radius=999,
                    padding=4,
                    letter_spacing=1.5,
                ),
                z_index=3,
            ),
            # Main Title
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.58),
                size=Size(width=0.84, height=0.15),
                content=title,
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=40,
                    font_weight=800,
                    color=theme.text_color,
                    line_height=1.06,
                ),
                z_index=3,
            ),
            # Academic Year line
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.07, y=0.735),
                size=Size(width=0.7, height=0.045),
                content=f"Academic Year : {academic_year}",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=18,
                    font_weight=700,
                    color=theme.primary_color,
                ),
                z_index=3,
            ),
            # Subtitle
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.07, y=0.79),
                size=Size(width=0.66, height=0.065),
                content=subtitle
                or "Annual publication showcasing student research, innovation, placements, and campus life.",
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10,
                    color=theme.muted_text_color,
                    line_height=1.5,
                ),
                z_index=3,
            ),
            # Contact footer
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.07, y=0.885),
                size=Size(width=0.6, height=0.06),
                content="iteditorialuiet@gmail.com\n@iteditorial_uiet\nUIET, Panjab University, Sector 25, Chandigarh",
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=8.5,
                    color=theme.muted_text_color,
                    line_height=1.55,
                ),
                z_index=3,
            ),
        ],
    )


def build_toc_page(theme: StudioTheme) -> StudioPage:
    return StudioPage(
        id=_uid(),
        title="Contents",
        template_key="toc",
        show_in_toc=False,
        page_number=0,
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=0.58, y=0.14),
                size=Size(width=0.65, height=0.52),
                style=ElementStyle(
                    background_color=theme.surface_color,
                    border_radius=999,
                    opacity=0.65,
                ),
                z_index=0,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.07, y=0.06),
                size=Size(width=0.86, height=0.08),
                content="Contents.",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=36,
                    font_weight=800,
                    color=theme.primary_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="toc",
                position=Position(x=0.07, y=0.16),
                size=Size(width=0.86, height=0.72),
                content="",
                meta={"entries": []},
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=11,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
        ],
    )


def build_about_page(theme: StudioTheme, dept: str = "Information Technology") -> StudioPage:
    return StudioPage(
        id=_uid(),
        title=f"About {dept}",
        template_key="about_department",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=0.04, y=0.0),
                size=Size(width=0.022, height=0.92),
                style=ElementStyle(background_color=theme.text_color),
                z_index=1,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.09, y=0.055),
                size=Size(width=0.32, height=0.07),
                content="ABOUT",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=32,
                    font_weight=800,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.38, y=0.055),
                size=Size(width=0.56, height=0.07),
                content=dept[:14].upper(),
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=26,
                    font_weight=800,
                    color=theme.background_color,
                    background_color=theme.primary_color,
                    text_align="center",
                    padding=8,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="divider",
                position=Position(x=0.09, y=0.145),
                size=Size(width=0.85, height=0.005),
                style=ElementStyle(background_color=theme.text_color),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.09, y=0.175),
                size=Size(width=0.4, height=0.22),
                content="VISION\nTo develop engineers who work professionally and creatively for the advancement of technology and the betterment of society.",
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10.5,
                    color=theme.muted_text_color,
                    line_height=1.6,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="divider",
                position=Position(x=0.51, y=0.175),
                size=Size(width=0.003, height=0.2),
                style=ElementStyle(background_color=theme.text_color, opacity=0.7),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.535, y=0.175),
                size=Size(width=0.4, height=0.22),
                content="FOSTERING ALL-ROUND GROWTH\nProviding a collaborative academic ecosystem for research publications, open source, hackathons, startups, and leadership.",
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10.5,
                    color=theme.muted_text_color,
                    line_height=1.6,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.09, y=0.44),
                size=Size(width=0.48, height=0.2),
                content="MISSION\n• Impart quality education with modern labs and research mentors.\n• Encourage hands-on product development and industry partnerships.\n• Nurture ethical values, transparency, and lifelong learning.",
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10.5,
                    color=theme.muted_text_color,
                    line_height=1.7,
                    background_color=theme.surface_color,
                    border_width=1,
                    border_color=theme.primary_color,
                    border_radius=10,
                    padding=14,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.6, y=0.44),
                size=Size(width=0.34, height=0.26),
                content="CULTIVATING\nINNOVATION\nAND\nRESILIENCE",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=20,
                    font_weight=800,
                    color=theme.background_color,
                    background_color="#FFFFFF",
                    padding=18,
                    line_height=1.35,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.09, y=0.73),
                size=Size(width=0.85, height=0.14),
                content="UIET, Panjab University, Chandigarh — Recognized as a premier engineering institute empowering students to solve real-world challenges through technology.",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=12,
                    font_weight=600,
                    color=theme.primary_color,
                    line_height=1.55,
                ),
                z_index=2,
            ),
            *_footer_el(theme, dept),
        ],
    )


def build_hod_message_page(
    theme: StudioTheme,
    dept: str = "Information Technology",
    author: str = "Prof. Dr. Amandeep Verma",
    avatar_url: str = "",
    message: str = "",
) -> StudioPage:
    return StudioPage(
        id=_uid(),
        title="From the Desk of the HOD",
        template_key="hod_message",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=0.04, y=0.0),
                size=Size(width=0.02, height=0.92),
                style=ElementStyle(background_color=theme.text_color),
                z_index=1,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.09, y=0.07),
                size=Size(width=0.5, height=0.03),
                content="LEADERSHIP MESSAGE",
                style=ElementStyle(
                    font_size=9,
                    font_weight=700,
                    color=theme.primary_color,
                    letter_spacing=2,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.09, y=0.105),
                size=Size(width=0.84, height=0.1),
                content="From the Desk of the Head of Department",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=26,
                    font_weight=800,
                    color=theme.text_color,
                    line_height=1.18,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="image",
                position=Position(x=0.09, y=0.24),
                size=Size(width=0.18, height=0.13),
                content=avatar_url or "/assets/uiet-logo.png",
                style=ElementStyle(
                    border_width=2,
                    border_color=theme.primary_color,
                    border_radius=999,
                    object_fit="cover",
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.3, y=0.265),
                size=Size(width=0.6, height=0.05),
                content=author,
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=18,
                    font_weight=700,
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.3, y=0.315),
                size=Size(width=0.6, height=0.04),
                content=f"Head of Department, {dept}",
                style=ElementStyle(font_size=10, color=theme.primary_color, font_weight=600),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.09, y=0.415),
                size=Size(width=0.84, height=0.42),
                content=message
                or (
                    "\"It gives me immense pride to present this edition of our annual newsletter. "
                    "Our students continue to prove that they are not just consumers of technology, "
                    "but creators of impactful solutions.\n\n"
                    "This publication documents our department's technical milestones, research "
                    "breakthroughs, hackathon victories, placements, and collaborative campus spirit. "
                    "May it inspire every reader to keep pushing the boundaries of excellence.\""
                ),
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=12,
                    font_style="italic",
                    color=theme.muted_text_color,
                    background_color=theme.surface_color,
                    border_width=1,
                    border_color=theme.primary_color,
                    border_radius=12,
                    padding=22,
                    line_height=1.75,
                ),
                z_index=2,
            ),
            *_footer_el(theme, dept),
        ],
    )


def build_blank_page(theme: StudioTheme, title: str = "Blank Page") -> StudioPage:
    return StudioPage(
        id=_uid(),
        title=title,
        template_key="blank",
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[*_footer_el(theme)],
    )


def build_back_cover_page(
    theme: StudioTheme,
    title: str = "I.T. Annual Newsletter",
    academic_year: str = "2026-27",
) -> StudioPage:
    return StudioPage(
        id=_uid(),
        title="Back Cover",
        template_key="back_cover",
        show_in_toc=False,
        background=PageBackground(type="solid", color=theme.background_color),
        elements=[
            StudioElement(
                id=_uid(),
                type="shape",
                position=Position(x=-0.12, y=0.68),
                size=Size(width=0.55, height=0.42),
                style=ElementStyle(
                    background_color=theme.secondary_color,
                    border_radius=999,
                    opacity=0.25,
                ),
                z_index=0,
            ),
            StudioElement(
                id=_uid(),
                type="image",
                position=Position(x=0.33, y=0.22),
                size=Size(width=0.34, height=0.24),
                content="/assets/uiet-logo.png",
                style=ElementStyle(object_fit="contain"),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="heading",
                position=Position(x=0.1, y=0.5),
                size=Size(width=0.8, height=0.07),
                content="Call for Contributions",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=28,
                    font_weight=800,
                    text_align="center",
                    color=theme.text_color,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.14, y=0.585),
                size=Size(width=0.72, height=0.12),
                content=(
                    f"Share achievements, research, and event stories for the next edition of {title} ({academic_year}).\n\n"
                    "iteditorialuiet@gmail.com  •  @iteditorial_uiet"
                ),
                style=ElementStyle(
                    font_family=theme.body_font,
                    font_size=10.5,
                    text_align="center",
                    color=theme.muted_text_color,
                    line_height=1.7,
                ),
                z_index=2,
            ),
            StudioElement(
                id=_uid(),
                type="text",
                position=Position(x=0.15, y=0.76),
                size=Size(width=0.7, height=0.06),
                content="Technology evolves, and so do we.",
                style=ElementStyle(
                    font_family=theme.heading_font,
                    font_size=14,
                    font_weight=700,
                    font_style="italic",
                    text_align="center",
                    color=theme.primary_color,
                ),
                z_index=2,
            ),
        ],
    )


def get_system_templates() -> list[dict]:
    """Return 15 reusable UIET-inspired editable A4 page templates."""
    theme = get_theme("uiet_dark")
    dept = "Information Technology"

    def _chart_page(title: str, kind: str) -> StudioPage:
        return StudioPage(
            id=_uid(),
            title=title,
            template_key=kind,
            background=PageBackground(type="solid", color=theme.background_color),
            elements=[
                StudioElement(
                    id=_uid(),
                    type="heading",
                    position=Position(x=0.07, y=0.05),
                    size=Size(width=0.86, height=0.065),
                    content=title,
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
                    position=Position(x=0.07, y=0.13),
                    size=Size(width=0.20, height=0.12),
                    content="Highest Package",
                    meta={"value": "44.0 LPA", "caption": "On-Campus Record"},
                    style=ElementStyle(
                        background_color=theme.surface_color,
                        color=theme.primary_color,
                        border_radius=12,
                        padding=10,
                    ),
                    z_index=2,
                ),
                StudioElement(
                    id=_uid(),
                    type="statistics_card",
                    position=Position(x=0.29, y=0.13),
                    size=Size(width=0.20, height=0.12),
                    content="Average Package",
                    meta={"value": "12.6 LPA", "caption": "All placed offers"},
                    style=ElementStyle(
                        background_color=theme.surface_color,
                        color=theme.secondary_color,
                        border_radius=12,
                        padding=10,
                    ),
                    z_index=2,
                ),
                StudioElement(
                    id=_uid(),
                    type="statistics_card",
                    position=Position(x=0.51, y=0.13),
                    size=Size(width=0.20, height=0.12),
                    content="Students Placed",
                    meta={"value": "85%", "caption": "102 of 120 eligible"},
                    style=ElementStyle(
                        background_color=theme.surface_color,
                        color="#34D399",
                        border_radius=12,
                        padding=10,
                    ),
                    z_index=2,
                ),
                StudioElement(
                    id=_uid(),
                    type="statistics_card",
                    position=Position(x=0.73, y=0.13),
                    size=Size(width=0.20, height=0.12),
                    content="Total Offers",
                    meta={"value": "134", "caption": "48 recruiters"},
                    style=ElementStyle(
                        background_color=theme.surface_color,
                        color="#FBBF24",
                        border_radius=12,
                        padding=10,
                    ),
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
                        "rows": [
                            {"label": "2020-21", "on_campus": 28, "off_campus": 36, "average": 7.4},
                            {"label": "2021-22", "on_campus": 31, "off_campus": 50, "average": 8.2},
                            {"label": "2022-23", "on_campus": 38, "off_campus": 50, "average": 9.1},
                            {"label": "2023-24", "on_campus": 27, "off_campus": 45, "average": 9.8},
                            {"label": "2024-25", "on_campus": 34, "off_campus": 48, "average": 11.2},
                            {"label": "2025-26", "on_campus": 44, "off_campus": 52, "average": 12.6},
                        ],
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
                    type="pie_chart",
                    position=Position(x=0.07, y=0.61),
                    size=Size(width=0.415, height=0.285),
                    content="Total Placed (Male vs Female)",
                    meta={
                        "rows": [
                            {"name": "Male Placed", "value": 72},
                            {"name": "Female Placed", "value": 30},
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
                StudioElement(
                    id=_uid(),
                    type="donut_chart",
                    position=Position(x=0.515, y=0.61),
                    size=Size(width=0.415, height=0.285),
                    content="Total Offers (Male vs Female)",
                    meta={
                        "rows": [
                            {"name": "Male Offers", "value": 94},
                            {"name": "Female Offers", "value": 40},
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

    def _simple_editorial(name: str, key: str, heading: str, body: str, el_type: str = "text") -> StudioPage:
        return StudioPage(
            id=_uid(),
            title=name,
            template_key=key,
            background=PageBackground(type="solid", color=theme.background_color),
            elements=[
                StudioElement(
                    id=_uid(),
                    type="heading",
                    position=Position(x=0.07, y=0.06),
                    size=Size(width=0.86, height=0.07),
                    content=heading,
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
                    position=Position(x=0.07, y=0.14),
                    size=Size(width=0.22, height=0.005),
                    style=ElementStyle(background_color=theme.primary_color),
                    z_index=2,
                ),
                StudioElement(
                    id=_uid(),
                    type=el_type,  # type: ignore[arg-type]
                    position=Position(x=0.07, y=0.18),
                    size=Size(width=0.86, height=0.7),
                    content=body,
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
                *_footer_el(theme, dept),
            ],
        )

    return [
        {
            "id": "tpl-cover",
            "name": "Annual Newsletter Cover",
            "category": "cover",
            "description": "UIET-style dark cover with crest, PU seal, sweep shapes & bold typography.",
            "is_system": True,
            "page_data": build_cover_page("I.T. Annual Newsletter", "2026-27", dept, "", theme).model_dump(),
        },
        {
            "id": "tpl-toc",
            "name": "Table of Contents",
            "category": "toc",
            "description": "Auto-numbered multi-column Contents page.",
            "is_system": True,
            "page_data": build_toc_page(theme).model_dump(),
        },
        {
            "id": "tpl-about",
            "name": "About Department",
            "category": "about",
            "description": "Signature left vertical bar, highlight box, Vision & Mission layout.",
            "is_system": True,
            "page_data": build_about_page(theme, dept).model_dump(),
        },
        {
            "id": "tpl-hod",
            "name": "HOD / Director Message",
            "category": "message",
            "description": "Executive leadership message with portrait circle and quote card.",
            "is_system": True,
            "page_data": build_hod_message_page(theme, dept).model_dump(),
        },
        {
            "id": "tpl-committee",
            "name": "Editorial Committee",
            "category": "editorial",
            "description": "INSPIRE | INFORM | IMPACT editorial board showcase.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Editorial Committee",
                "editorial_committee",
                "The Editorial Committee",
                "INSPIRE  |  INFORM  |  IMPACT\n\nAdd editorial team leads, designers, photographers, and faculty coordinators here.",
            ).model_dump(),
        },
        {
            "id": "tpl-faculty",
            "name": "Faculty Directory",
            "category": "faculty",
            "description": "Structured faculty roster grouped by designation.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Faculty Directory",
                "faculty_directory",
                "Faculty",
                "Click AI Assistant and say \"Add faculty directory\" to populate live faculty profiles from PostgreSQL.",
            ).model_dump(),
        },
        {
            "id": "tpl-publication",
            "name": "Student Research Publication",
            "category": "research",
            "description": "Two-column publication layout with metadata, avatar & abstract.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Student Publication",
                "student_publication",
                "Student Publication",
                "Paper Title\nCo-Authored By • Journal / Conference • Publisher • Year\n\nPaste or AI-generate the abstract here.",
                el_type="research_publication_card",
            ).model_dump(),
        },
        {
            "id": "tpl-spotlight",
            "name": "Student Spotlight",
            "category": "student",
            "description": "Featured achiever hero layout with avatar and highlights.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Student Spotlight",
                "student_spotlight",
                "Student Spotlight",
                "Feature your top overall student here with avatar, project, and key recognition.",
                el_type="student_profile_card",
            ).model_dump(),
        },
        {
            "id": "tpl-achievements",
            "name": "Academic & Hackathon Winners",
            "category": "achievements",
            "description": "Curricular achievements, open source, GATE, and hackathon awards.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Curricular Achievements",
                "academic_achievements",
                "Curricular Achievements",
                "Highlight top ranked students based on projects, hackathons, publications, and internships.",
                el_type="achievement_card",
            ).model_dump(),
        },
        {
            "id": "tpl-startup",
            "name": "Startup Showcase",
            "category": "startup",
            "description": "From classroom to Industry 4.0 founder story layout.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Startup Showcase",
                "startup_showcase",
                "Startup Spotlight",
                "Tell the story of a student-led startup, co-founders, traction, and expos.",
                el_type="project_showcase",
            ).model_dump(),
        },
        {
            "id": "tpl-capstone",
            "name": "Capstone Project",
            "category": "projects",
            "description": "Funded team project showcase with roles and impact.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Capstone Project",
                "capstone_projects",
                "Capstone Project",
                "Highlight the project title, team members, funding agency, and real-world impact.",
                el_type="project_showcase",
            ).model_dump(),
        },
        {
            "id": "tpl-placements",
            "name": "Placement Statistics",
            "category": "charts",
            "description": "Vector Bar Chart, Donut Chart & KPI package cards.",
            "is_system": True,
            "page_data": _chart_page("Placement Statistics", "placement_stats").model_dump(),
        },
        {
            "id": "tpl-gallery",
            "name": "Event Photo Collage",
            "category": "events",
            "description": "Flexible photo gallery layout for fests like GOONJ, GYC, S.F.D.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Event Highlights",
                "event_collage",
                "Event Highlights",
                "Upload event photographs from the Media Library and drag them directly onto this canvas.",
                el_type="image_gallery",
            ).model_dump(),
        },
        {
            "id": "tpl-timeline",
            "name": "Department Timeline",
            "category": "timeline",
            "description": "Chronological milestone timeline for the academic year.",
            "is_system": True,
            "page_data": _simple_editorial(
                "Year Timeline",
                "timeline",
                "Year in Review — Timeline",
                "Aug 2026 — Orientation & Coding Sprint\nNov 2026 — Software Freedom Day\nFeb 2027 — Global Youth Conclave\nMar 2027 — GOONJ Annual Fest",
                el_type="timeline",
            ).model_dump(),
        },
        {
            "id": "tpl-back",
            "name": "Back Cover & Credits",
            "category": "back_cover",
            "description": "Clean closing page with UIET emblem & call for contributions.",
            "is_system": True,
            "page_data": build_back_cover_page(theme).model_dump(),
        },
        {
            "id": "tpl-blank",
            "name": "Blank A4 Canvas",
            "category": "blank",
            "description": "Empty A4 canvas with subtle footer ready for freeform design.",
            "is_system": True,
            "page_data": build_blank_page(theme).model_dump(),
        },
    ]

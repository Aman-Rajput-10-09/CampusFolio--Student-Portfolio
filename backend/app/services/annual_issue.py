"""Section-first annual editions. Collect candidates before applying editorial approval."""
import hashlib
import json
import re
import textwrap
from collections import defaultdict

from app.schemas.studio import StudioElement, StudioPage, StudioTheme
from app.services.image_storage import is_cloud_image
from app.services.section_catalog import CATALOG
from app.services.studio_templates import _footer_el
from app.services.newsletter_evidence import internship_evidence, is_internship, project_links, shortlist

# Prefer explicit categories. A generic award title can still identify a programme.
TOPICS = [
    ("Doctoral milestones", r"ph\.?\s?d|doctorate|doctoral|viva voce"),
    ("Master’s research", r"m\.?\s?tech|m\.e\.|master(?:[’']?s)?|postgraduate"),
    ("Startups", r"start ?ups?|entrepreneurship|co ?founder|founder|incubation|incubator|venture"),
    ("Clubs & societies", r"clubs?|societ(?:y|ies)|student chapter|student council"),
    ("Workshops & seminars", r"workshops?|seminars?|symposium|webinars?|guest lecture|bootcamp"),
    ("Scholarships & fellowships", r"scholarships?|fellowships?|grants?"),
    ("Alumni", r"alumni|alumnus|alumna"),
    ("GSoC & open source", r"gsoc|google summer of code|open source|outreachy"),
    ("Patents & inventions", r"patents?|intellectual property"),
    ("Internships", r"interns?|internships?|trainee"),
    ("Research & publications", r"thesis|dissertation|research|papers?|publications?|conference|journal"),
    ("Hackathons & contests", r"hackathons?|competitions?|olympiad|coding contest"),
    ("Arts & culture", r"arts?|music|dance|cultural|theatre|photography|poetry"),
    ("Sports", r"sports?|athletics|cricket|football|badminton"),
    ("Community & leadership", r"outreach|volunteer(?:ing)?|leadership|community|nss|ncc"),
    ("Certifications", r"certifications?|certificates?"),
]


CAMPUS_ART = {
    "Doctoral milestones": "/assets/research-print.png",
    "Startups": "/assets/startups-print.png",
    "Clubs & societies": "/assets/clubs-print.png",
}

ACHIEVEMENT_SECTIONS = [name for name, _ in TOPICS] + ["Awards & distinctions"]


def review_version(sections):
    """Detect portfolio changes between editorial review and draft creation."""
    return hashlib.sha256(json.dumps(sections, sort_keys=True).encode()).hexdigest()


def topic(record, programme=None):
    if is_internship(record):
        return "Internships"
    if re.search(r"\b(?:thesis|dissertation|viva)\b", record["title"], re.I):
        if programme in ("M.Tech", "M.E."):
            return "Master’s research"
        if programme == "PhD":
            return "Doctoral milestones"
    for value in (record.get("category"), record["title"]):
        normalized = re.sub("[-_]+", " ", (value or "").casefold())
        for section, pattern in TOPICS:
            if re.search(rf"\b(?:{pattern})\b", normalized):
                return section
    return "Awards & distinctions"


def join(*parts):
    return "  ·  ".join(str(p).strip() for p in parts if p and str(p).strip())


def collect_stories(students, faculty, ranks=3, contributions=(), featured=(), assignments=None, submissions=()):
    sections = defaultdict(list)
    cohorts = defaultdict(list)
    featured = set(featured)
    assignments = assignments or {}

    def add(section, title, credit, body, key, photo=None, **review):
        sections[section].append(dict(title=title, credit=credit, body=body, key=key,
                                      photo=photo, featured=key in featured, **review))

    for person in sorted(faculty, key=lambda f: (f["full_name"].casefold(), f["faculty_id"])):
        add("Faculty", person["full_name"], join(person["designation"], person["department"]),
            person["specialization"], "faculty:" + person["faculty_id"], person["avatar_url"])
    for student in sorted(students, key=lambda s: (s["full_name"].casefold(), s["student_id"])):
        name, year = student["full_name"], student["year_of_study"]
        programme = student.get("programme")
        year_label = join(programme, f"Year {year}")
        credit = join(name, year_label)
        if student["cgpa"] is not None:
            cohorts[student["department"].strip().casefold(), programme or "", year].append(student)
        add("Student directory", name, join(student["department"], year_label),
            join(student["headline"], ", ".join(student["skills"])),
            "student:" + student["student_id"], student["avatar_url"])
        for project in sorted(student["projects"], key=lambda p: (p["title"], p["id"])):
            links = project_links(project)
            if not links:
                continue
            signals = list(links)
            if len(set(project["description"].lower().split())) >= 12:
                signals.append("Detailed description")
            add("Project showcase", project["title"], credit,
                join(project["description"], ", ".join(project["tech_stack"])),
                "project:" + project["id"], student["avatar_url"],
                owner=student["student_id"], links=links, signals=signals, requires_approval=True)
        for award in sorted(student["achievements"], key=lambda a: (a["title"], a["id"])):
            key = "achievement:" + award["id"]
            section = assignments.get(key) or topic(award, programme)
            gated = section == "Internships" or is_internship(award)
            evidence = internship_evidence(award) if gated else {}
            add(section, award["title"], join(credit, award["issuer"], award["achieved_on"]),
                award["description"], key, (None if gated else award["image_url"]) or student["avatar_url"],
                owner=student["student_id"], requires_approval=gated, **evidence)

    for (_, programme, year), group in sorted(cohorts.items()):
        ordered = sorted(group, key=lambda s: -s["cgpa"])
        cutoff = ordered[min(len(group), ranks) - 1]["cgpa"] if ranks else None
        for student in ordered:
            if cutoff is None or student["cgpa"] < cutoff:
                break
            add("Academic honours", student["full_name"], join(student["department"], programme, f"Year {year}"),
                f'CGPA {student["cgpa"]:.2f} / 10', "academic:" + student["student_id"], student["avatar_url"])

    for entry in submissions:
        add(entry.section, entry.title, entry.credit, entry.body, f"submission:{entry.id}",
            details=entry.details, revision=entry.version)
    for i, entry in enumerate(contributions):
        add(entry.section, entry.title, entry.credit, entry.body, f"editor:{i}", entry.photo, details=entry.details)

    order = ["Editorial", "Faculty", "Faculty research", "Doctoral milestones", "Academic honours",
             "Project showcase", *ACHIEVEMENT_SECTIONS,
             "Campus life", "Placements", "Student directory"]
    order[-1:-1] = [section for section in sections if section not in order]
    shortlist(sections.get("Project showcase", []), 5)
    shortlist(sections.get("Internships", []), 3)
    for stories in sections.values():
        stories.sort(key=lambda item: not item["featured"])
    return {name: sections[name] for name in dict.fromkeys(order) if name in sections}


def lines(value, width):
    return textwrap.wrap(" ".join(value.split()), width=width, break_on_hyphens=False)


def story_pages(theme: StudioTheme, department: str, year: str, sections: dict) -> list[StudioPage]:
    """Budget in CSS pixels on a 794 × 1123 A4 canvas. Continue long stories."""
    pages = []
    for number, (section, items) in enumerate(((k, v) for k, v in sections.items() if v), 1):
        layout = CATALOG.get(section, {}).get("layout", "feature")
        compact = section in {"Faculty", "Student directory", "Academic honours"}
        campus = theme.key == "campus"
        accent = theme.primary_color
        if campus:
            accent = ["#193BA2", "#AE3024", "#00675C", "#6A3487"][number % 4]
        part = 0
        bottom = 1030

        def block(kind, x, y, width, height, content="", size=10, color=None, weight=400,
                  fill="transparent", meta=None):
            page.elements.append(StudioElement(
                type=kind, position=dict(x=x/794, y=y/1123), size=dict(width=width/794, height=height/1123),
                content=content, meta=meta or {}, z_index=1 if kind in ("shape", "divider") else 2,
                style=dict(font_family=theme.heading_font if weight >= 700 else theme.body_font,
                           font_size=size, font_weight=weight, color=color or theme.text_color,
                           line_height=1.32, background_color=fill, border_radius=8 if kind=="image" else 0)))

        for index, item in enumerate(items):
            photo = item["photo"]
            # Only embed known local or configured Cloudinary uploads.
            if photo and not (is_cloud_image(photo) or (
                re.fullmatch(r"/uploads/[\w./-]+", photo) and ".." not in photo
            )):
                photo = None
            banner = CAMPUS_ART.get(section) if campus and index == 0 else None
            lead = item["featured"] or (not compact and len(items) == 1)
            opener = campus and not compact and index == 0
            portrait = photo or compact
            x = 177 if portrait else 78
            title = lines(item["title"], (28 if portrait else 32) if lead else (37 if portrait else 44))
            credit = lines(item["credit"], 61 if portrait else 72)
            facts = [f"{name}  ·  {value}" for name, value in item.get("details", {}).items() if value]
            copy = "\n".join([*facts, item["body"]])
            body = []
            for paragraph in copy.splitlines():
                body.extend(lines(paragraph, 58 if portrait else 69))
            # Give short, standalone articles a full feature spread.
            feature_title = lines(item["title"], 19)
            feature_credit = lines(item["credit"], 54)
            feature_text = [line for part in copy.splitlines() for line in lines(part, 50)]
            feature = (len(items) == 1 and not compact and not photo and
                       len(feature_title) <= 3 and len(feature_credit) <= 2 and 1 <= len(feature_text) <= 14)
            if banner and len(items) == 1 and not photo and len(feature_text) <= 12 and len(feature_title) <= 3 and len(feature_credit) <= 2:
                photo = banner
            panorama = (photo and (item["key"].startswith("editor:") or photo == banner) and len(feature_title) <= 3
                        and len(feature_credit) <= 2 and len(feature_text) <= 12)
            continued = False
            while True:
                label = title if not continued else ["Continued"]
                heading = (37 if lead else 27) * len(label)
                byline = 19 * len(credit)
                room = max(1, (790 - heading - byline - 68)//21)
                paragraph, body = body[:room], body[room:]
                height = max(236 if lead else 128 if compact else 167, heading + byline + 21*len(paragraph) + 63)
                # Avoid leaving just one short story on a continuation page.
                rebalance = (campus and not compact and len(items) >= 5 and index == len(items)-2
                             and bottom > 700 and not continued)
                if panorama or rebalance or bottom + height > 1030:
                    part += 1
                    page = StudioPage(title=section if part == 1 else f"{section} ({part})",
                                      template_key="annual_section", background=dict(color=theme.background_color),
                                      elements=_footer_el(theme, department))
                    pages.append(page)
                    block("header", 56, 52, 660, 24, f"UIET    /    {year}      •      SECTION {number:02d}", 10, accent, 700)
                    block("divider", 56, 151, 680, 2, fill=theme.secondary_color)
                    block("heading", 54, 84, 690, 68, section, 27 if len(section) > 24 else 30, weight=800)
                    bottom = 172
                    if banner and not panorama and not continued and not feature and height <= 480:
                        block("image", 54, 172, 686, 332, banner)
                        bottom = 525
                if panorama:
                    bottom = 1030
                    block("image", 55, 182, 684, 334, photo)
                    block("heading", 55, 540, 685, 117, "\n".join(feature_title), 21, accent, 700,
                          meta={"source": item["key"], "section": section, "continued": False})
                    block("text", 56, 664, 680, 48, "\n".join(feature_credit), 11, theme.muted_text_color, 600)
                    block("text", 56, 722, 680, 306, "\n".join(feature_text), 12.5)
                    break
                if feature and layout in ("research", "event", "honours") and not banner:
                    source = {"source": item["key"], "section": section, "continued": False, "layout": layout}
                    if layout == "research":
                        block("shape", 54, 200, 12, 255, fill=accent)
                        block("heading", 92, 206, 635, 170, "\n".join(feature_title), 28, accent, 700, meta=source)
                        block("text", 94, 388, 630, 54, "\n".join(feature_credit), 11, theme.muted_text_color, 600)
                        block("shape", 54, 493, 686, 490, fill=theme.surface_color)
                    elif layout == "event":
                        block("shape", 0, 192, 794, 288, fill=accent)
                        block("heading", 56, 227, 680, 166, "\n".join(feature_title), 29, theme.background_color, 700, meta=source)
                        block("text", 56, 405, 680, 49, "\n".join(feature_credit), 11, theme.background_color, 600)
                        block("divider", 56, 492, 236, 10, fill=theme.secondary_color)
                    else:
                        block("shape", 54, 196, 686, 292, fill=theme.surface_color)
                        block("divider", 54, 196, 686, 10, fill=theme.secondary_color)
                        block("heading", 87, 225, 637, 162, "\n".join(feature_title), 28, accent, 700, meta=source)
                        block("text", 88, 405, 628, 52, "\n".join(feature_credit), 12, theme.muted_text_color, 600)
                    block("text", 87, 534, 627, 442, "\n".join(feature_text), 14, theme.text_color)
                    break
                if feature and campus:
                    block("shape", 0, 194, 794, 305, fill=accent)
                    block("shape", 0, 499, 220, 14, fill="#F6AE19")
                    block("heading", 54, 232, 665, 170, "\n".join(feature_title), 31,
                          theme.background_color, 700, meta={"source": item["key"], "section": section, "continued": False})
                    block("text", 56, 420, 680, 50, "\n".join(feature_credit), 12, theme.background_color, 600)
                    block("text", 90, 564, 625, 445, "\n".join(feature_text), 15, theme.text_color)
                    block("divider", 56, 570, 8, 66, fill=accent)
                    break
                if feature:
                    block("shape", 54, 197, 686, 292, fill=theme.primary_color)
                    block("heading", 90, 234, 612, 167, "\n".join(feature_title), 30,
                          theme.background_color, 800,
                          meta={"source": item["key"], "section": section, "continued": False})
                    block("text", 92, 412, 600, 52, "\n".join(feature_credit), 12, theme.background_color, 600)
                    block("divider", 56, 538, 5, 75, fill=theme.secondary_color)
                    block("text", 92, 533, 620, 456, "\n".join(feature_text), 15)
                    break
                y = bottom
                inverse = lead or (opener and not continued)
                block("shape", 54, y, 686, height, fill=accent if inverse else theme.surface_color)
                block("divider", 54, y, 4, height, fill=theme.secondary_color)
                if photo:
                    block("image", 77, y+21, 80, 80, photo)
                elif compact:
                    words = re.sub(r"^(?:(?:Dr|Prof)\.?\s+)+", "", item["title"], flags=re.I).split()
                    initials = "".join(word[0] for word in words[:2]).upper()
                    block("shape", 77, y+21, 78, 78, fill=theme.background_color)
                    block("text", 90, y+39, 62, 42, initials, 18, theme.primary_color, 700)
                block("heading", x, y+16, 720-x, heading, "\n".join(label), 19 if lead else 14, theme.background_color if inverse else accent, 700,
                      meta={"source": item["key"], "section": section, "continued": continued})
                block("text", x, y+20+heading, 720-x, byline, "\n".join(credit), 9.5, theme.background_color if inverse else theme.muted_text_color, 600)
                if paragraph:
                    block("text", x, y+33+heading+byline, 720-x, 21*len(paragraph), "\n".join(paragraph), 10.5, theme.background_color if inverse else theme.text_color)
                bottom += height + 16
                if not body:
                    break
                continued = True
    return pages


def section_templates(theme, department, year):
    """Editable examples for adding an optional page to an existing draft."""
    for name, spec in CATALOG.items():
        fields = spec["fields"]
        if not fields:
            continue
        item = dict(key="template", title="[Story headline]", credit=f"[{fields[0]}]",
                    details={field: "[Add detail]" for field in fields[1:]},
                    body="[Replace this text with the approved story.]", photo=None, featured=False)
        page = story_pages(theme, department, year, {name: [item]})[0]
        for element in page.elements:
            if element.meta.get("source") == "template":
                element.meta.pop("source")
        yield dict(id=f"section-{name}", name=name, category=spec["layout"],
                   description=" · ".join(fields), is_system=True, page_data=page.model_dump())

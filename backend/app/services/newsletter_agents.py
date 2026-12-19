import uuid
from collections import defaultdict
from typing import Any


def _new_page_id() -> str:
    return str(uuid.uuid4())


def compute_overall_score(student: dict[str, Any]) -> float:
    """Holistic academic score: projects, achievements, publications, internships, skills, and CGPA."""
    projects = student.get("projects") or []
    achievements = student.get("achievements") or []
    skills = student.get("skills") or []
    summary_text = f"{student.get('bio', '')} {student.get('resume_summary', '')} {student.get('headline', '')}".lower()

    # Core building blocks (projects & achievements outweigh raw CGPA)
    project_pts = len(projects) * 3.0
    achievement_pts = 0.0
    for ach in achievements:
        cat = (ach.get("category") or "").lower()
        if cat == "publication":
            achievement_pts += 4.5
        elif cat in ("hackathon", "competition"):
            achievement_pts += 3.8
        elif cat in ("certification", "open_source"):
            achievement_pts += 3.2
        else:
            achievement_pts += 3.0

    # Internship / real-world experience signals
    internship_bonus = 0.0
    for kw in ("intern", "internship", "founder", "co-founder", "published", "mentor", "lead", "air "):
        if kw in summary_text:
            internship_bonus += 1.0
    internship_bonus = min(3.5, internship_bonus)

    # Skills breadth + mild CGPA tie-breaker (not the dominant factor)
    skill_pts = min(len(skills), 8) * 0.25
    cgpa_pts = float(student.get("cgpa") or 0.0) * 0.35

    return round(project_pts + achievement_pts + internship_bonus + skill_pts + cgpa_pts, 2)


class DataChartAgent:
    """Aggregates cohort data into Recharts-ready pie & bar chart datasets."""

    @staticmethod
    def build_analytics(departments_payload: list[dict], all_students: list[dict]) -> dict[str, Any]:
        dept_pie = [
            {"name": d["name"], "value": d["student_count"]}
            for d in departments_payload
        ]
        dept_bar = [
            {
                "name": d["name"],
                "projects": d["project_count"],
                "honors": d["achievement_count"],
                "students": d["student_count"],
            }
            for d in departments_payload
        ]

        skill_counts: dict[str, int] = defaultdict(int)
        year_counts: dict[int, int] = defaultdict(int)
        cgpa_buckets = {"9.0+": 0, "8.0–8.99": 0, "7.0–7.99": 0, "<7.0": 0}
        for s in all_students:
            year_counts[int(s.get("year_of_study", 1))] += 1
            for sk in s.get("skills") or []:
                skill_counts[sk] += 1
            cg = s.get("cgpa")
            if cg is not None:
                if cg >= 9.0:
                    cgpa_buckets["9.0+"] += 1
                elif cg >= 8.0:
                    cgpa_buckets["8.0–8.99"] += 1
                elif cg >= 7.0:
                    cgpa_buckets["7.0–7.99"] += 1
                else:
                    cgpa_buckets["<7.0"] += 1

        skills_bar = [
            {"name": name, "count": count}
            for name, count in sorted(skill_counts.items(), key=lambda x: (-x[1], x[0]))[:8]
        ]
        cgpa_pie = [
            {"name": k, "value": v} for k, v in cgpa_buckets.items() if v > 0
        ]
        year_bar = [
            {"name": f"Year {yr}", "students": cnt}
            for yr, cnt in sorted(year_counts.items())
        ]

        return {
            "dept_pie": dept_pie,
            "dept_bar": dept_bar,
            "skills_bar": skills_bar,
            "cgpa_pie": cgpa_pie,
            "year_bar": year_bar,
        }


class PaginationAgent:
    """Packs content into A4 page budgets and auto-computes sequential numbering & TOC."""

    @staticmethod
    def recompute_toc_and_numbering(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
        inner_num = 1
        toc_entries: list[dict[str, Any]] = []
        toc_page: dict[str, Any] | None = None

        for idx, page in enumerate(pages):
            page["order"] = idx + 1
            ptype = page.get("type")
            if ptype == "cover":
                page["page_number"] = 0
                continue
            if ptype == "toc":
                page["page_number"] = 0
                toc_page = page
                continue
            if ptype == "back_cover":
                page["page_number"] = inner_num
                inner_num += 1
                continue

            page["page_number"] = inner_num
            toc_entries.append(
                {
                    "title": page.get("title") or ptype.replace("_", " ").title(),
                    "page": str(inner_num).zfill(2),
                    "type": ptype,
                }
            )
            inner_num += 1

        if toc_page is not None:
            toc_page.setdefault("data", {})
            toc_page["data"]["entries"] = toc_entries

        return pages

    @staticmethod
    def chunk_students_into_pages(
        departments_payload: list[dict],
        students_per_page: int = 2,
    ) -> list[dict[str, Any]]:
        per_page = max(1, min(6, int(students_per_page or 2)))
        pages: list[dict[str, Any]] = []
        for dept in departments_payload:
            students = dept["students"]
            total_chunks = max(1, (len(students) + per_page - 1) // per_page)
            for chunk_idx in range(total_chunks):
                start = chunk_idx * per_page
                subset = students[start : start + per_page]
                part_suffix = f" (Part {chunk_idx + 1})" if total_chunks > 1 else ""
                pages.append(
                    {
                        "id": _new_page_id(),
                        "type": "achievement_page",
                        "title": f"{dept['name']}{part_suffix}",
                        "data": {
                            "department": dept["name"],
                            "student_offset": start,
                            "students": subset,
                        },
                    }
                )
        return pages


class PlannerAgent:
    """Assembles the complete ordered page blueprint for a newsletter issue."""

    @staticmethod
    def build_pages(
        *,
        title: str,
        subtitle: str,
        academic_year: str,
        scope: str,
        department: str | None,
        editor_note: str,
        stats: dict[str, Any],
        spotlight: dict[str, Any] | None,
        departments_payload: list[dict],
        all_students: list[dict],
        students_per_page: int = 2,
        include_charts: bool = True,
        include_spotlight: bool = True,
        faculty_groups: list[dict] | None = None,
        include_publications: bool = True,
        include_placements: bool = True,
    ) -> list[dict[str, Any]]:
        dept_label = department or "Information Technology"
        pages: list[dict[str, Any]] = [
            {
                "id": _new_page_id(),
                "type": "cover",
                "title": title,
                "data": {
                    "subtitle": subtitle,
                    "academic_year": academic_year,
                    "scope": scope,
                    "department": department,
                },
            },
            {
                "id": _new_page_id(),
                "type": "toc",
                "title": "Contents.",
                "data": {"entries": [], "stats": stats},
            },
            {
                "id": _new_page_id(),
                "type": "about",
                "title": f"About {dept_label}",
                "data": {
                    "editor_note": editor_note,
                    "stats": stats,
                    "scope": scope,
                    "department": department,
                    "academic_year": academic_year,
                },
            },
        ]

        # Vision & Mission / Department Overview
        pages.append(
            {
                "id": _new_page_id(),
                "type": "editorial_message",
                "title": f"About {dept_label} — Vision & Mission",
                "data": {
                    "label": "Vision & Mission",
                    "author": f"Department of {dept_label}",
                    "role": "UIET, Panjab University, Chandigarh",
                    "body": (
                        f"VISION\nTo develop {dept_label} engineers who work professionally and creatively "
                        "for the advancement of technology and the betterment of society.\n\n"
                        "MISSION\n"
                        "• Impart quality education with modern labs, faculty, and research resources.\n"
                        "• Foster a collaborative culture of innovation, publications, and real-world projects.\n"
                        "• Encourage internships, open-source contributions, hackathons, and entrepreneurship.\n"
                        "• Nurture ethical values, leadership, and lifelong learning."
                    ),
                },
            }
        )

        # HOD Message (uses real coordinator/HOD from faculty_groups if available)
        hod_name = "Prof. Dr. Amandeep Verma"
        hod_avatar = None
        if faculty_groups:
            first_group = faculty_groups[0]
            if first_group.get("members"):
                hod_name = first_group["members"][0]
            hod_avatar = first_group.get("lead_avatar")
        pages.append(
            {
                "id": _new_page_id(),
                "type": "editorial_message",
                "title": "From the Desk of the HOD",
                "data": {
                    "label": "Leadership Message",
                    "author": hod_name,
                    "role": f"Head of Department, {dept_label}",
                    "image_url": hod_avatar,
                    "body": editor_note,
                },
            }
        )

        # Real Faculty Directory from PostgreSQL
        if faculty_groups:
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "faculty_directory",
                    "title": "Faculty",
                    "data": {"groups": faculty_groups},
                }
            )

        # Student Publications (auto-pulled from students with publication achievements)
        if include_publications:
            for st in all_students:
                for ach in st.get("achievements") or []:
                    if (ach.get("category") or "").lower() == "publication":
                        pages.append(
                            {
                                "id": _new_page_id(),
                                "type": "student_publication",
                                "title": "Student Publication",
                                "data": {
                                    "paper_title": ach.get("title") or st.get("headline"),
                                    "author": st.get("full_name"),
                                    "roll": st.get("roll_number"),
                                    "avatar_url": st.get("avatar_url"),
                                    "venue_label": "Journal / Publisher",
                                    "venue": ach.get("issuer") or "Peer-Reviewed Publication",
                                    "published_on": ach.get("achieved_on") or academic_year,
                                    "publisher": ach.get("issuer") or "Indexed Venue",
                                    "abstract": ach.get("description") or st.get("bio") or "",
                                },
                            }
                        )

        # Student Spotlight (Top overall composite scorer)
        if include_spotlight and spotlight is not None:
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "spotlight",
                    "title": "Student Spotlight",
                    "data": {"student": spotlight},
                }
            )

        # Top Students Curricular Achievements (ranked by holistic score)
        pages.extend(
            PaginationAgent.chunk_students_into_pages(
                departments_payload,
                students_per_page=students_per_page,
            )
        )

        # Cohort Analytics Charts (Pie & Bar)
        if include_charts:
            analytics = DataChartAgent.build_analytics(departments_payload, all_students)
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "chart_stats",
                    "title": "Cohort Analytics & Insights",
                    "data": {**analytics, "stats": stats},
                }
            )

        # Placement Statistics (Trend + Snapshot matching UIET PDF pages 25–26)
        if include_placements:
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "placement_stats",
                    "title": "Placement Statistics (2019–2025)",
                    "data": {
                        "mode": "trend",
                        "packages_by_year": [
                            {"year": "2019-20", "on_campus": 30, "off_campus": 42, "avg": 7},
                            {"year": "2020-21", "on_campus": 30, "off_campus": 45, "avg": 7},
                            {"year": "2021-22", "on_campus": 31, "off_campus": 50, "avg": 8},
                            {"year": "2022-23", "on_campus": 38, "off_campus": 50, "avg": 9},
                            {"year": "2023-24", "on_campus": 27, "off_campus": 45, "avg": 9},
                            {"year": "2024-25", "on_campus": 24, "off_campus": 42, "avg": 9.14},
                        ],
                    },
                }
            )
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "placement_stats",
                    "title": "Placement Statistics — Snapshot",
                    "data": {
                        "mode": "snapshot",
                        "highest_package": "24.00 LPA",
                        "avg_package": "9.14 LPA",
                        "placement_percent": 67,
                        "offers_pie": [
                            {"name": "Male Offers", "value": 241},
                            {"name": "Female Offers", "value": 60},
                        ],
                        "placed_pie": [
                            {"name": "Male Placed", "value": 64},
                            {"name": "Female Placed", "value": 12},
                        ],
                    },
                }
            )

        pages.append(
            {
                "id": _new_page_id(),
                "type": "editorial_message",
                "title": "Acknowledgments",
                "data": {
                    "label": "Gratitude",
                    "author": "Editorial Committee",
                    "role": f"Department of {dept_label}, UIET",
                    "body": (
                        "This publication celebrates the collective efforts of students, faculty mentors, "
                        "research scholars, and the editorial team in documenting a year of excellence "
                        "across academics, projects, hackathons, publications, and campus life."
                    ),
                },
            }
        )

        pages.append(
            {
                "id": _new_page_id(),
                "type": "back_cover",
                "title": "Credits & Contact",
                "data": {
                    "academic_year": academic_year,
                    "edition": "Whole College Edition"
                    if scope == "college"
                    else f"{department} Edition",
                },
            }
        )

        return PaginationAgent.recompute_toc_and_numbering(pages)

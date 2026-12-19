import uuid
from collections import defaultdict
from typing import Any


def _new_page_id() -> str:
    return str(uuid.uuid4())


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
    ) -> list[dict[str, Any]]:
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
                "title": "About & Year at a Glance",
                "data": {
                    "editor_note": editor_note,
                    "stats": stats,
                    "scope": scope,
                    "department": department,
                    "academic_year": academic_year,
                },
            },
        ]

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

        if include_spotlight and spotlight is not None:
            pages.append(
                {
                    "id": _new_page_id(),
                    "type": "spotlight",
                    "title": "Student Spotlight",
                    "data": {"student": spotlight},
                }
            )

        pages.extend(
            PaginationAgent.chunk_students_into_pages(
                departments_payload,
                students_per_page=students_per_page,
            )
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

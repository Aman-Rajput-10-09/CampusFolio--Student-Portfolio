from app.schemas.studio import EditorialContribution, StudioDocument, StudioTheme
from app.services.annual_issue import collect_stories, story_pages, topic
from app.services.studio_agents import DesignValidationAgent, recompute_studio_toc
from app.services.studio_templates import build_toc_page


def student(i, cgpa=None):
    return dict(student_id=str(i), full_name=f"Student {i}", department="IT", year_of_study=1,
                cgpa=cgpa, skills=[], avatar_url=None, headline="", achievements=[],
                projects=[dict(id=str(i), title=f"Project {i}", description="Prototype", repo_url=f"https://github.com/team/app-{i}", tech_stack=[])])


def test_ties_and_no_score_barrier():
    group = [student(1, 9), student(2, 9), student(3, 7), student(4), student(5, 6)]
    group[-1]["year_of_study"] = 2
    sections = collect_stories(group, [], ranks=1, featured=["project:4"])
    assert [i["key"] for i in sections["Academic honours"]] == ["academic:1", "academic:2", "academic:5"]
    assert sections["Project showcase"][0]["key"] == "project:4"
    assert len(sections["Student directory"]) == len(sections["Project showcase"]) == 5
    assert "Academic honours" not in collect_stories(group, [], ranks=0)
    group[0]["achievements"] = [dict(id="1", title="Fellowship", category="award", issuer="UIET",
                                      achieved_on=None, description="Research", image_url=None)]
    moved = collect_stories(group, [], assignments={"achievement:1": "Internships"})
    assert moved["Internships"][0]["title"] == "Fellowship"
    assert "Awards & distinctions" not in moved
    for title, expected in [("GSoC", "GSoC"), ("Patent", "Patents"), ("Ph.D.", "Doctoral"),
                            ("internship", "Internships"), ("Journal paper", "Research"),
                            ("Dance", "Arts"), ("unclassified", "Awards")]:
        assert topic({"category": "award", "title": title}).startswith(expected)


def test_large_edition_has_complete_directory_continuations_and_compact_contents():
    theme = StudioTheme()
    contribution = EditorialContribution(section="Faculty research", title="Lab report",
                                         credit="Department", body="Data " * 1800 + "Final marker")
    sections = collect_stories([student(i) for i in range(150)], [], contributions=[contribution])
    pages = story_pages(theme, "IT", "2026", sections)
    doc = recompute_studio_toc(StudioDocument(pages=[build_toc_page(theme), *pages]))
    assert len(pages) > 50
    assert DesignValidationAgent.validate(doc).issue_count == 0
    entries = next(e.meta["entries"] for e in doc.pages[0].elements if e.type == "toc")
    assert len(entries) == 3
    assert entries[-1]["page"].endswith(f"–{len(pages)}")
    elements = [el for page in pages for el in page.elements]
    assert sum(el.content.count("Data") for el in elements) == 1800
    assert any("Final marker" in el.content for el in elements)
    assert {el.meta.get("source") for el in elements if el.meta.get("source")} == {
        item["key"] for items in sections.values() for item in items
    }


def test_evidence_shortlist_filters_links_and_flags_shared_submissions():
    from app.services.newsletter_evidence import public_link

    for url in ("", "garbage", "http://localhost:3000", "http://127.0.0.1/",
                "https://user:secret@demo.org", "https://github.com/student",
                "javascript:alert(1)", "https://example.com/test", "http://192.168.1.1/"):
        assert public_link(url) is None, url

    group = [student(i) for i in range(12)]
    group[0]["projects"][0]["repo_url"] = ""
    group[1]["projects"][0]["repo_url"] = "https://github.com/team/app-2.git?ref=main"
    group[3]["projects"][0].update(repo_url=None, live_url="https://demo.pages.dev")
    group[4]["projects"][0]["live_url"] = "https://prototype.pages.dev"
    group[4]["projects"].append(dict(group[4]["projects"][0], id="another",
                                     repo_url="https://github.com/u/another", live_url=None))
    for i, row in enumerate(group):
        row["achievements"] = [dict(id=str(i), title="Research intern", category="research",
                                    issuer="Lab", achieved_on="2026" if i else None,
                                    image_url=f"/uploads/proof{i}.png" if i == 7 else None, description="")]
    sections = collect_stories(group, [])
    projects = sections["Project showcase"]
    assert projects[0]["key"] == "project:4"
    assert "project:0" not in {p["key"] for p in projects}
    assert any(p["key"] == "project:3" for p in projects)
    assert len({p["owner"] for p in projects if p["suggested"]}) == 5
    assert sum(p["shared_link"] for p in projects) == 2
    assert not any(p["shared_link"] and p["suggested"] for p in projects)
    internships = sections["Internships"]
    assert sum(i["suggested"] for i in internships) == 3
    assert internships[0]["links"] == {"Attachment": "/uploads/proof7.png"}
    assert not internships[0]["photo"]
    assert all(i["requires_approval"] for i in internships + projects)


def test_programme_honours_and_new_sections():
    students = [student(1, 9.6), student(2, 8), student(3, 8.2), student(4, 9)]
    for row, programme in zip(students, ["B.E.", "M.Tech", "PhD", "B.E."]):
        row["programme"] = programme
    sections = collect_stories(students, [], ranks=1)
    assert len(sections["Academic honours"]) == 3
    assert any("M.Tech" in story["credit"] for story in sections["Academic honours"])
    for programme, expected in [("M.Tech", "Master’s research"), ("PhD", "Doctoral milestones")]:
        assert topic({"title": "Dissertation defence"}, programme) == expected
    for label, title in [("startup", "Startups"), ("club", "Clubs & societies"),
                         ("fellowship", "Scholarships & fellowships"), ("workshop", "Workshops & seminars")]:
        assert topic({"title": "Test", "category": label}) == title


def test_custom_department_photos_use_distinct_pages():
    extras = [EditorialContribution(section="Innovation week", title="Demo day", credit="Team",
                                   body="Student prototypes", photo="/uploads/" + "a" * 32 + ".jpg")
              for _ in range(2)]
    pages = story_pages(StudioTheme(), "IT", "2026", collect_stories([], [], contributions=extras))
    assert len(pages) == 2
    assert DesignValidationAgent.validate(StudioDocument(pages=pages)).is_valid


async def test_assistant_multi_section_move_audit_and_unknown(monkeypatch):
    from unittest.mock import AsyncMock
    from app.services import studio_agents
    from app.schemas.studio import StudioOperationsRequest
    from app.services.studio_templates import get_theme

    row = student(1, 9)
    row["achievements"] = [
        dict(id=category, title="Event", category=category, issuer="Society", achieved_on=None,
             description="Report", image_url=None) for category in ("startup", "club", "masters")
    ]
    monkeypatch.setattr(studio_agents, "_fetch_students", AsyncMock(return_value=[row]))
    monkeypatch.setattr(studio_agents, "approved_stories", AsyncMock(return_value=[]))
    monkeypatch.setattr(studio_agents, "_fetch_faculty", AsyncMock(return_value=[]))
    doc = StudioDocument(theme=get_theme("campus"))
    async def ask(prompt):
        return await studio_agents.plan_ai_operations(None, doc, prompt=prompt)
    message, ops = await ask("Review coverage")
    assert not ops and "Startups" in message
    _, ops = await ask("Add startups, M.Tech and clubs")
    assert len(ops) == 3
    doc = studio_agents.apply_studio_operations(doc, StudioOperationsRequest(operations=ops).operations)
    assert not (await ask("Add startups, M.Tech and clubs"))[1]
    _, ops = await ask("Move startups before clubs")
    doc = studio_agents.apply_studio_operations(doc, StudioOperationsRequest(operations=ops).operations)
    assert [p.title for p in doc.pages] == ["Master’s research", "Startups", "Clubs & societies"]
    assert "SECTION 02" in next(e.content for e in doc.pages[1].elements if e.type == "header")
    assert not (await ask("something I have not specified"))[1]
    _, ops = await ask("Center headings on page 2")
    assert ops and all(op["page_id"] == doc.pages[1].id for op in ops)


def test_entire_template_library_paginates_and_preserves_contents():
    from app.services.annual_issue import section_templates
    from app.services.studio_templates import get_theme
    from app.schemas.studio import StudioPage
    theme = get_theme("campus")
    templates = list(section_templates(theme, "IT", "2027-28"))
    assert len(templates) >= 40
    pages = [StudioPage.model_validate(t["page_data"]) for t in templates]
    doc = recompute_studio_toc(StudioDocument(theme=theme, pages=[build_toc_page(theme), *pages]))
    assert doc.pages[1].template_key == "toc_more"
    ids = [pg.id for pg in doc.pages]
    recompute_studio_toc(doc)
    assert [pg.id for pg in doc.pages] == ids
    assert DesignValidationAgent.validate(doc).issue_count == 0
    toc = [row["title"] for pg in doc.pages for el in pg.elements if el.type == "toc" for row in el.meta["entries"]]
    assert toc == [tpl["name"] for tpl in templates]

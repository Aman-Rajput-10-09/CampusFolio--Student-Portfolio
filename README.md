# CampusFolio — Student Portfolio & RAG Talent Hub

Full-stack role-based student portfolio platform built with **FastAPI**, **Async SQLAlchemy + PostgreSQL**, **React.js**, and **Tailwind CSS**, developed with a **TDD workflow** and clean stage-by-stage git commits.

## Key Features

- **Role-Based Access Control (RBAC)**: `admin`, `faculty`, and `student` roles enforced on both backend JWT dependencies and frontend protected routes.
- **Pending Approval Registration Gate**: Self-registered students and faculty start with status `pending_approval` (cannot sign in until verified). Self-registration as `admin` is strictly blocked.
- **Terminal Admin Seeding**: Create active admin accounts from the command line via an idempotent async script.
- **Admin Verification Console**: View stats, filter accounts, and **Approve**, **Reject (with reason)**, **Suspend**, or **Reactivate** student and faculty accounts.
- **Student Portfolio Workspace**: Edit department, year, CGPA, headline, bio, skills, links, resume summary, **Projects**, and **Achievements**. Every update automatically re-indexes RAG document chunks and embeddings.
- **Faculty Directory & Filters**: Search and filter *active* student portfolios by keyword, department, year, minimum CGPA, and skill, with a full portfolio detail modal.
- **Faculty AI RAG Bot**: Ask natural-language questions over student portfolios to receive grounded answers, match percentages, and cited `[profile]` / `[project]` / `[achievement]` snippets. Supports hybrid filters (`department`, `min_cgpa`, `top_k`).

## Quick Start

### 1. Start PostgreSQL (via Docker Compose)

```bash
docker compose up -d postgres
```

### 2. Backend Setup

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Initialize database tables
python -m app.db.init_db

# Seed an active Admin account from the terminal (idempotent)
python -m app.services.seed_admin \
  --email admin@univ.edu \
  --name "System Administrator" \
  --password "ChangeMeStrong123!"

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs`.

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` requests to `http://127.0.0.1:8000`.

## Running Tests

### Backend (pytest-asyncio)

```bash
cd backend
.venv/bin/pytest -v
```

To run the same suite against a live async PostgreSQL database:

```bash
TEST_DATABASE_URL="postgresql+asyncpg://portfolio_user:portfolio_password@localhost:5433/student_portfolio" \
  .venv/bin/pytest -v
```

### Frontend (Vitest + React Testing Library)

```bash
cd frontend
npm test
npm run build
```

## Account Status Lifecycle

| Status | Meaning | Can Sign In? |
| --- | --- | --- |
| `pending_approval` | Newly registered student or faculty awaiting admin verification | No (403) |
| `active` | Verified and activated by an admin (or seeded admin) | Yes |
| `rejected` | Registration declined by admin (optional reason stored) | No (403) |
| `suspended` | Previously active account temporarily disabled by admin | No (403) |

## API Endpoints Overview

- `GET /api/v1/health` — Service health check
- `POST /api/v1/auth/register` — Register as `student` or `faculty` (`pending_approval`)
- `POST /api/v1/auth/login` — Sign in (returns JWT for `active` users only)
- `GET /api/v1/auth/me` — Current authenticated user
- `GET /api/v1/admin/stats` — Account counts (Admin only)
- `GET /api/v1/admin/users` — Filterable user directory (Admin only)
- `PATCH /api/v1/admin/users/{user_id}/status` — Approve, reject, suspend, or reactivate (Admin only)
- `GET/PUT /api/v1/students/me/portfolio` — Read/update own portfolio (Student only)
- `POST/DELETE /api/v1/students/me/projects` — Manage projects (Student only)
- `POST/DELETE /api/v1/students/me/achievements` — Manage achievements (Student only)
- `GET /api/v1/faculty/students` — Filter & search active students (Faculty/Admin)
- `GET /api/v1/faculty/students/{student_id}` — Full student portfolio (Faculty/Admin)
- `POST /api/v1/faculty/rag/query` — RAG semantic search returning top-k matches & snippets (Faculty/Admin)

## Annual newsletter workflow

For an existing deployment, run `python -m app.db.init_db` from the backend directory before starting the updated API. This adds a nullable programme column. Students can choose their programme in the portfolio form. Older profiles remain in an unspecified cohort until updated.

1. As an admin, open **Annual Newsletter → Build annual issue**. Choose the department, year and theme. Use the full department name or enter **All** for the whole college.
2. Select **Review coverage**. The builder reads all active student and faculty profiles for that scope. Academic honours use the highest reported CGPAs per department, programme and year of study, including ties at the cutoff. Choose **Skip honours** to omit that section.
3. Open the sections to check dates, credits, duplicate team submissions and permissions. The cover year is a label. Undated projects and older achievements appear for review. **Print in** corrects the section of an achievement. **Lead story** promotes an item within its section. **Omit entry** applies only to that entry. Check other appearances of the same person separately. Charts describe the full cohort.
4. Use **Add contribution** for approved messages, faculty research, doctoral milestones, campus events and placements. Faculty profiles supply names, designations and specializations. There is no separate doctoral register or placement feed. Verify profile claims and obtain permission for grades and photos before distribution.
5. Select **Create & Open Studio**. If a profile changed during review, check the updated coverage first. The saved draft is a snapshot. Use the page selector to jump to a section, edit text, add photos or gallery templates, and check the exported PDF before publishing.

### Project and internship review

Projects need an HTTP(S) repository or demo URL to enter review. The parser rejects malformed links, credentials, local addresses and bare GitHub, GitLab and Bitbucket profiles. It does not visit the site. Check that the work exists and confirm the student's role. Shared links are flagged for team-credit review.

Studio suggests up to five projects and three internships, with one suggestion per student in each section. Projects receive one point for each distinct link field and one for a description with at least twelve distinct words. Internships receive two points for an attachment and one each for organization and date. Suggestions require at least two internship signals. A shared link stays available for manual review. These rules measure documentation only. Check certificates with the issuing organization before relying on them.

Use **Approve for this issue** to include an individual project or internship. Both start unchecked. Changing an entry's section clears its approval. An internship still requires approval when moved. The certificate is available in review and is never automatically printed as the internship portrait. The cohort chart counts submitted portfolio records, including those omitted from the issue. New legacy wizard drafts skip unlinked projects and internships.

PDF export uses a background task and requires Chrome or Chromium on the backend host. Allow up to ten minutes for rendering. A server restart interrupts the task. Start a new export if this happens. The legacy wizard remains available for older issues.


### Campus Print and the Studio assistant

Choose **Campus Print** in the annual builder for an illustrated cover, section colours, and research, society and startup artwork. Students can submit startup milestones, club events, graduate work and other activities under **Add Achievement**. Include the team or supervisor, date, role and results. Editors can type a custom section in **Add contribution** and attach a publication photo. The illustrated cover is generated when creating an edition. Changing a theme later preserves the existing cover content.

The assistant uses local commands and portfolio data. Try “Review coverage and layout”, “Add startups, M.Tech and clubs”, “Move startups before clubs”, “Find doctoral milestones” or “Center headings on page 3”. Page queries use the physical page selector, including the cover. Review the proposed changes and choose **Apply changes** or **Discard**. Section additions can reintroduce previously omitted portfolio items, so check additions before publication. Projects and internships still require the annual review flow.

### Contributor dashboards and review

Run the database initializer described above for the new newsletter submissions table. Existing active student and faculty accounts can open **Contributions** and switch between **Club Coordinator** and **Research Scholar**. These are submission workspaces, not new account permissions. The author’s name and profile department accompany every submission. Editors should verify the author's affiliation, evidence and publication permissions.

1. Select a section and academic year. Enter a headline, public credit, optional section fields and the story. A reviewer-only evidence URL can accompany the entry.
2. Save a private draft or submit it. Submitted and approved stories are locked. An admin can use **Review submissions** to approve the story or return it with feedback. The author can edit and resubmit returned stories.
3. Open **Annual Newsletter → Build annual issue → Review coverage**. Approved submissions from active accounts are matched to the department and academic year. For example, 2026–27 and 2026-2027 refer to the same year. Check older portfolio achievements separately. Approved submissions use their own stable IDs. If the same event was also recorded in a student portfolio, omit one of the two entries.
4. In **Section library**, search the 51 options, toggle whole sections, or use **Add story** to open a field-specific form. Forty-five topics support authoring. The other six use portfolio data and analytics. An empty section produces no page. Use **Add contribution** to create a custom section outside the catalogue.
5. To extend an existing edition, open **Add from template** in Studio and search for a section. Replace bracketed instructions and check the final PDF. Existing editions are independent snapshots. Returning a previously approved story changes future coverage only.

## Campus Feed and Notice Board

Run `python -m app.db.init_db` from the backend environment when upgrading. This adds the notice table and nullable sharing timestamps. Existing portfolio entries stay off the feed.

- Students can save a project or achievement to their portfolio, or save and share it with signed-in campus members. Select Internship under Add Achievement for internship posts. Existing entries can be shared or removed from the feed on My Portfolio. Removing a post keeps the original portfolio entry. Deleting the original removes the post.
- Campus Feed shows the newest shares first. It excludes emails, roll numbers, grades and certificate images. The text and links students enter are visible to campus members when shared. Feed sharing is independent of faculty portfolio search and newsletter review.
- Faculty and administrators can post notices for 1, 3, 7 or a custom 1–3650 days. Each day lasts 24 hours from posting. The server records the account name and faculty designation or Administrator. Faculty can remove their own notices and administrators can remove any notice. Expired notices disappear from the board and remain in the database.
- Both pages refresh every 30 seconds while visible and when the tab becomes visible again. The notice board displays timestamps in the viewer’s local time zone.

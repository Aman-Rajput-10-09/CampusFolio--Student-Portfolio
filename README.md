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
TEST_DATABASE_URL="postgresql+asyncpg://portfolio_user:portfolio_password@localhost:5432/student_portfolio" \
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

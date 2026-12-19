# Deploying CampusFolio to Vercel

This repo is configured as **two separate Vercel projects** from the same Git repository:

1. **Backend (`backend/`)** — FastAPI Python serverless API (`backend/api/index.py` + `backend/vercel.json`)
2. **Frontend (`frontend/`)** — Vite + React SPA (`frontend/vercel.json` with SPA rewrites)

---

## 1. Hosted PostgreSQL Database

Create a hosted PostgreSQL database with **pgvector** enabled (e.g. **Neon** or **Supabase**).

Run schema initialization once against your hosted database:

```bash
cd backend
DATABASE_URL="postgresql+asyncpg://..." .venv/bin/python -m app.db.init_db
DATABASE_URL="postgresql+asyncpg://..." .venv/bin/python -m app.services.seed_admin
```

*(Standard `postgres://` and `postgresql://` URLs are automatically converted to `postgresql+asyncpg://`.)*

---

## 2. Deploy Backend (`backend/`)

In Vercel → **Add New Project** → select this repo:
- **Root Directory**: `backend`
- **Framework Preset**: Other (uses `backend/vercel.json`)

Set Environment Variables:
| Variable | Value |
|---|---|
| `DATABASE_URL` | Your hosted PostgreSQL URL |
| `JWT_SECRET_KEY` | Strong random secret (32+ chars) |
| `ENVIRONMENT` | `production` |
| `CORS_ORIGINS` | `https://your-frontend.vercel.app` |
| `ALLOWED_REGISTRATION_DEPARTMENTS` | `Information Technology` (comma-separated to add more) |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Optional AI keys |

After deploy, verify: `https://your-backend.vercel.app/api/v1/health` → `{"status":"ok"}`.

---

## 3. Deploy Frontend (`frontend/`)

In Vercel → **Add New Project** → select this repo:
- **Root Directory**: `frontend`
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

Set Environment Variables:
| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://your-backend.vercel.app/api/v1` |

After deploy, update `CORS_ORIGINS` on the backend project to match your exact frontend Vercel URL and redeploy the backend.

---

## Important Serverless Notes
- **File uploads (`/uploads`)**: Vercel serverless functions only allow writing to `/tmp`. `get_uploads_dir()` automatically switches to `/tmp/uploads` on Vercel, which is ephemeral across cold starts. For permanent uploads (profile photos/certificates), connect cloud object storage (e.g. Vercel Blob, Supabase Storage, or S3).
- **Live SSE Notifications**: Serverless functions have short execution limits; for persistent multi-user SSE streams and headless Chromium PDF exports, consider hosting `backend/` on a container platform (e.g. Render, Railway, or Fly.io) while keeping `frontend/` on Vercel.

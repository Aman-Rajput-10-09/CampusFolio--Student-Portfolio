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
| `CLOUDINARY_CLOUD_NAME` | Cloud name from Cloudinary’s product environment |
| `CLOUDINARY_API_KEY` | Numeric API key |
| `CLOUDINARY_API_SECRET` | Matching secret, stored as a sensitive backend variable |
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
- **Image storage** — Configure the three Cloudinary variables in the backend project and redeploy. Local development reads them from the ignored `backend/.env`. The key label is separate from the cloud name. Keep the secret out of Android, frontend variables and git. Use a fresh key pair if an actual secret was disclosed.
- **Storage behavior** — The authenticated API signs uploads to [Cloudinary](https://cloudinary.com/documentation/authentication_signatures) and stores the returned HTTPS URL in the existing database fields. Images use `campusfolio/avatars`, `campusfolio/certificates` and `campusfolio/newsletter` public IDs. Anyone with a delivery URL can view its contents. Avoid sensitive documents. Replacing a reference does not delete the prior Cloudinary asset. Old local images and PDF exports are not migrated. With no credentials, local development uses disk. Production and Vercel reject unconfigured uploads.
- **Verify** — Choose a non-sensitive profile photo, save it, then reload the portfolio. Check the new URL in the authenticated `GET /api/v1/auth/me` response and the matching asset in Cloudinary. For uploads through Vercel, keep requests below the [function payload limit](https://vercel.com/docs/functions/limitations). Android resizes images before sending.
- **Live SSE Notifications**: Serverless functions have short execution limits; for persistent multi-user SSE streams and headless Chromium PDF exports, consider hosting `backend/` on a container platform (e.g. Render, Railway, or Fly.io) while keeping `frontend/` on Vercel.

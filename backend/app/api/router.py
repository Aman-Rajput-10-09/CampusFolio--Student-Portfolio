from fastapi import APIRouter

from app.api.routes import admin, auth, faculty, health, media, newsletters, studio, students

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(media.router)
api_router.include_router(newsletters.router)
api_router.include_router(studio.router)
api_router.include_router(students.router)
api_router.include_router(faculty.router)

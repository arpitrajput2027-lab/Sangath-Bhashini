from fastapi import APIRouter

from app.api.routes.complaints import router as complaints_router
from app.api.routes.assistant import router as assistant_router
from app.api.routes.health import router as health_router
from app.api.routes.schemes import router as schemes_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(schemes_router)
api_router.include_router(complaints_router)
api_router.include_router(assistant_router)

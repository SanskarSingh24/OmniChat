"""API v1 router aggregating domain endpoints."""

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    analytics,
    assistants,
    chat,
    conversations,
    documents,
    health,
    keys,
    models,
    projects,
    prompts,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(users.router, tags=["Users"])
api_router.include_router(keys.router, tags=["API Keys"])
api_router.include_router(models.router, tags=["Models"])
api_router.include_router(chat.router, tags=["Chat"])
api_router.include_router(projects.router, tags=["Projects"])
api_router.include_router(conversations.router, tags=["Conversations"])
api_router.include_router(prompts.router, tags=["Prompts"])
api_router.include_router(assistants.router, tags=["Assistants"])
api_router.include_router(documents.router, tags=["Documents"])
api_router.include_router(analytics.router, tags=["Analytics"])
api_router.include_router(admin.router, tags=["Admin"])

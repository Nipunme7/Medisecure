"""
API v1 router
"""

from fastapi import APIRouter

from api.v1.endpoints import auth, users, roles, tenants, plugins

api_router = APIRouter()

# Include endpoint routers
api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(roles.router, prefix="/roles", tags=["roles"])
api_router.include_router(tenants.router, prefix="/tenants", tags=["tenants"])
api_router.include_router(plugins.router, prefix="/plugins", tags=["plugins"])

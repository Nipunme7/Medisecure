"""
Authentication endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from core.db import get_db
from services.auth_service import AuthService
from models.schemas import LoginRequest, RegisterRequest, TokenRefreshRequest, LoginResponse, TokenRefreshResponse, UserResponse, UserWithRoles, RoleResponse

router = APIRouter()
security = HTTPBearer()


@router.post("/login", response_model=LoginResponse)
async def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Login endpoint"""
    auth_service = AuthService(db)
    result = auth_service.login(login_data)
    
    return LoginResponse(
        access_token=result["access_token"],
        refresh_token=result["refresh_token"],
        token_type=result["token_type"],
        expires_in=result["expires_in"],
        user=result["user"]
    )


@router.post("/register", response_model=LoginResponse)
async def register(register_data: RegisterRequest, db: Session = Depends(get_db)):
    """Register endpoint"""
    auth_service = AuthService(db)
    result = auth_service.register(register_data)
    
    return LoginResponse(
        access_token=result["access_token"],
        refresh_token=result["refresh_token"],
        token_type=result["token_type"],
        expires_in=result["expires_in"],
        user=result["user"]
    )


@router.post("/logout")
async def logout():
    """Logout endpoint"""
    # In a real implementation, you might want to blacklist the token
    return {"message": "Successfully logged out"}


@router.post("/refresh", response_model=TokenRefreshResponse)
async def refresh_token(refresh_data: TokenRefreshRequest, db: Session = Depends(get_db)):
    """Refresh token endpoint"""
    auth_service = AuthService(db)
    result = auth_service.refresh_token(refresh_data.refresh_token)
    
    return TokenRefreshResponse(
        access_token=result["access_token"],
        refresh_token=result["refresh_token"],
        token_type=result["token_type"],
        expires_in=result["expires_in"]
    )


@router.get("/me", response_model=UserWithRoles)
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """Get current user information"""
    auth_service = AuthService(db)
    user = auth_service.get_current_user(credentials.credentials)
    
    # Convert roles to RoleResponse objects (filtered to only show core roles and roles from loaded plugins)
    from services.role_filter import filter_user_roles
    filtered_roles = filter_user_roles(user.roles)
    roles = [RoleResponse(**{
        "id": role.id,
        "name": role.name,
        "description": role.description,
        "is_active": role.is_active,
        "is_system_role": role.is_system_role,
        "plugin_name": role.plugin_name,  # Plugin that created this role
        "created_at": role.created_at,
        "updated_at": role.updated_at
    }) for role in filtered_roles]
    
    return UserWithRoles(
        id=user.id,
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        is_active=user.is_active,
        is_verified=user.is_verified,
        phone=user.phone,
        created_at=user.created_at,
        updated_at=user.updated_at,
        last_login=user.last_login,
        roles=roles
    )

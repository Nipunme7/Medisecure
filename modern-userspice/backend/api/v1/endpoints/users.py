"""
User management endpoints
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional

from core.db import get_db
from services.auth_service import AuthService
from services.user_service import UserService
from models.schemas import UserCreate, UserUpdate, UserResponse, UserWithRoles, UserRoleAssign
from models.user import User

router = APIRouter()
security = HTTPBearer(auto_error=False)  # Don't auto-raise 403


@router.get("/", response_model=List[UserWithRoles])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Get all users"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    users = user_service.get_users(skip=skip, limit=limit)
    
    # Convert to UserWithRoles format with roles
    from models.schemas import RoleResponse
    
    # Try to import clinical trial roles if plugin is available
    clinical_trial_roles_available = False
    try:
        from plugins.clinical.backend.models import UserTrialRole as UserTrialRoleModel
        clinical_trial_roles_available = True
    except ImportError:
        pass
    
    result = []
    for user in users:
        # System-level roles
        roles = [RoleResponse(**{
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "is_active": role.is_active,
            "is_system_role": role.is_system_role,
            "created_at": role.created_at,
            "updated_at": role.updated_at
        }) for role in user.roles]
        
        # Clinical trial roles (if plugin is available)
        clinical_trial_roles = []
        if clinical_trial_roles_available:
            try:
                user_trial_roles = db.query(UserTrialRoleModel).filter(
                    UserTrialRoleModel.user_id == user.id,
                    UserTrialRoleModel.is_active == True
                ).all()
                # Get unique role values
                clinical_trial_roles = list(set([str(utr.role.value) for utr in user_trial_roles]))
            except Exception as e:
                # If there's an error, just continue without clinical roles
                pass
        
        result.append(UserWithRoles(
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
            roles=roles,
            clinical_trial_roles=clinical_trial_roles
        ))
    
    return result


@router.post("/", response_model=UserResponse)
async def create_user(
    user_data: UserCreate,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Create a new user"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.create"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    user = user_service.create_user(user_data)
    return user


@router.get("/{user_id}", response_model=UserWithRoles)
async def get_user(
    user_id: int,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Get user by ID"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    user = user_service.get_user(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Convert to UserWithRoles format with roles (including clinical trial roles)
    from models.schemas import RoleResponse, UserWithRoles
    
    # System-level roles
    roles = [RoleResponse(**{
        "id": role.id,
        "name": role.name,
        "description": role.description,
        "is_active": role.is_active,
        "is_system_role": role.is_system_role,
        "created_at": role.created_at,
        "updated_at": role.updated_at
    }) for role in user.roles]
    
    # Clinical trial roles (if plugin is available)
    clinical_trial_roles = []
    try:
        from plugins.clinical.backend.models import UserTrialRole as UserTrialRoleModel
        user_trial_roles = db.query(UserTrialRoleModel).filter(
            UserTrialRoleModel.user_id == user.id,
            UserTrialRoleModel.is_active == True
        ).all()
        # Get unique role values
        clinical_trial_roles = list(set([str(utr.role.value) for utr in user_trial_roles]))
    except (ImportError, Exception):
        # If plugin not available or error, just continue without clinical roles
        pass
    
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
        roles=roles,
        clinical_trial_roles=clinical_trial_roles
    )


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Update user"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    user = user_service.update_user(user_id, user_data)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user


@router.delete("/{user_id}")
async def delete_user(
    user_id: int,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Delete user"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.delete"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    success = user_service.delete_user(user_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return {"message": "User deleted successfully"}


@router.post("/{user_id}/roles")
async def assign_role(
    user_id: int,
    role_data: UserRoleAssign,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Assign a role to a user"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    user_role = user_service.assign_role(user_id, role_data.role_id, current_user.id)
    
    return {"message": "Role assigned successfully"}


@router.delete("/{user_id}/roles/{role_id}")
async def remove_role(
    user_id: int,
    role_id: int,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Remove a role from a user"""
    # Check if credentials are provided
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "users.update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    user_service = UserService(db)
    success = user_service.remove_role(user_id, role_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User role not found"
        )
    
    return {"message": "Role removed successfully"}
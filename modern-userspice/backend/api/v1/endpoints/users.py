"""
User management endpoints
"""

from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional

from core.db import get_db
from core.plugin_loader import get_plugin_manager
from services.auth_service import AuthService
from services.user_service import UserService
from services.role_filter import filter_user_roles
from models.schemas import UserCreate, UserUpdate, UserResponse, UserWithRoles, UserRoleAssign
from models.user import User

router = APIRouter()
security = HTTPBearer(auto_error=False)  # Don't auto-raise 403


def get_plugin_user_roles(db: Session, user_id: int) -> Dict[str, List[str]]:
    """
    Dynamically discover and collect user roles from all loaded plugins.
    
    Plugins can provide user roles by:
    1. Exporting a function: `get_user_plugin_roles(db, user_id)` that returns a dict
       with plugin name as key and list of role strings as value
    2. Or having a model with pattern `User*Role` that can be queried
    
    Returns a dict mapping plugin names to lists of role strings.
    """
    plugin_roles = {}
    plugin_manager = get_plugin_manager()
    
    for plugin_name in plugin_manager.list_plugins():
        plugin = plugin_manager.get_plugin(plugin_name)
        if not plugin or 'backend_module' not in plugin:
            continue
        
        backend_module = plugin['backend_module']
        
        # Method 1: Check for exported function
        if hasattr(backend_module, 'get_user_plugin_roles'):
            try:
                result = backend_module.get_user_plugin_roles(db, user_id)
                if result and isinstance(result, dict):
                    plugin_roles.update(result)
                elif result and isinstance(result, list):
                    plugin_roles[plugin_name] = result
            except Exception as e:
                # Silently continue if plugin function fails
                continue
        
        # Method 2: Check for UserTrialRole or similar models (common pattern)
        # Try common model names: UserTrialRole, UserPluginRole, etc.
        try:
            # Check if plugin has a models module
            from importlib import import_module
            try:
                models_module = import_module(f'plugins.{plugin_name}.backend.models')
                
                # Try UserTrialRole first (clinical plugin pattern)
                if hasattr(models_module, 'UserTrialRole'):
                    UserTrialRoleModel = getattr(models_module, 'UserTrialRole')
                    try:
                        user_roles = db.query(UserTrialRoleModel).filter(
                            UserTrialRoleModel.user_id == user_id,
                            UserTrialRoleModel.is_active == True
                        ).all()
                        if user_roles:
                            # Extract role values (handle enum or string)
                            role_values = []
                            for ur in user_roles:
                                role_val = ur.role.value if hasattr(ur.role, 'value') else str(ur.role)
                                role_values.append(role_val)
                            if role_values:
                                plugin_roles[plugin_name] = list(set(role_values))
                    except Exception:
                        # Model query failed, skip
                        pass
                
                # Try other common patterns (UserPluginRole, etc.)
                for attr_name in dir(models_module):
                    if attr_name.startswith('User') and attr_name.endswith('Role') and attr_name != 'UserTrialRole':
                        try:
                            RoleModel = getattr(models_module, attr_name)
                            # Check if it's a SQLAlchemy model (has __tablename__ or similar)
                            if hasattr(RoleModel, '__tablename__'):
                                user_roles = db.query(RoleModel).filter(
                                    RoleModel.user_id == user_id,
                                    getattr(RoleModel, 'is_active', True) == True
                                ).all()
                                if user_roles:
                                    role_values = []
                                    for ur in user_roles:
                                        role_attr = getattr(ur, 'role', None)
                                        if role_attr:
                                            role_val = role_attr.value if hasattr(role_attr, 'value') else str(role_attr)
                                            role_values.append(role_val)
                                    if role_values:
                                        plugin_roles[plugin_name] = list(set(role_values))
                        except Exception:
                            continue
            except ImportError:
                # Plugin doesn't have a models module, skip
                pass
        except Exception:
            # Any error, just continue to next plugin
            continue
    
    return plugin_roles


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
    
    result = []
    for user in users:
        # System-level roles (filtered to only show core roles and roles from loaded plugins)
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
        
        # Dynamically discover plugin user roles from all loaded plugins
        plugin_user_roles = get_plugin_user_roles(db, user.id)
        # For backward compatibility, keep 'clinical_trial_roles' field with clinical plugin roles (if plugin exists)
        clinical_trial_roles = plugin_user_roles.get('clinical', []) if plugin_user_roles else []
        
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
            clinical_trial_roles=clinical_trial_roles,  # Backward compatibility
            plugin_roles=plugin_user_roles  # Dynamic plugin roles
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
    
    # Convert to UserWithRoles format with roles (including plugin user roles)
    from models.schemas import RoleResponse, UserWithRoles
    
    # System-level roles (filtered to only show core roles and roles from loaded plugins)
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
    
    # Dynamically discover plugin user roles from all loaded plugins
    plugin_user_roles = get_plugin_user_roles(db, user.id)
    # For backward compatibility, keep 'clinical_trial_roles' field with clinical plugin roles (if plugin exists)
    clinical_trial_roles = plugin_user_roles.get('clinical', []) if plugin_user_roles else []
    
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
        clinical_trial_roles=clinical_trial_roles,  # Backward compatibility
        plugin_roles=plugin_user_roles  # Dynamic plugin roles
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
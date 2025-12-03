"""
Role management endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import List, Optional

from core.db import get_db
from services.role_service import RoleService
from models.schemas import RoleCreate, RoleUpdate, RoleResponse, RoleWithPermissions, PermissionResponse

router = APIRouter()
security = HTTPBearer(auto_error=False)


@router.get("/", response_model=List[RoleWithPermissions])
async def get_roles(db: Session = Depends(get_db)):
    """Get all roles (filtered to only show core roles and roles from loaded plugins)"""
    from models.role import Role
    from services.role_filter import get_filtered_roles_query
    
    # Filter roles to only include core roles and roles from loaded plugins
    roles = get_filtered_roles_query(db).all()
    
    # Convert to RoleWithPermissions format with permissions
    result = []
    for role in roles:
        # Get permissions for this role
        permissions = []
        for perm in role.permissions:
            permissions.append(PermissionResponse(
                id=perm.id,
                name=perm.name,
                description=perm.description,
                resource=perm.resource,
                action=perm.action,
                created_at=perm.created_at,
                updated_at=perm.updated_at
            ))
        
        result.append(RoleWithPermissions(
            id=role.id,
            name=role.name,
            description=role.description,
            is_active=role.is_active,
            is_system_role=role.is_system_role,
            plugin_name=role.plugin_name,  # Plugin that created this role
            created_at=role.created_at,
            updated_at=role.updated_at,
            permissions=permissions
        ))
    return result


@router.get("/{role_id}", response_model=RoleResponse)
async def get_role(role_id: int, db: Session = Depends(get_db)):
    """Get role by ID"""
    role_service = RoleService(db)
    role = role_service.get_role_by_id(role_id)
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    return role


@router.post("/", response_model=RoleResponse)
async def create_role(
    role_data: RoleCreate, 
    db: Session = Depends(get_db),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
):
    """Create a new role"""
    # Check authentication
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    from services.auth_service import AuthService
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "roles.create"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    role_service = RoleService(db)
    return role_service.create_role(role_data)


@router.put("/{role_id}", response_model=RoleResponse)
async def update_role(role_id: int, role_data: RoleUpdate, db: Session = Depends(get_db)):
    """Update role"""
    role_service = RoleService(db)
    role = role_service.update_role(role_id, role_data)
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    return role


@router.delete("/{role_id}")
async def delete_role(
    role_id: int, 
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Delete role"""
    # Check authentication
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    from services.auth_service import AuthService
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "roles.delete"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    role_service = RoleService(db)
    success = role_service.delete_role(role_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    return {"message": "Role deleted successfully"}


@router.post("/{role_id}/permissions")
async def assign_permission(
    role_id: int,
    permission_data: dict,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Assign a permission to a role"""
    # Check authentication
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    from services.auth_service import AuthService
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "roles.update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    from models.role import Role, Permission
    permission_id = permission_data.get("permission_id")
    
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    permission = db.query(Permission).filter(Permission.id == permission_id).first()
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    if permission not in role.permissions:
        role.permissions.append(permission)
        db.commit()
    
    return {"message": "Permission assigned successfully"}


@router.delete("/{role_id}/permissions/{permission_id}")
async def remove_permission(
    role_id: int,
    permission_id: int,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Remove a permission from a role"""
    # Check authentication
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    from services.auth_service import AuthService
    auth_service = AuthService(db)
    current_user = auth_service.get_current_user(credentials.credentials)
    
    # Check permission
    if not auth_service.has_permission(current_user, "roles.update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    from models.role import Role, Permission
    
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )
    
    permission = db.query(Permission).filter(Permission.id == permission_id).first()
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found"
        )
    
    if permission in role.permissions:
        role.permissions.remove(permission)
        db.commit()
    
    return {"message": "Permission removed successfully"}


@router.get("/permissions/all")
async def get_all_permissions(db: Session = Depends(get_db)):
    """Get all available permissions"""
    from models.role import Permission
    permissions = db.query(Permission).all()
    
    return [
        PermissionResponse(
            id=perm.id,
            name=perm.name,
            description=perm.description,
            resource=perm.resource,
            action=perm.action,
            created_at=perm.created_at,
            updated_at=perm.updated_at
        )
        for perm in permissions
    ]

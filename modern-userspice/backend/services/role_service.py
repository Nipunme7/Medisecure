"""
Role management service
"""

from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from models.role import Role, Permission
from models.schemas import RoleCreate, RoleUpdate, RoleResponse


class RoleService:
    """Service for role management"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_all_roles(self) -> List[RoleResponse]:
        """Get all roles"""
        roles = self.db.query(Role).all()
        return [
            RoleResponse(
                id=role.id,
                name=role.name,
                description=role.description,
                is_system_role=role.is_system_role,
                created_at=role.created_at,
                updated_at=role.updated_at
            ) for role in roles
        ]
    
    def get_role_by_id(self, role_id: int) -> Optional[RoleResponse]:
        """Get role by ID"""
        role = self.db.query(Role).filter(Role.id == role_id).first()
        if not role:
            return None
        
        return RoleResponse(
            id=role.id,
            name=role.name,
            description=role.description,
            is_system_role=role.is_system_role,
            created_at=role.created_at,
            updated_at=role.updated_at
        )
    
    def create_role(self, role_data: RoleCreate) -> RoleResponse:
        """Create a new role"""
        # Check if role already exists
        existing_role = self.db.query(Role).filter(Role.name == role_data.name).first()
        if existing_role:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Role with this name already exists"
            )
        
        # Create new role
        role = Role(
            name=role_data.name,
            description=role_data.description,
            is_system_role=getattr(role_data, 'is_system_role', False),
            plugin_name=getattr(role_data, 'plugin_name', None)
        )
        
        self.db.add(role)
        self.db.commit()
        self.db.refresh(role)
        
        return self.get_role_by_id(role.id)
    
    def update_role(self, role_id: int, role_data: RoleUpdate) -> Optional[RoleResponse]:
        """Update role"""
        role = self.db.query(Role).filter(Role.id == role_id).first()
        if not role:
            return None
        
        # Don't allow updating system roles
        if role.is_system_role:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot update system roles"
            )
        
        # Update role fields
        if role_data.name is not None:
            # Check if new name already exists
            existing_role = self.db.query(Role).filter(
                Role.name == role_data.name,
                Role.id != role_id
            ).first()
            if existing_role:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Role with this name already exists"
                )
            role.name = role_data.name
        
        if role_data.description is not None:
            role.description = role_data.description
        
        self.db.commit()
        self.db.refresh(role)
        
        return self.get_role_by_id(role.id)
    
    def delete_role(self, role_id: int) -> bool:
        """Delete role"""
        role = self.db.query(Role).filter(Role.id == role_id).first()
        if not role:
            return False
        
        # Don't allow deleting system roles
        if role.is_system_role:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete system roles"
            )
        
        # Check if role is assigned to any users
        if role.user_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete role that is assigned to users"
            )
        
        self.db.delete(role)
        self.db.commit()
        
        return True

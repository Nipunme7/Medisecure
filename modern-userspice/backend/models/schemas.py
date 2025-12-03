"""
Pydantic schemas for API requests and responses
"""

from typing import Optional, List, Dict
from datetime import datetime
from pydantic import BaseModel, EmailStr, validator


# Base schemas
class BaseSchema(BaseModel):
    """Base schema with common configuration"""
    class Config:
        from_attributes = True


# User schemas
class UserBase(BaseSchema):
    """Base user schema"""
    email: EmailStr
    username: str
    full_name: Optional[str] = None
    is_active: bool = True
    phone: Optional[str] = None


class UserCreate(UserBase):
    """Schema for creating a user"""
    password: str
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        return v


class UserUpdate(BaseSchema):
    """Schema for updating a user"""
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    password: Optional[str] = None
    
    @validator('password')
    def validate_password(cls, v):
        if v is not None and len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        return v


class UserResponse(UserBase):
    """Schema for user response"""
    id: int
    is_verified: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None


class UserWithRoles(UserResponse):
    """User response with roles"""
    roles: List['RoleResponse'] = []
    # Backward compatibility: clinical_trial_roles (deprecated, use plugin_roles instead)
    clinical_trial_roles: Optional[List[str]] = []
    # Dynamic plugin roles: maps plugin_name to list of role strings
    plugin_roles: Optional[Dict[str, List[str]]] = {}


# Role schemas
class RoleBase(BaseSchema):
    """Base role schema"""
    name: str
    description: Optional[str] = None
    is_active: bool = True


class RoleCreate(RoleBase):
    """Schema for creating a role"""
    plugin_name: Optional[str] = None  # Plugin that owns this role (None = core app)
    is_system_role: bool = False


class RoleUpdate(BaseSchema):
    """Schema for updating a role"""
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class RoleResponse(RoleBase):
    """Schema for role response"""
    id: int
    is_system_role: bool
    plugin_name: Optional[str] = None  # Plugin that created this role (None = core app)
    created_at: datetime
    updated_at: Optional[datetime] = None


class RoleWithPermissions(RoleResponse):
    """Role response with permissions"""
    permissions: List['PermissionResponse'] = []


# Permission schemas
class PermissionBase(BaseSchema):
    """Base permission schema"""
    name: str
    description: Optional[str] = None
    resource: Optional[str] = None
    action: Optional[str] = None


class PermissionCreate(PermissionBase):
    """Schema for creating a permission"""
    pass


class PermissionResponse(PermissionBase):
    """Schema for permission response"""
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None


# Tenant schemas
class TenantBase(BaseSchema):
    """Base tenant schema"""
    name: str
    slug: str
    description: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    website: Optional[str] = None


class TenantCreate(TenantBase):
    """Schema for creating a tenant"""
    max_users: int = 100
    
    @validator('slug')
    def validate_slug(cls, v):
        if not v.replace('-', '').replace('_', '').isalnum():
            raise ValueError('Slug must contain only alphanumeric characters, hyphens, and underscores')
        return v.lower()


class TenantUpdate(BaseSchema):
    """Schema for updating a tenant"""
    name: Optional[str] = None
    description: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    website: Optional[str] = None
    max_users: Optional[int] = None


class TenantResponse(TenantBase):
    """Schema for tenant response"""
    id: int
    is_active: bool
    is_verified: bool
    max_users: int
    user_count: int
    created_at: datetime
    updated_at: Optional[datetime] = None


# Authentication schemas
class LoginRequest(BaseSchema):
    """Schema for login request"""
    email: EmailStr
    password: str


class LoginResponse(BaseSchema):
    """Schema for login response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class RegisterRequest(BaseSchema):
    """Schema for registration request"""
    email: EmailStr
    username: str
    password: str
    full_name: Optional[str] = None
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        return v


class TokenRefreshRequest(BaseSchema):
    """Schema for token refresh request"""
    refresh_token: str


class TokenRefreshResponse(BaseSchema):
    """Schema for token refresh response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


# User-Role association schemas
class UserRoleAssign(BaseSchema):
    """Schema for assigning a role to a user"""
    role_id: int


class UserRoleResponse(BaseSchema):
    """Schema for user-role association response"""
    id: int
    user_id: int
    role_id: int
    assigned_at: datetime
    role: RoleResponse


# User-Tenant association schemas
class UserTenantAssign(BaseSchema):
    """Schema for assigning a user to a tenant"""
    user_id: int
    is_admin: bool = False


class UserTenantResponse(BaseSchema):
    """Schema for user-tenant association response"""
    id: int
    user_id: int
    tenant_id: int
    is_admin: bool
    is_owner: bool
    joined_at: datetime
    user: UserResponse


# Update forward references
UserWithRoles.model_rebuild()
RoleWithPermissions.model_rebuild()

"""
Tenant model for multi-tenancy support
"""

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.db import Base


class Tenant(Base):
    """Tenant model for multi-tenancy support"""
    
    __tablename__ = "tenants"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    
    # Tenant configuration
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    max_users = Column(Integer, default=100)  # Maximum number of users allowed
    
    # Contact information
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(20), nullable=True)
    website = Column(String(500), nullable=True)
    
    # Address information
    address_line1 = Column(String(255), nullable=True)
    address_line2 = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    postal_code = Column(String(20), nullable=True)
    country = Column(String(100), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user_tenants = relationship("UserTenant", back_populates="tenant", cascade="all, delete-orphan")
    tenant_settings = relationship("TenantSetting", back_populates="tenant", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Tenant(id={self.id}, name='{self.name}', slug='{self.slug}')>"
    
    @property
    def users(self):
        """Get tenant users as a list"""
        return [user_tenant.user for user_tenant in self.user_tenants]
    
    @property
    def user_count(self):
        """Get the number of users in this tenant"""
        return len(self.user_tenants)


class UserTenant(Base):
    """Association model for user-tenant many-to-many relationship"""
    
    __tablename__ = "user_tenants"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    tenant_id = Column(Integer, ForeignKey('tenants.id'), nullable=False)
    
    # User role within this tenant
    is_admin = Column(Boolean, default=False)
    is_owner = Column(Boolean, default=False)
    
    # Timestamps
    joined_at = Column(DateTime(timezone=True), server_default=func.now())
    invited_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="user_tenants", foreign_keys=[user_id])
    tenant = relationship("Tenant", back_populates="user_tenants")
    inviter = relationship("User", foreign_keys=[invited_by], overlaps="user_tenants")
    
    def __repr__(self):
        return f"<UserTenant(user_id={self.user_id}, tenant_id={self.tenant_id})>"


class TenantSetting(Base):
    """Tenant-specific settings"""
    
    __tablename__ = "tenant_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey('tenants.id'), nullable=False)
    key = Column(String(100), nullable=False)
    value = Column(Text, nullable=True)
    value_type = Column(String(20), default='string')  # string, integer, boolean, json
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    tenant = relationship("Tenant", back_populates="tenant_settings")
    
    def __repr__(self):
        return f"<TenantSetting(tenant_id={self.tenant_id}, key='{self.key}', value='{self.value}')>"

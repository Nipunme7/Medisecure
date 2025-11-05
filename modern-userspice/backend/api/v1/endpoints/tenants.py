"""
Tenant management endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from sqlalchemy import func

from core.db import get_db
from models.schemas import TenantResponse
from models.tenant import Tenant

router = APIRouter()


@router.get("/", response_model=List[TenantResponse])
async def get_tenants(db: Session = Depends(get_db)):
    """Get all tenants"""
    tenants = db.query(Tenant).all()
    
    # Convert to TenantResponse format
    result = []
    for tenant in tenants:
        # Count users for this tenant
        user_count = db.query(func.count()).select_from(Tenant.__table__).scalar()
        
        result.append(TenantResponse(
            id=tenant.id,
            name=tenant.name,
            slug=tenant.slug,
            description=tenant.description,
            is_active=tenant.is_active,
            is_verified=tenant.is_verified,
            max_users=tenant.max_users,
            user_count=0,  # Placeholder for now
            contact_email=tenant.contact_email,
            contact_phone=tenant.contact_phone,
            website=tenant.website,
            created_at=tenant.created_at,
            updated_at=tenant.updated_at
        ))
    
    return result


@router.post("/")
async def create_tenant():
    """Create a new tenant"""
    # This will be implemented in Phase 2
    return {"message": "Create tenant endpoint - to be implemented"}


@router.get("/{tenant_id}")
async def get_tenant(tenant_id: str):
    """Get tenant by ID"""
    # This will be implemented in Phase 2
    return {"message": f"Get tenant {tenant_id} endpoint - to be implemented"}


@router.put("/{tenant_id}")
async def update_tenant(tenant_id: str):
    """Update tenant"""
    # This will be implemented in Phase 2
    return {"message": f"Update tenant {tenant_id} endpoint - to be implemented"}


@router.delete("/{tenant_id}")
async def delete_tenant(tenant_id: str):
    """Delete tenant"""
    # This will be implemented in Phase 2
    return {"message": f"Delete tenant {tenant_id} endpoint - to be implemented"}

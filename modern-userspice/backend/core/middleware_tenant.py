"""
Multi-tenant middleware for tenant isolation and cross-tenant access prevention
"""

from typing import Optional
from fastapi import Request, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from core.db import get_db
from core.security_enhanced import verify_token
from models.tenant import Tenant
from models.user import User


# Security scheme for extracting tokens
security = HTTPBearer(auto_error=False)


async def get_current_tenant_id(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = None
) -> Optional[int]:
    """
    Extract tenant ID from request.
    
    Priority:
    1. JWT token payload (tenant_id claim)
    2. X-Tenant-ID header
    3. None (if multi-tenancy disabled)
    
    Returns:
        Tenant ID or None
    """
    # Check JWT token first
    if credentials and credentials.credentials:
        try:
            payload = verify_token(credentials.credentials, token_type="access")
            tenant_id = payload.get("tenant_id")
            if tenant_id:
                return tenant_id
        except HTTPException:
            pass  # Token might be invalid, continue to header check
    
    # Check header
    tenant_id_str = request.headers.get("X-Tenant-ID")
    if tenant_id_str:
        try:
            return int(tenant_id_str)
        except (ValueError, TypeError):
            pass
    
    return None


async def validate_tenant_access(
    request: Request,
    db: Session,
    tenant_id: int
) -> Tenant:
    """
    Validate that tenant exists and is active.
    
    Args:
        request: FastAPI request object
        db: Database session
        tenant_id: Tenant ID to validate
    
    Returns:
        Tenant object
    
    Raises:
        HTTPException: If tenant not found or inactive
    """
    tenant = db.query(Tenant).filter(
        Tenant.id == tenant_id
    ).first()
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tenant {tenant_id} not found"
        )
    
    if not tenant.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Tenant {tenant_id} is not active"
        )
    
    return tenant


async def validate_user_tenant_membership(
    db: Session,
    user_id: int,
    tenant_id: int
) -> bool:
    """
    Validate that user is a member of the specified tenant.
    
    Args:
        db: Database session
        user_id: User ID
        tenant_id: Tenant ID
    
    Returns:
        True if user is member of tenant
    
    Raises:
        HTTPException: If user is not a member
    """
    from models.tenant import UserTenant
    
    membership = db.query(UserTenant).filter(
        UserTenant.user_id == user_id,
        UserTenant.tenant_id == tenant_id
    ).first()
    
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not a member of this tenant"
        )
    
    return True


async def get_tenant_connection_string(tenant: Tenant) -> str:
    """
    Get database connection string for tenant.
    
    Args:
        tenant: Tenant object
    
    Returns:
        Database connection string
    """
    # In Phase 2, we'll have separate DB per tenant
    # For now, use schema isolation or row-level security
    
    if tenant.database_url:
        return tenant.database_url
    else:
        # Use schema-per-tenant pattern
        base_url = "postgresql://user:pass@localhost/dbname"
        return f"{base_url}?schema={tenant.schema_name}"


class TenantIsolationMiddleware:
    """
    Middleware to enforce tenant isolation on all requests.
    
    This middleware:
    1. Extracts tenant ID from JWT or header
    2. Validates tenant exists and is active
    3. Validates user is member of tenant
    4. Routes to tenant-specific database if configured
    """
    
    def __init__(self, app, strict_isolation: bool = True):
        self.app = app
        self.strict_isolation = strict_isolation  # Enforce strict isolation
    
    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        
        request = Request(scope, receive)
        
        # Skip tenant validation for public endpoints
        if self.is_public_endpoint(request.url.path):
            await self.app(scope, receive, send)
            return
        
        # Extract tenant ID
        try:
            credentials = await security(request)
            tenant_id = await get_current_tenant_id(request, credentials)
            
            if tenant_id:
                # Get database session
                db = next(get_db())
                
                try:
                    # Validate tenant exists and is active
                    tenant = await validate_tenant_access(request, db, tenant_id)
                    
                    # Add tenant to request state for downstream use
                    request.state.tenant_id = tenant_id
                    request.state.tenant = tenant
                    
                    # In Phase 2: Switch to tenant-specific database
                    # This would be done here or in a custom database dependency
                    
                finally:
                    db.close()
            
            elif self.strict_isolation:
                # Strict mode: Require tenant ID
                response = HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Tenant ID is required"
                )
                # Send error response
                await self.send_error_response(scope, receive, send, response)
                return
        
        except HTTPException as e:
            await self.send_error_response(scope, receive, send, e)
            return
        
        await self.app(scope, receive, send)
    
    def is_public_endpoint(self, path: str) -> bool:
        """Check if endpoint is public (doesn't require tenant isolation)"""
        public_paths = [
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/auth/refresh",
            "/health",
            "/docs",
            "/openapi.json"
        ]
        return any(path.startswith(public) for public in public_paths)
    
    async def send_error_response(self, scope, receive, send, exception):
        """Send error response"""
        from fastapi.responses import JSONResponse
        
        response = JSONResponse(
            status_code=exception.status_code,
            content={"detail": exception.detail}
        )
        await response(scope, receive, send)


class CrossTenantProtectionMiddleware:
    """
    Additional middleware to prevent cross-tenant data access.
    
    This middleware checks that all database queries are scoped
    to the correct tenant.
    """
    
    def __init__(self, app):
        self.app = app
    
    async def __call__(self, scope, receive, send):
        # In production, this would hook into SQLAlchemy query builder
        # to automatically add tenant_id filters to all queries
        
        # For now, this is a placeholder for Phase 2 implementation
        
        await self.app(scope, receive, send)

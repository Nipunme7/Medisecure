# 🔐 RBAC Integration Plan: Phase-by-Phase Implementation Guide

## 📊 Executive Summary

This document outlines the integration of **Role-Based Access Control (RBAC)** features with **Multi-Tenancy** and **Security** enhancements across Phases 2-4 of the Modern UserSpice roadmap.

**Key Questions Answered:**
1. ✅ When to implement RBAC features (role creation, permission grouping, user assignment)?
2. ✅ How tenant isolation and role enforcement should work together?
3. ✅ When to integrate RBAC checks into multi-tenant middleware?
4. ✅ System-wide vs tenant-specific roles: Planning approach
5. ✅ Password resets, MFA, and audit logging: Timing and placement

---

## 🎯 Current State (End of Phase 1)

### ✅ Implemented
- **Basic RBAC**: Users → Roles → Permissions hierarchy
- **Role Management**: Create, update, delete roles
- **Permission System**: Fine-grained permissions (resource.action)
- **User Assignment**: Users can have multiple roles
- **Permission Checking**: `has_permission()` method on User model
- **Basic UI**: Role and user management pages in frontend

### ❌ Missing (Tenant-Aware)
- **Tenant-Scoped Roles**: Roles are global, not per-tenant
- **Tenant Membership Validation**: User-tenant relationship exists but not enforced
- **Middleware Integration**: `TenantIsolationMiddleware` exists but is NOT enabled
- **Tenant-Specific Permissions**: Same permissions across all tenants
- **Audit Logging**: No logging for role/permission changes
- **Password Reset**: Not implemented
- **MFA**: Not implemented

---

## 📅 Phase-by-Phase Integration Plan

---

## 🚀 **PHASE 2: Multi-Tenancy + RBAC Enhancement**

**Timeline**: Next 4-6 weeks
**Objective**: Make RBAC tenant-aware and enforce tenant isolation

### 2.1 Tenant-Aware RBAC Implementation (Week 1-2)

#### **Decision**: Implement tenant isolation and role enforcement TOGETHER
**Rationale**: 
- Cannot validate permissions without knowing tenant context
- Prevents cross-tenant permission bypass
- Ensures data isolation from authorization layer

#### **Tasks**:

**A. Add `tenant_id` to Role Model**
```python
# models/role.py
class Role(Base):
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    tenant_id = Column(Integer, ForeignKey('tenants.id'), nullable=True)  # NULL = system role
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    is_system_role = Column(Boolean, default=False)
    # ... rest of fields
    
    # Relationships
    tenant = relationship("Tenant", back_populates="roles")
    permissions = relationship("Permission", secondary=role_permissions)
```

**B. Add `tenant_id` to Permission Model**
```python
# models/role.py
class Permission(Base):
    __tablename__ = "permissions"
    
    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    tenant_id = Column(Integer, ForeignKey('tenants.id'), nullable=True)  # NULL = system permission
    resource = Column(String(100))  # 'users', 'roles', 'tenants'
    action = Column(String(50))     # 'create', 'read', 'update', 'delete'
    # ... rest of fields
    
    # Relationships
    tenant = relationship("Tenant", back_populates="permissions")
    roles = relationship("Role", secondary=role_permissions)
```

**C. Update User.has_permission() to be Tenant-Aware**
```python
# models/user.py
def has_permission(self, permission: str, tenant_id: int = None) -> bool:
    """Check if user has permission in a specific tenant"""
    # If no tenant specified, check if user has permission in ANY tenant
    if tenant_id is None:
        return any(
            role.has_permission(permission) 
            for role in self.roles
        )
    
    # Tenant-specific check
    for user_tenant in self.user_tenants:
        if user_tenant.tenant_id == tenant_id:
            # Check roles within this tenant
            for user_role in self.user_roles:
                if user_role.role.tenant_id == tenant_id or user_role.role.tenant_id is None:
                    if user_role.role.has_permission(permission):
                        return True
    return False
```

**D. Create Database Migration**
```bash
# Create migration for tenant_id additions
alembic revision --autogenerate -m "add_tenant_id_to_roles_and_permissions"
alembic upgrade head
```

### 2.2 Enable & Enhance Tenant Middleware (Week 2-3)

#### **Decision**: Integrate RBAC checks into tenant middleware at the START of Phase 2
**Rationale**:
- Middleware layer is the natural place to enforce both tenant isolation AND authorization
- Consistent security boundary across all endpoints
- Prevents unauthorized access before business logic runs

#### **Tasks**:

**A. Enable TenantIsolationMiddleware in main.py**
```python
# main.py
from core.middleware_tenant import TenantIsolationMiddleware

# Add after CORS middleware
app.add_middleware(
    TenantIsolationMiddleware,
    strict_isolation=False  # Set True in Phase 3
)
```

**B. Enhance Middleware with RBAC Checks**
```python
# core/middleware_tenant.py
async def enforce_rbac_permissions(request: Request):
    """Check if user has required permission for this endpoint"""
    current_user = request.state.current_user
    tenant_id = request.state.tenant_id
    endpoint_permission = get_endpoint_permission(request.url.path, request.method)
    
    if endpoint_permission:
        if not current_user.has_permission(endpoint_permission, tenant_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )

# Map endpoints to required permissions
ENDPOINT_PERMISSIONS = {
    ("/api/v1/users/", "GET"): "users.read",
    ("/api/v1/users/", "POST"): "users.create",
    ("/api/v1/users/{id}", "PUT"): "users.update",
    ("/api/v1/users/{id}", "DELETE"): "users.delete",
    ("/api/v1/roles/", "GET"): "roles.read",
    ("/api/v1/roles/", "POST"): "roles.create",
    # ... more mappings
}
```

**C. Create Permission Decorator**
```python
# core/decorators.py
from functools import wraps
from fastapi import Depends
from core.security_enhanced import get_current_user

def require_permission(permission: str):
    """Decorator to require specific permission"""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract current_user from dependencies
            current_user = kwargs.get('current_user')
            if not current_user:
                raise HTTPException(status_code=401, detail="Not authenticated")
            
            # Get tenant_id from request state
            tenant_id = kwargs.get('tenant_id')
            
            if not current_user.has_permission(permission, tenant_id):
                raise HTTPException(
                    status_code=403,
                    detail=f"Missing required permission: {permission}"
                )
            return await func(*args, **kwargs)
        return wrapper
    return decorator
```

### 2.3 Tenant-Specific vs System Roles (Week 3-4)

#### **Decision**: Implement BOTH system-wide AND tenant-specific roles
**Rationale**:
- **System roles** (e.g., "Super Admin") need global access for platform management
- **Tenant roles** (e.g., "Hospital Admin", "Doctor") are specific to each organization
- Provides flexibility for multi-tenant SaaS scenarios

#### **Implementation Strategy**:

**A. System Roles (tenant_id = NULL)**
- **Super Admin**: Full platform access, manage tenants
- **Platform Admin**: Manage tenants, but limited access
- **Auditor**: Read-only access across all tenants

**B. Tenant-Specific Roles (tenant_id = X)**
- **Tenant Admin**: Full access within own tenant
- **Tenant Manager**: Most permissions within tenant
- **Tenant User**: Basic permissions
- **Custom Roles**: Tenant can create their own roles

**C. Permission Hierarchy**
```python
# core/permissions.py
SYSTEM_PERMISSIONS = {
    "tenants.create": "Create new tenants",
    "tenants.read": "View tenant information",
    "tenants.update": "Update tenant settings",
    "tenants.delete": "Delete tenants",
}

TENANT_PERMISSIONS = {
    "users.create": "Create users in tenant",
    "users.read": "View users in tenant",
    "users.update": "Update users in tenant",
    "users.delete": "Delete users in tenant",
    "roles.create": "Create roles in tenant",
    "roles.read": "View roles in tenant",
    # ... more
}

# All permissions for seeding
ALL_PERMISSIONS = {**SYSTEM_PERMISSIONS, **TENANT_PERMISSIONS}
```

### 2.4 Enhanced Role Management APIs (Week 4-5)

#### **Tasks**:

**A. Update Role Creation to be Tenant-Aware**
```python
# api/v1/endpoints/roles.py
@router.post("/", response_model=RoleWithPermissions)
async def create_role(
    role_data: RoleCreate,
    current_user: User = Depends(get_current_user),
    tenant_id: int = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    # Validate user has 'roles.create' permission in this tenant
    if not current_user.has_permission("roles.create", tenant_id):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    # Create role with tenant_id
    role = Role(
        name=role_data.name,
        description=role_data.description,
        tenant_id=tenant_id,  # Tenant-scoped
        is_active=True,
        is_system_role=False
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    
    return role
```

**B. Filter Roles by Tenant**
```python
@router.get("/", response_model=List[RoleWithPermissions])
async def get_roles(
    current_user: User = Depends(get_current_user),
    tenant_id: int = Depends(get_current_tenant_id),
    db: Session = Depends(get_db),
    include_system: bool = False
):
    # Get tenant-specific roles
    query = db.query(Role).filter(Role.tenant_id == tenant_id)
    
    # Optionally include system roles
    if include_system and current_user.has_permission("system.admin"):
        query = query.union(db.query(Role).filter(Role.tenant_id.is_(None)))
    
    return query.all()
```

### 2.5 Summary: Phase 2 RBAC Deliverables
- ✅ Roles are tenant-scoped (`tenant_id` field)
- ✅ Permissions are tenant-scoped
- ✅ Middleware enforces both tenant isolation AND permission checks
- ✅ Both system and tenant-specific roles supported
- ✅ Enhanced role management APIs
- ✅ Permission decorators for endpoint-level checks

---

## 🔒 **PHASE 3: Production Hardening + Password/MFA**

**Timeline**: Weeks 5-8
**Objective**: Production-ready security features

### 3.1 Password Reset & Account Recovery (Week 5-6)

#### **Decision**: Implement password reset in Phase 3
**Rationale**:
- Phase 2 focuses on core RBAC integration
- Password reset adds complexity (email verification, token management)
- Better suited after tenant isolation is stable

#### **Tasks**:

**A. Password Reset Flow**
```python
# models/user.py - Add fields
reset_token = Column(String(255), nullable=True)
reset_token_expires = Column(DateTime, nullable=True)

# api/v1/endpoints/auth.py
@router.post("/password/reset-request")
async def request_password_reset(email: str, db: Session = Depends(get_db)):
    """Request password reset"""
    user = db.query(User).filter(User.email == email).first()
    if user:
        # Generate reset token
        reset_token = secrets.token_urlsafe(32)
        user.reset_token = reset_token
        user.reset_token_expires = datetime.utcnow() + timedelta(hours=1)
        db.commit()
        
        # Send email (implement in services/email_service.py)
        send_password_reset_email(user.email, reset_token)
    
    # Always return success (prevent email enumeration)
    return {"message": "If email exists, reset link sent"}

@router.post("/password/reset")
async def reset_password(
    reset_data: PasswordResetRequest,
    db: Session = Depends(get_db)
):
    """Reset password with token"""
    user = db.query(User).filter(
        User.reset_token == reset_data.token,
        User.reset_token_expires > datetime.utcnow()
    ).first()
    
    if not user:
        raise HTTPException(400, "Invalid or expired reset token")
    
    # Update password
    user.hashed_password = get_password_hash(reset_data.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    
    return {"message": "Password reset successful"}
```

### 3.2 Multi-Factor Authentication (MFA) (Week 6-7)

#### **Decision**: Implement MFA in Phase 3
**Rationale**:
- MFA requires additional UI components and verification logic
- Better to add after core RBAC is stable
- Can be optional at first (user choice)

#### **Tasks**:

**A. Add MFA Fields to User Model**
```python
# models/user.py
mfa_enabled = Column(Boolean, default=False)
mfa_secret = Column(String(255), nullable=True)  # TOTP secret
backup_codes = Column(JSON, nullable=True)  # Backup codes
```

**B. TOTP Implementation**
```python
# services/mfa_service.py
import pyotp
from io import BytesIO
import qrcode

def generate_mfa_secret(user: User) -> dict:
    """Generate MFA secret for user"""
    secret = pyotp.random_base32()
    user.mfa_secret = secret
    user.mfa_enabled = False  # Not enabled until verified
    
    # Generate QR code
    totp = pyotp.TOTP(secret)
    provisioning_uri = totp.provisioning_uri(
        name=user.email,
        issuer_name="Modern UserSpice"
    )
    
    qr = qrcode.make(provisioning_uri)
    img_buffer = BytesIO()
    qr.save(img_buffer, format='PNG')
    img_buffer.seek(0)
    
    return {
        "secret": secret,
        "qr_code": base64.b64encode(img_buffer.getvalue()).decode(),
        "backup_codes": generate_backup_codes()
    }

def verify_mfa_code(user: User, code: str) -> bool:
    """Verify MFA code"""
    totp = pyotp.TOTP(user.mfa_secret)
    return totp.verify(code, valid_window=1)
```

**C. MFA Login Flow**
```python
# api/v1/endpoints/auth.py
@router.post("/login")
async def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    """Login with optional MFA"""
    user = authenticate_user(credentials.email, credentials.password, db)
    
    if user.mfa_enabled:
        # Return partial token (needs MFA verification)
        partial_token = create_partial_token(user)
        return {
            "requires_mfa": True,
            "mfa_token": partial_token
        }
    
    # Normal login
    return create_full_login_response(user)

@router.post("/verify-mfa")
async def verify_mfa(
    mfa_data: MFAVerificationRequest,
    db: Session = Depends(get_db)
):
    """Verify MFA code and complete login"""
    user = get_user_from_partial_token(mfa_data.mfa_token)
    
    if not verify_mfa_code(user, mfa_data.code):
        raise HTTPException(400, "Invalid MFA code")
    
    # Complete login
    return create_full_login_response(user)
```

### 3.3 Audit Logging for RBAC Changes (Week 7-8)

#### **Decision**: Implement audit logging in Phase 3
**Rationale**:
- Critical for compliance (HIPAA, SOC 2)
- Required to track all permission and role changes
- Needed before production deployment

#### **Tasks**:

**A. Create AuditLog Model**
```python
# models/audit.py
class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Who
    user_id = Column(Integer, ForeignKey('users.id'))
    tenant_id = Column(Integer, ForeignKey('tenants.id'))
    ip_address = Column(String(45))
    user_agent = Column(String(500))
    
    # What
    action = Column(String(100))  # 'user.role.added', 'role.permission.removed'
    resource_type = Column(String(100))  # 'User', 'Role', 'Permission'
    resource_id = Column(Integer)
    
    # Changes
    old_values = Column(JSON)
    new_values = Column(JSON)
    
    # Result
    status = Column(String(20))  # 'success', 'failure'
    error_message = Column(Text)
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    tenant = relationship("Tenant")
```

**B. Audit Logging Service**
```python
# services/audit_service.py
def log_rbac_change(
    db: Session,
    user: User,
    action: str,
    resource_type: str,
    resource_id: int,
    old_values: dict = None,
    new_values: dict = None
):
    """Log RBAC-related changes"""
    audit_log = AuditLog(
        user_id=user.id,
        tenant_id=get_current_tenant_id(),
        ip_address=get_client_ip(),
        user_agent=get_user_agent(),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        old_values=old_values,
        new_values=new_values,
        status="success"
    )
    db.add(audit_log)
    db.commit()
```

**C. Automatic Logging for Role/Permission Changes**
```python
# Hook into role assignment changes
@event.listens_for(UserRole, 'after_insert')
def log_role_assignment(mapper, connection, target):
    """Log when role is assigned to user"""
    # Log this in audit_service
    log_rbac_change(
        action="user.role.added",
        resource_type="User",
        resource_id=target.user_id,
        new_values={"role_id": target.role_id}
    )

@event.listens_for(RolePermissions, 'after_delete')
def log_permission_removal(mapper, connection, target):
    """Log when permission is removed from role"""
    log_rbac_change(
        action="role.permission.removed",
        resource_type="Role",
        resource_id=target.role_id,
        old_values={"permission_id": target.permission_id}
    )
```

### 3.4 Summary: Phase 3 Deliverables
- ✅ Password reset functionality
- ✅ Multi-factor authentication (TOTP)
- ✅ Comprehensive audit logging for RBAC changes
- ✅ Automatic logging on role/permission changes
- ✅ HIPAA-compliant audit trail

---

## 🏥 **PHASE 4: Compliance & Advanced Features**

**Timeline**: Weeks 9-12
**Objective**: Enterprise compliance and advanced RBAC features

### 4.1 HIPAA-Compliant RBAC Auditing (Week 9-10)

#### **Tasks**:

**A. HIPAA Audit Requirements**
- ✅ All access to PHI (Protected Health Information) logged
- ✅ User access reports (who accessed what, when)
- ✅ Failed access attempts logged
- ✅ Role changes require dual approval
- ✅ De-identification of PHI in logs

**B. Advanced Audit Reports**
```python
# api/v1/endpoints/audit.py
@router.get("/audit/user-access-report")
async def generate_user_access_report(
    user_id: int,
    start_date: datetime,
    end_date: datetime,
    db: Session = Depends(get_db)
):
    """HIPAA requirement: User access reports"""
    audits = db.query(AuditLog).filter(
        AuditLog.user_id == user_id,
        AuditLog.timestamp.between(start_date, end_date),
        AuditLog.resource_type.in_(['User', 'Patient', 'Record'])  # PHI resources
    ).all()
    
    return {
        "user_id": user_id,
        "period": {"start": start_date, "end": end_date},
        "total_accesses": len(audits),
        "accesses": audits
    }
```

### 4.2 Role Hierarchy & Inheritance (Week 10-11)

#### **Decision**: Implement role hierarchy in Phase 4
**Rationale**:
- Advanced feature for complex organizations
- Requires stable RBAC foundation
- Used by enterprise customers

#### **Tasks**:

**A. Add Parent Role to Role Model**
```python
# models/role.py
class Role(Base):
    # ... existing fields
    parent_role_id = Column(Integer, ForeignKey('roles.id'), nullable=True)
    
    # Self-referential relationship
    parent_role = relationship("Role", remote_side=[id], back_populates="child_roles")
    child_roles = relationship("Role", back_populates="parent_role")
```

**B. Implement Permission Inheritance**
```python
def get_all_permissions(role: Role, db: Session) -> List[Permission]:
    """Get permissions including inherited from parent roles"""
    permissions = set(role.permissions)
    
    # Get parent role permissions
    if role.parent_role:
        parent_permissions = get_all_permissions(role.parent_role, db)
        permissions.update(parent_permissions)
    
    return list(permissions)
```

### 4.3 Attribute-Based Access Control (ABAC) (Week 11-12)

#### **Decision**: Add ABAC in Phase 4
**Rationale**:
- Complements RBAC for fine-grained access
- Example: "Users can only edit their own records"
- Advanced enterprise feature

#### **Tasks**:

**A. Create Policy Engine**
```python
# core/abac.py
class ABACPolicy:
    """Attribute-Based Access Control policy"""
    
    def evaluate(self, user: User, resource: dict, action: str) -> bool:
        """Evaluate if user can perform action on resource"""
        # Example policy: Users can only update their own records
        if action == "update" and resource.get("owner_id") == user.id:
            return True
        
        # Example: Doctors can read patient records they're assigned to
        if action == "read" and user.has_role("doctor"):
            if resource.get("assigned_doctor_id") == user.id:
                return True
        
        return False
```

**B. Integrate with Permission Check**
```python
# models/user.py
def has_permission(self, permission: str, tenant_id: int, resource: dict = None) -> bool:
    """Check permission with ABAC support"""
    # Check RBAC first
    rbac_allowed = self._has_rbac_permission(permission, tenant_id)
    
    if not rbac_allowed:
        return False
    
    # If resource provided, check ABAC
    if resource:
        abac_policy = ABACPolicy()
        return abac_policy.evaluate(self, resource, permission.split(".")[-1])
    
    return True
```

### 4.4 Summary: Phase 4 Deliverables
- ✅ HIPAA-compliant audit logging
- ✅ Role hierarchy and inheritance
- ✅ Attribute-Based Access Control (ABAC)
- ✅ Advanced audit reports
- ✅ Compliance-ready system

---

## 📊 **INTEGRATION TIMELINE SUMMARY**

| Phase | Weeks | RBAC Features | Rationale |
|-------|-------|---------------|-----------|
| **Phase 2** | 1-5 | Tenant-aware RBAC, middleware integration, system vs tenant roles | Foundation for multi-tenant RBAC |
| **Phase 3** | 6-8 | Password reset, MFA, audit logging | Production security & compliance basics |
| **Phase 4** | 9-12 | HIPAA compliance, role hierarchy, ABAC | Enterprise & advanced features |

---

## 🎯 **KEY DECISIONS & RATIONALE**

### ✅ **Tenant Isolation + RBAC Together** (Phase 2)
**Why**: Cannot enforce permissions without tenant context. Prevents cross-tenant access.

### ✅ **Middleware-First Approach** (Phase 2)
**Why**: Centralized security boundary. Enforce permissions at API boundary before business logic.

### ✅ **System + Tenant Roles** (Phase 2)
**Why**: Platform admins need global access. Tenants need their own role hierarchy.

### ✅ **Password Reset in Phase 3**
**Why**: Adds complexity (email, tokens). Better after RBAC foundation is stable.

### ✅ **MFA in Phase 3**
**Why**: Important security feature but requires UI work. Phase 3 focuses on hardening.

### ✅ **Audit Logging in Phase 3**
**Why**: Critical for compliance. Must be in place before production.

### ✅ **Advanced Features in Phase 4**
**Why**: Role hierarchy and ABAC are enterprise features. Stabilize core RBAC first.

---

## 🚀 **Next Steps: Start Phase 2**

**Immediate Actions**:
1. Add `tenant_id` to Role and Permission models
2. Update User.has_permission() to be tenant-aware
3. Enable TenantIsolationMiddleware in main.py
4. Create database migration
5. Update role management APIs

**Questions?** Review this plan and let me know if you want to adjust any timing or prioritization!


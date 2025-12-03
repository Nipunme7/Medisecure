"""
Initialize default data for the application
"""

from sqlalchemy.orm import Session
from models.role import Role, Permission, UserRole
from models.user import User
from models.tenant import Tenant
from core.security import get_password_hash


def create_default_permissions(db: Session):
    """Create default permissions"""
    permissions = [
        # User permissions
        {"name": "users.create", "description": "Create users", "resource": "users", "action": "create"},
        {"name": "users.read", "description": "Read users", "resource": "users", "action": "read"},
        {"name": "users.update", "description": "Update users", "resource": "users", "action": "update"},
        {"name": "users.delete", "description": "Delete users", "resource": "users", "action": "delete"},
        
        # Role permissions
        {"name": "roles.create", "description": "Create roles", "resource": "roles", "action": "create"},
        {"name": "roles.read", "description": "Read roles", "resource": "roles", "action": "read"},
        {"name": "roles.update", "description": "Update roles", "resource": "roles", "action": "update"},
        {"name": "roles.delete", "description": "Delete roles", "resource": "roles", "action": "delete"},
        
        # Tenant permissions
        {"name": "tenants.create", "description": "Create tenants", "resource": "tenants", "action": "create"},
        {"name": "tenants.read", "description": "Read tenants", "resource": "tenants", "action": "read"},
        {"name": "tenants.update", "description": "Update tenants", "resource": "tenants", "action": "update"},
        {"name": "tenants.delete", "description": "Delete tenants", "resource": "tenants", "action": "delete"},
        
        # System permissions
        {"name": "system.admin", "description": "System administration", "resource": "system", "action": "admin"},
        {"name": "system.settings", "description": "System settings", "resource": "system", "action": "settings"},
    ]
    
    for perm_data in permissions:
        existing_perm = db.query(Permission).filter(Permission.name == perm_data["name"]).first()
        if not existing_perm:
            permission = Permission(**perm_data)
            db.add(permission)
    
    db.commit()
    print("✅ Default permissions created")


def create_default_roles(db: Session):
    """Create default roles with permissions"""
    # Get permissions
    permissions = db.query(Permission).all()
    perm_dict = {perm.name: perm for perm in permissions}
    
    roles = [
        {
            "name": "admin",
            "description": "System Administrator",
            "is_system_role": True,
            "permissions": [
                "users.create", "users.read", "users.update", "users.delete",
                "roles.create", "roles.read", "roles.update", "roles.delete",
                "tenants.create", "tenants.read", "tenants.update", "tenants.delete",
                "system.admin", "system.settings"
            ]
        },
        {
            "name": "user",
            "description": "Regular User",
            "is_system_role": True,
            "permissions": [
                "users.read",
                "roles.read",
                "tenants.read"
            ]
        },
        {
            "name": "guest",
            "description": "Guest User",
            "is_system_role": True,
            "permissions": [
                "users.read"
            ]
        }
    ]
    
    for role_data in roles:
        existing_role = db.query(Role).filter(Role.name == role_data["name"]).first()
        if not existing_role:
            permissions_list = role_data.pop("permissions")
            role = Role(**role_data, plugin_name=None)  # Core roles have no plugin_name
            db.add(role)
            db.commit()
            db.refresh(role)
            
            # Add permissions to role
            for perm_name in permissions_list:
                if perm_name in perm_dict:
                    role.permissions.append(perm_dict[perm_name])
            
            db.commit()
        else:
            # Update existing role to ensure plugin_name is None for core roles
            if existing_role.plugin_name is not None:
                existing_role.plugin_name = None
                db.commit()
    
    print("✅ Default roles created")


def create_default_admin_user(db: Session):
    """Create default admin user"""
    existing_admin = db.query(User).filter(User.email == "admin@modernuserspice.com").first()
    if not existing_admin:
        admin_user = User(
            email="admin@modernuserspice.com",
            username="admin",
            hashed_password=get_password_hash("admin123"),
            full_name="System Administrator",
            is_active=True,
            is_superuser=True,
            is_verified=True
        )
        
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        
        # Assign admin role
        admin_role = db.query(Role).filter(Role.name == "admin").first()
        if admin_role:
            user_role = UserRole(user_id=admin_user.id, role_id=admin_role.id)
            db.add(user_role)
            db.commit()
        
        print("✅ Default admin user created (admin@modernuserspice.com / admin123)")
    else:
        print("✅ Default admin user already exists")


def create_default_tenant(db: Session):
    """Create default tenant"""
    existing_tenant = db.query(Tenant).filter(Tenant.slug == "default").first()
    if not existing_tenant:
        default_tenant = Tenant(
            name="Default Tenant",
            slug="default",
            description="Default tenant for the system",
            contact_email="admin@modernuserspice.com",
            is_active=True,
            is_verified=True,
            max_users=1000
        )
        
        db.add(default_tenant)
        db.commit()
        db.refresh(default_tenant)
        
        print("✅ Default tenant created")
    else:
        print("✅ Default tenant already exists")


def init_default_data(db: Session):
    """Initialize all default data"""
    print("🚀 Initializing default data...")
    
    create_default_permissions(db)
    create_default_roles(db)
    create_default_admin_user(db)
    create_default_tenant(db)
    
    print("✅ Default data initialization completed")

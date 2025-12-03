"""
Clinical plugin permissions and roles initialization
"""
from sqlalchemy.orm import Session
from models.role import Role, Permission, UserRole
from typing import List, Dict, Any


def create_clinical_permissions(db: Session):
    """Create clinical plugin-specific permissions"""
    permissions_data = [
        {
            "name": "clinical.access",
            "description": "Access the Clinical Trials module",
            "resource": "clinical",
            "action": "access"
        },
        {
            "name": "clinical.trials.create",
            "description": "Create new clinical trials",
            "resource": "clinical_trials",
            "action": "create"
        },
        {
            "name": "clinical.trials.read",
            "description": "Read clinical trial details",
            "resource": "clinical_trials",
            "action": "read"
        },
        {
            "name": "clinical.trials.update",
            "description": "Update clinical trial details",
            "resource": "clinical_trials",
            "action": "update"
        },
        {
            "name": "clinical.trials.delete",
            "description": "Delete clinical trials",
            "resource": "clinical_trials",
            "action": "delete"
        },
        {
            "name": "clinical.trials.manage",
            "description": "Assign/remove users and roles for trials",
            "resource": "clinical_trials",
            "action": "manage"
        },
        {
            "name": "clinical.trials.manage_users",
            "description": "Manage user-trial assignments and roles",
            "resource": "clinical_trials",
            "action": "manage_users"
        },
        {
            "name": "clinical.user_trials.read_all",
            "description": "Read all user-trial assignments (admin view)",
            "resource": "user_trial_roles",
            "action": "read_all"
        },
    ]

    for perm_data in permissions_data:
        existing_perm = db.query(Permission).filter(Permission.name == perm_data["name"]).first()
        if not existing_perm:
            permission = Permission(**perm_data)
            db.add(permission)
    
    db.commit()
    print("✅ Clinical permissions created/updated")


def create_clinical_roles(db: Session):
    """Create clinical plugin-specific roles"""
    # Get all clinical permissions
    permissions = db.query(Permission).filter(Permission.name.like("clinical.%")).all()
    perm_dict = {perm.name: perm for perm in permissions}

    roles_data = [
        {
            "name": "clinical_admin",
            "description": "Administrator for Clinical Trials module - Full access to all trials and system management",
            "is_system_role": False,
            "plugin_name": "clinical",  # Track that this is a clinical plugin role
            "permissions": [
                "clinical.access",
                "clinical.trials.create",
                "clinical.trials.read",
                "clinical.trials.update",
                "clinical.trials.delete",
                "clinical.trials.manage",
                "clinical.trials.manage_users",
                "clinical.user_trials.read_all"
            ]
        },
        {
            "name": "clinical_viewer",
            "description": "Viewer for Clinical Trials module - Read-only access to all trials",
            "is_system_role": False,
            "plugin_name": "clinical",  # Track that this is a clinical plugin role
            "permissions": [
                "clinical.access",
                "clinical.trials.read",
                "clinical.user_trials.read_all"
            ]
        }
        # Note: All other roles (principal_investigator, clinical_coordinator, data_analyst, etc.)
        # are trial-specific assignments only, not system roles.
        # They are defined in UserTrialRoleEnum in models.py and assigned per-trial.
    ]

    for role_data in roles_data:
        existing_role = db.query(Role).filter(Role.name == role_data["name"]).first()
        if not existing_role:
            # Create new role
            permissions_list = role_data.pop("permissions")
            role = Role(**role_data)
            db.add(role)
            db.commit()
            db.refresh(role)
            
            # Add permissions to role
            for perm_name in permissions_list:
                if perm_name in perm_dict:
                    role.permissions.append(perm_dict[perm_name])
            
            db.commit()
            print(f"✅ Created role: {role_data['name']}")
        else:
            # Update existing role - set plugin_name if not set
            if 'plugin_name' in role_data and existing_role.plugin_name != role_data['plugin_name']:
                existing_role.plugin_name = role_data['plugin_name']
                db.commit()
                print(f"✅ Updated role {role_data['name']}: set plugin_name to '{role_data['plugin_name']}'")
            
            # Update existing role permissions if needed
            permissions_to_add = [
                perm_name for perm_name in role_data["permissions"]
                if perm_name in perm_dict and perm_dict[perm_name] not in existing_role.permissions
            ]
            
            if permissions_to_add:
                for perm_name in permissions_to_add:
                    existing_role.permissions.append(perm_dict[perm_name])
                db.commit()
                print(f"✅ Updated role: {role_data['name']} (added {len(permissions_to_add)} permissions)")
            else:
                print(f"ℹ️  Role already exists: {role_data['name']}")
    
    print("✅ Clinical roles created/updated")


def init_clinical_plugin(db: Session):
    """Initialize clinical plugin permissions and roles"""
    print("🚀 Initializing Clinical plugin permissions and roles...")
    create_clinical_permissions(db)
    create_clinical_roles(db)
    print("✅ Clinical plugin permissions and roles initialized")


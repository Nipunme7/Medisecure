"""
Migration script to update existing roles with plugin_name
This should be run once to update existing roles in the database
"""
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from core.db import SessionLocal, init_db, Base
from models.role import Role
from models import user as user_model, role as role_model, tenant as tenant_model
# Import all models to satisfy SQLAlchemy relationships
from models.user import User
from models.tenant import Tenant

# Map of role names to their plugin names (None = core app)
ROLE_PLUGIN_MAPPING = {
    # Core roles (should be None)
    'admin': None,
    'user': None,
    'guest': None,
    
    # Clinical plugin roles
    'clinical_admin': 'clinical',
    'principal_investigator': 'clinical',
    'clinical_coordinator': 'clinical',
    'data_analyst': 'clinical',
}


def migrate_role_plugin_names():
    """Update existing roles with plugin_name"""
    db = SessionLocal()
    try:
        print("🔄 Starting role plugin_name migration...")
        print("=" * 70)
        
        # First, add the plugin_name column to the roles table if it doesn't exist
        print("📋 Checking if plugin_name column exists...")
        from sqlalchemy import inspect, text
        inspector = inspect(db.bind)
        columns = [col['name'] for col in inspector.get_columns('roles')]
        
        if 'plugin_name' not in columns:
            print("  ➕ Adding plugin_name column to roles table...")
            db.execute(text("ALTER TABLE roles ADD COLUMN plugin_name VARCHAR(100)"))
            db.commit()
            print("  ✅ plugin_name column added")
        else:
            print("  ✅ plugin_name column already exists")
        
        updated_count = 0
        skipped_count = 0
        
        # Update roles based on mapping
        for role_name, plugin_name in ROLE_PLUGIN_MAPPING.items():
            role = db.query(Role).filter(Role.name == role_name).first()
            if role:
                # Only update if plugin_name is different
                if role.plugin_name != plugin_name:
                    old_value = role.plugin_name
                    role.plugin_name = plugin_name
                    db.commit()
                    updated_count += 1
                    print(f"✅ Updated '{role_name}': {old_value} → {plugin_name}")
                else:
                    skipped_count += 1
                    print(f"⏭️  Skipped '{role_name}': already set to {plugin_name}")
            else:
                print(f"⚠️  Role '{role_name}' not found in database")
        
        # Handle roles not in mapping: infer plugin_name from name prefix
        print("\n🔍 Checking for other roles not in mapping...")
        all_roles = db.query(Role).all()
        for role in all_roles:
            if role.name not in ROLE_PLUGIN_MAPPING:
                # If plugin_name is None but name suggests it's from a plugin, set it
                # Check for common plugin name patterns (e.g., {plugin}_{role})
                if role.plugin_name is None and '_' in role.name:
                    parts = role.name.split('_')
                    # Common pattern: plugin_role (e.g., clinical_admin)
                    # Check if first part matches a known plugin
                    potential_plugin = parts[0]
                    # For now, only set if we're confident (like 'clinical_*')
                    if potential_plugin == 'clinical':
                        role.plugin_name = 'clinical'
                        db.commit()
                        updated_count += 1
                        print(f"✅ Auto-updated '{role.name}': None → {potential_plugin} (inferred from name)")
        
        print("\n" + "=" * 70)
        print(f"✅ Migration complete!")
        print(f"   Updated: {updated_count} roles")
        print(f"   Skipped: {skipped_count} roles (already correct)")
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    migrate_role_plugin_names()


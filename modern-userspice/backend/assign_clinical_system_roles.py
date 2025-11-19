"""
Assign clinical plugin system roles to users
"""
import sys
from pathlib import Path
import random

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(Path(__file__).parent))

from core.db import SessionLocal
from models import user as user_model, role as role_model
from models.role import UserRole

def assign_clinical_system_roles():
    """Assign clinical system roles to users"""
    db = SessionLocal()
    
    try:
        print('\n' + '='*70)
        print('🔧 ASSIGNING CLINICAL SYSTEM ROLES TO USERS')
        print('='*70 + '\n')
        
        # Get all active users
        users = db.query(user_model.User).filter(user_model.User.is_active == True).all()
        print(f"✅ Found {len(users)} active users")
        
        # Get clinical roles
        clinical_roles = {
            'clinical_admin': db.query(role_model.Role).filter(role_model.Role.name == 'clinical_admin').first(),
            'principal_investigator': db.query(role_model.Role).filter(role_model.Role.name == 'principal_investigator').first(),
            'clinical_coordinator': db.query(role_model.Role).filter(role_model.Role.name == 'clinical_coordinator').first(),
            'data_analyst': db.query(role_model.Role).filter(role_model.Role.name == 'data_analyst').first(),
        }
        
        print("\n📋 Available Clinical Roles:")
        for role_name, role_obj in clinical_roles.items():
            if role_obj:
                print(f"  ✅ {role_name}")
            else:
                print(f"  ❌ {role_name} - NOT FOUND")
                return False
        
        # Assign roles based on user characteristics
        print("\n👥 Assigning roles to users...")
        
        assignments_created = 0
        assignments_updated = 0
        
        for user in users:
            # Check existing clinical roles
            existing_clinical_roles = [
                ur.role.name for ur in user.user_roles 
                if ur.role.name in clinical_roles.keys()
            ]
            
            # Decide which role to assign based on user
            if user.is_superuser:
                # Superusers get clinical_admin
                role_to_assign = 'clinical_admin'
            elif user.username == 'admin':
                # Admin user gets clinical_admin
                role_to_assign = 'clinical_admin'
            else:
                # Other users get random appropriate roles
                # Weight towards coordinator and data_analyst for non-admins
                role_choices = ['principal_investigator', 'clinical_coordinator', 'data_analyst']
                role_to_assign = random.choice(role_choices)
            
            # Only assign if user doesn't already have a clinical role
            if not existing_clinical_roles:
                clinical_role = clinical_roles[role_to_assign]
                
                # Check if assignment already exists
                existing = db.query(UserRole).filter(
                    UserRole.user_id == user.id,
                    UserRole.role_id == clinical_role.id
                ).first()
                
                if not existing:
                    user_role = UserRole(
                        user_id=user.id,
                        role_id=clinical_role.id,
                        assigned_by=user.id  # Self-assigned or could use admin user ID
                    )
                    db.add(user_role)
                    assignments_created += 1
                    print(f"  ✅ {user.username}: Assigned {role_to_assign}")
                else:
                    print(f"  ℹ️  {user.username}: Already has {role_to_assign}")
                    assignments_updated += 1
            else:
                print(f"  ℹ️  {user.username}: Already has clinical role(s): {', '.join(existing_clinical_roles)}")
        
        db.commit()
        
        # Summary
        print('\n' + '='*70)
        print('📊 SUMMARY')
        print('='*70)
        
        print(f"\nAssignments:")
        print(f"  • New assignments: {assignments_created}")
        print(f"  • Already had roles: {assignments_updated}")
        
        # Show final state
        print(f"\n📋 Final User-Role Assignments:")
        print('─' * 70)
        for user in users:
            user_system_roles = [ur.role.name for ur in user.user_roles]
            clinical_roles_assigned = [r for r in user_system_roles if r in clinical_roles.keys()]
            all_roles = [r for r in user_system_roles if r not in ['admin', 'user', 'guest']]
            
            if clinical_roles_assigned:
                print(f"  ✅ {user.username}: {', '.join(clinical_roles_assigned)}")
            else:
                print(f"  ❌ {user.username}: No clinical system roles")
        
        print('\n' + '='*70)
        print('✅ CLINICAL SYSTEM ROLES ASSIGNED!')
        print('='*70)
        
        return True
        
    except Exception as e:
        print(f"\n❌ Error assigning roles: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = assign_clinical_system_roles()
    sys.exit(0 if success else 1)


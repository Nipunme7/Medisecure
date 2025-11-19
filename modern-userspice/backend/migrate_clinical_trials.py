"""
Migration script to fix clinical_trials table structure
"""
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(Path(__file__).parent))

from core.db import engine, SessionLocal, Base
from sqlalchemy import text, inspect
from sqlalchemy.schema import CreateTable

# Import models to register them
from models import user, role, tenant

# Import clinical models - this should work now with path setup
try:
    from plugins.clinical.backend import models as clinical_models
    print("✅ Clinical plugin models imported successfully")
except ImportError as e:
    print(f"❌ Error importing clinical models: {e}")
    print(f"Current path: {sys.path}")
    sys.exit(1)

def migrate_clinical_trials():
    """Migrate clinical_trials table to new structure"""
    db = SessionLocal()
    try:
        inspector = inspect(engine)
        
        print('\n' + '='*70)
        print('🔧 MIGRATING CLINICAL_TRIALS TABLE')
        print('='*70 + '\n')
        
        # Step 1: Check current state
        if 'clinical_trials' in inspector.get_table_names():
            current_columns = [col['name'] for col in inspector.get_columns('clinical_trials')]
            print(f"Current structure: {len(current_columns)} columns")
            print(f"Columns: {', '.join(current_columns)}")
            
            # Check if we need to migrate
            expected_columns = {'id', 'trial_id', 'title', 'description', 'location', 'status',
                               'start_date', 'end_date', 'enrollment_start_date', 'enrollment_end_date',
                               'protocol_number', 'nct_number', 'notes', 'is_active', 'created_at', 'updated_at'}
            
            needs_migration = set(current_columns) != expected_columns
            
            if needs_migration:
                print("\n⚠️  Table structure needs migration")
                
                # Step 2: Drop old table
                print("\nStep 1: Dropping old table...")
                try:
                    db.execute(text("PRAGMA foreign_keys=OFF"))
                    db.execute(text("DROP TABLE IF EXISTS clinical_trials"))
                    db.commit()
                    print("   ✅ Old table dropped")
                except Exception as e:
                    print(f"   ❌ Error dropping table: {e}")
                    db.rollback()
                    return False
                
                # Step 3: Recreate table with correct structure
                print("\nStep 2: Creating new table with correct structure...")
                try:
                    # Create table from model
                    clinical_models.ClinicalTrial.__table__.create(bind=engine, checkfirst=False)
                    print("   ✅ New table created")
                except Exception as e:
                    print(f"   ❌ Error creating table: {e}")
                    db.rollback()
                    return False
            else:
                print("\n✅ Table structure is already correct!")
                return True
        else:
            print("⚠️  Table doesn't exist, creating it...")
            try:
                clinical_models.ClinicalTrial.__table__.create(bind=engine, checkfirst=False)
                print("   ✅ Table created")
            except Exception as e:
                print(f"   ❌ Error creating table: {e}")
                return False
        
        # Step 4: Verify new structure
        print("\nStep 3: Verifying new structure...")
        inspector = inspect(engine)
        if 'clinical_trials' in inspector.get_table_names():
            new_columns = [col['name'] for col in inspector.get_columns('clinical_trials')]
            expected_columns = {'id', 'trial_id', 'title', 'description', 'location', 'status',
                               'start_date', 'end_date', 'enrollment_start_date', 'enrollment_end_date',
                               'protocol_number', 'nct_number', 'notes', 'is_active', 'created_at', 'updated_at'}
            
            actual_columns = set(new_columns)
            
            print(f"\nNew structure: {len(new_columns)} columns")
            print(f"Columns: {', '.join(sorted(new_columns))}")
            
            if actual_columns == expected_columns:
                print("\n✅ All expected columns present!")
                
                # Check old columns are gone
                old_columns = {'user_id', 'role', 'name'}
                if old_columns & actual_columns:
                    print(f"❌ Old columns still present: {', '.join(old_columns & actual_columns)}")
                    return False
                else:
                    print("✅ Old columns (user_id, role, name) removed!")
                    print("\n✅ Migration successful!")
                    return True
            else:
                missing = expected_columns - actual_columns
                extra = actual_columns - expected_columns
                if missing:
                    print(f"\n❌ Missing columns: {', '.join(missing)}")
                if extra:
                    print(f"⚠️  Extra columns: {', '.join(extra)}")
                return False
        else:
            print("❌ Table not found after creation!")
            return False
            
    except Exception as e:
        print(f"\n❌ Migration failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = migrate_clinical_trials()
    if success:
        print('\n' + '='*70)
        print('✅ MIGRATION COMPLETE!')
        print('='*70)
        sys.exit(0)
    else:
        print('\n' + '='*70)
        print('❌ MIGRATION FAILED!')
        print('='*70)
        sys.exit(1)


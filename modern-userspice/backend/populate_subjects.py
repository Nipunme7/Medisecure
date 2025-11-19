"""
Script to populate clinical_subjects table with sample data
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta
import random

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(Path(__file__).parent))

from core.db import SessionLocal
from models import user as user_model, role as role_model, tenant as tenant_model
from plugins.clinical.backend import models as clinical_models
from plugins.clinical.backend.models import ClinicalSubject, SubjectStatus

# Sample case IDs
CASE_ID_PREFIXES = ["CASE", "SUBJ", "PAT", "ID"]

STATUSES = [
    SubjectStatus.SCREENING,
    SubjectStatus.ENROLLED,
    SubjectStatus.ACTIVE,
    SubjectStatus.COMPLETED,
    SubjectStatus.WITHDRAWN,
]

GENDERS = ["Male", "Female", "Other", "Prefer not to say"]

def populate_subjects():
    """Populate database with sample clinical subjects"""
    db = SessionLocal()
    
    try:
        print("\n" + "="*70)
        print("🔧 POPULATING CLINICAL SUBJECTS DATA")
        print("="*70 + "\n")
        
        # Get all active trials
        trials = db.query(clinical_models.ClinicalTrial).filter(
            clinical_models.ClinicalTrial.is_active == True
        ).all()
        
        if not trials:
            print("❌ No active trials found in database!")
            return False
        
        print(f"✅ Found {len(trials)} active trials")
        
        # Generate subjects for each trial
        total_subjects = 0
        for trial in trials:
            # Generate 5-15 subjects per trial
            num_subjects = random.randint(5, 15)
            print(f"\n📋 Creating {num_subjects} subjects for trial {trial.trial_id}...")
            
            for i in range(num_subjects):
                prefix = random.choice(CASE_ID_PREFIXES)
                case_id = f"{prefix}-{trial.trial_id}-{str(i+1).zfill(3)}"
                subject_id = f"SUB-{trial.trial_id}-{str(i+1).zfill(3)}"
                
                # Check if case_id already exists
                existing = db.query(ClinicalSubject).filter(
                    ClinicalSubject.case_id == case_id
                ).first()
                
                if existing:
                    continue
                
                # Generate enrollment date (within last 6 months)
                base_date = datetime.now()
                days_ago = random.randint(1, 180)
                enrollment_date = base_date - timedelta(days=days_ago)
                
                subject = ClinicalSubject(
                    trial_id=trial.id,
                    case_id=case_id,
                    subject_id=subject_id,
                    enrollment_date=enrollment_date,
                    status=random.choice(STATUSES),
                    age_at_enrollment=random.randint(18, 80),
                    gender=random.choice(GENDERS),
                    notes=f"Subject enrolled on {enrollment_date.strftime('%Y-%m-%d')}",
                    is_active=True
                )
                
                db.add(subject)
                total_subjects += 1
                print(f"   ✅ Created subject {case_id} ({subject.status.value})")
        
        db.commit()
        print(f"\n✅ Created {total_subjects} clinical subjects")
        
        # Summary
        print('\n' + '='*70)
        print('📊 SUMMARY')
        print('='*70)
        
        total_in_db = db.query(ClinicalSubject).filter(ClinicalSubject.is_active == True).count()
        print(f"Total Active Subjects: {total_in_db}")
        
        # Show breakdown by trial
        print(f"\nSubjects by Trial:")
        for trial in trials:
            count = db.query(ClinicalSubject).filter(
                ClinicalSubject.trial_id == trial.id,
                ClinicalSubject.is_active == True
            ).count()
            if count > 0:
                print(f"  • {trial.trial_id}: {count} subjects")
        
        # Show breakdown by status
        print(f"\nSubjects by Status:")
        for status in STATUSES:
            count = db.query(ClinicalSubject).filter(
                ClinicalSubject.status == status,
                ClinicalSubject.is_active == True
            ).count()
            if count > 0:
                print(f"  • {status.value}: {count}")
        
        print('\n' + '='*70)
        print('✅ DATA POPULATION COMPLETE!')
        print('='*70)
        
        return True
        
    except Exception as e:
        print(f"\n❌ Error populating data: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = populate_subjects()
    sys.exit(0 if success else 1)


"""
Populate database with sample clinical trial data and role assignments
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
# Import all models to register them properly
from models import user as user_model, role as role_model, tenant as tenant_model
from plugins.clinical.backend import models as clinical_models
from plugins.clinical.backend.models import ClinicalTrial, UserTrialRole as UserTrialRoleModel
import enum

# Sample data
TRIAL_TITLES = [
    "Phase III Study of COVID-19 Vaccine Efficacy",
    "Diabetes Medication Safety and Efficacy Trial",
    "Cardiovascular Disease Prevention Study",
    "Cancer Immunotherapy Treatment Protocol",
    "Mental Health Intervention Research",
    "Pediatric Asthma Management Study",
    "Hypertension Treatment Comparison",
    "Obesity Treatment Effectiveness Trial",
    "Alzheimer's Disease Early Detection Study",
    "Chronic Pain Management Research"
]

LOCATIONS = [
    "Mayo Clinic, Rochester, MN",
    "Johns Hopkins Hospital, Baltimore, MD",
    "Massachusetts General Hospital, Boston, MA",
    "Cleveland Clinic, Cleveland, OH",
    "Stanford Medical Center, Palo Alto, CA",
    "NYU Langone Health, New York, NY",
    "Duke University Hospital, Durham, NC",
    "UCLA Medical Center, Los Angeles, CA",
    "University of Chicago Medical Center, Chicago, IL",
    "Brigham and Women's Hospital, Boston, MA"
]

STATUSES = [
    clinical_models.TrialStatus.PLANNING,
    clinical_models.TrialStatus.RECRUITING,
    clinical_models.TrialStatus.ACTIVE,
    clinical_models.TrialStatus.ACTIVE,
    clinical_models.TrialStatus.COMPLETED
]

# Get enum class from the model
# The enum is used in UserTrialRoleModel.role column
RoleEnum = UserTrialRoleModel.role.property.columns[0].type.enum_class

ROLES = [
    RoleEnum.PRINCIPAL_INVESTIGATOR,
    RoleEnum.CLINICAL_COORDINATOR,
    RoleEnum.DATA_COORDINATOR,
    RoleEnum.RESEARCH_ASSISTANT,
    RoleEnum.DATA_ANALYST,
    RoleEnum.MONITOR
]

def generate_trial_id(index):
    """Generate a trial ID"""
    return f"CT-2024-{str(index).zfill(4)}"

def generate_dates():
    """Generate random dates for trials"""
    base_date = datetime.now()
    start_offset = random.randint(-180, 180)  # ±6 months
    start_date = base_date + timedelta(days=start_offset)
    end_date = start_date + timedelta(days=random.randint(180, 730))  # 6-24 months
    enrollment_start = start_date - timedelta(days=random.randint(30, 90))
    enrollment_end = start_date + timedelta(days=random.randint(30, 180))
    
    return {
        'start_date': start_date if random.random() > 0.2 else None,
        'end_date': end_date if random.random() > 0.3 else None,
        'enrollment_start_date': enrollment_start if random.random() > 0.2 else None,
        'enrollment_end_date': enrollment_end if random.random() > 0.3 else None
    }

def populate_clinical_data():
    """Populate database with sample clinical trial data"""
    db = SessionLocal()
    
    try:
        print('\n' + '='*70)
        print('🔧 POPULATING CLINICAL TRIAL DATA')
        print('='*70 + '\n')
        
        # Get all users
        users = db.query(user_model.User).filter(user_model.User.is_active == True).all()
        if not users:
            print("❌ No active users found in database!")
            return False
        
        print(f"✅ Found {len(users)} active users")
        
        # Get all trials (if any exist)
        existing_trials = db.query(clinical_models.ClinicalTrial).all()
        
        # Create clinical trials
        num_trials = random.randint(5, 10)
        print(f"\n📋 Creating {num_trials} clinical trials...")
        
        trials_created = []
        for i in range(num_trials):
            trial_data = {
                'trial_id': generate_trial_id(len(existing_trials) + i + 1),
                'title': random.choice(TRIAL_TITLES),
                'description': f"This is a comprehensive clinical trial studying the efficacy and safety of the intervention. The study involves multiple phases and extensive data collection.",
                'location': random.choice(LOCATIONS),
                'status': random.choice(STATUSES),
                'protocol_number': f"PROT-{random.randint(1000, 9999)}-{random.randint(100, 999)}",
                'nct_number': f"NCT{random.randint(10000000, 99999999)}" if random.random() > 0.5 else None,
                'notes': f"Study initiated on {datetime.now().strftime('%Y-%m-%d')}. Regular monitoring required.",
                'is_active': True if random.random() > 0.2 else False
            }
            
            # Add dates
            dates = generate_dates()
            trial_data.update(dates)
            
            trial = clinical_models.ClinicalTrial(**trial_data)
            db.add(trial)
            trials_created.append(trial)
        
        db.commit()
        print(f"✅ Created {len(trials_created)} clinical trials")
        
        # Refresh trials to get IDs
        for trial in trials_created:
            db.refresh(trial)
        
        # Assign users to trials with roles
        print(f"\n👥 Assigning users to trials with roles...")
        
        assignments_created = 0
        for trial in trials_created:
            # Assign 2-4 users per trial
            num_users = random.randint(2, min(4, len(users)))
            selected_users = random.sample(users, num_users)
            
            # Make sure at least one PI per trial
            roles_to_assign = [RoleEnum.PRINCIPAL_INVESTIGATOR] + random.sample(ROLES, num_users - 1)
            random.shuffle(roles_to_assign)
            
            for idx, user in enumerate(selected_users):
                # Check if assignment already exists
                existing = db.query(clinical_models.UserTrialRole).filter(
                    clinical_models.UserTrialRole.user_id == user.id,
                    clinical_models.UserTrialRole.trial_id == trial.id
                ).first()
                
                if not existing:
                    assignment = clinical_models.UserTrialRole(
                        user_id=user.id,
                        trial_id=trial.id,
                        role=roles_to_assign[idx],
                        assigned_by=random.choice(users).id if users else None,
                        is_active=True,
                        notes=f"Assigned on {datetime.now().strftime('%Y-%m-%d')}"
                    )
                    db.add(assignment)
                    assignments_created += 1
                    
                    print(f"   ✅ User {user.username} → Trial {trial.trial_id} ({roles_to_assign[idx].value})")
        
        db.commit()
        print(f"\n✅ Created {assignments_created} user-trial-role assignments")
        
        # Summary
        print('\n' + '='*70)
        print('📊 SUMMARY')
        print('='*70)
        
        total_trials = db.query(clinical_models.ClinicalTrial).count()
        total_assignments = db.query(clinical_models.UserTrialRole).count()
        
        print(f"Total Clinical Trials: {total_trials}")
        print(f"Total User-Trial-Role Assignments: {total_assignments}")
        
        # Show breakdown by role
        print(f"\nRole Distribution:")
        for role_enum in ROLES:
            count = db.query(clinical_models.UserTrialRole).filter(clinical_models.UserTrialRole.role == role_enum).count()
            print(f"  • {role_enum.value}: {count}")
        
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
    success = populate_clinical_data()
    sys.exit(0 if success else 1)


"""
Clinical plugin routes - Simplified structure with user-trial-role system
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_
from typing import List, Optional

from core.db import get_db
from services.auth_service import AuthService
from models.user import User

from .schemas import (
    ClinicalTrialCreate, ClinicalTrialUpdate, ClinicalTrialResponse, ClinicalTrialWithUsers,
    UserTrialRoleCreate, UserTrialRoleUpdate, UserTrialRoleResponse, UserTrialRoleWithTrial,
    UserTrialsResponse,
    ClinicalSubjectCreate, ClinicalSubjectUpdate, ClinicalSubjectResponse, TrialSubjectsResponse
)
from .models import ClinicalTrial, UserTrialRole, TrialStatus, UserTrialRoleEnum
from .models import ClinicalSubject, SubjectStatus

router = APIRouter()
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """Get current authenticated user"""
    auth_service = AuthService(db)
    user = auth_service.get_current_user(credentials.credentials)
    return user


def check_permission(user: User, permission: str) -> bool:
    """Check if user has permission"""
    if user.is_superuser:
        return True
    return user.has_permission(permission)


def is_clinical_admin(user: User, db: Session) -> bool:
    """Check if user has clinical_admin system role (not trial-specific role)"""
    try:
        if user.is_superuser:
            return True
        
        # Use the User model's has_role method which handles role loading
        if user.has_role('clinical_admin') or user.has_role('clinicaladmin'):
            return True
        
        # Also check directly in case roles aren't loaded
        try:
            from sqlalchemy.orm import joinedload
            from models.role import UserRole, Role
            user_with_roles = db.query(User).options(
                joinedload(User.user_roles).joinedload(UserRole.role)
            ).filter(User.id == user.id).first()
            
            if user_with_roles:
                for user_role in user_with_roles.user_roles:
                    role_name = (user_role.role.name or '').lower().strip()
                    if role_name == 'clinical_admin' or role_name == 'clinicaladmin':
                        return True
        except Exception as e:
            print(f"⚠️ Error loading roles for user {user.id}: {e}")
        
        return False
    except Exception as e:
        # Log error but don't fail - return False for security
        print(f"⚠️ Error checking clinical_admin role for user {user.id}: {e}")
        import traceback
        traceback.print_exc()
        return False


# Health check endpoint
@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "plugin": "clinical"}


# ============================================================================
# CLINICAL TRIAL ENDPOINTS
# ============================================================================

@router.get("/trials", response_model=List[ClinicalTrialResponse])
async def get_trials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),  # Increased max limit to 500
    status: Optional[str] = None,
    location: Optional[str] = None
):
    """Get all clinical trials (filtered by user's access)"""
    print(f"🔍 GET TRIALS: User {current_user.id} ({current_user.username}) requesting trials")
    print(f"   is_superuser: {current_user.is_superuser}")
    
    if not check_permission(current_user, "clinical.trials.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Build query
    query = db.query(ClinicalTrial)
    
    # Check if user is clinical admin
    user_is_admin = is_clinical_admin(current_user, db)
    print(f"   is_clinical_admin: {user_is_admin}")
    
    # If not admin/superuser, filter to only trials user is assigned to
    # Clinical admins and superusers should see all trials
    if not current_user.is_superuser and not user_is_admin:
        print(f"   Filtering to only assigned trials for user {current_user.id}")
        query = query.join(UserTrialRole).filter(
            UserTrialRole.user_id == current_user.id,
            UserTrialRole.is_active == True
        )
    else:
        print(f"   ✅ User is admin/superuser - showing ALL trials")
    
    # Apply filters
    if status:
        try:
            trial_status = TrialStatus(status)
            query = query.filter(ClinicalTrial.status == trial_status)
        except ValueError:
            pass
    
    if location:
        query = query.filter(ClinicalTrial.location.ilike(f"%{location}%"))
    
    # Order by most recently created first (so new trials appear at top)
    # Handle NULL created_at by ordering NULLs last
    query = query.order_by(ClinicalTrial.created_at.desc().nullslast())
    
    # For SQLite, ensure we're seeing the latest committed data
    # Expire any cached objects and commit any pending transactions
    if "sqlite" in str(db.bind.url):
        db.expire_all()
        # Ensure we're not in a transaction that blocks seeing other commits
        db.commit()
    
    # Count total before pagination
    total_count = query.count()
    print(f"   📊 Total trials matching query (before pagination): {total_count}")
    
    # Apply pagination
    trials = query.offset(skip).limit(limit).all()
    
    print(f"   ✅ Returning {len(trials)} trials (skip={skip}, limit={limit})")
    if trials:
        print(f"   First trial: ID={trials[0].id}, trial_id={trials[0].trial_id}, created_at={trials[0].created_at}")
        print(f"   Last trial: ID={trials[-1].id}, trial_id={trials[-1].trial_id}, created_at={trials[-1].created_at}")
        print(f"   All trial_ids in response: {[t.trial_id for t in trials]}")
    else:
        print(f"   ⚠️ No trials returned!")
    
    return trials


@router.get("/trials/{trial_id}", response_model=ClinicalTrialWithUsers)
async def get_trial(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trial by ID with user roles"""
    if not check_permission(current_user, "clinical.trials.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Check if user has access to this trial
    trial = db.query(ClinicalTrial).options(
        joinedload(ClinicalTrial.user_trial_roles)
    ).filter(ClinicalTrial.id == trial_id).first()
    
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # If not admin, verify user is assigned to this trial
    if not current_user.is_superuser:
        user_assignment = db.query(UserTrialRole).filter(
            UserTrialRole.user_id == current_user.id,
            UserTrialRole.trial_id == trial_id,
            UserTrialRole.is_active == True
        ).first()
        
        if not user_assignment:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this trial"
            )
    
    return trial


@router.post("/trials", response_model=ClinicalTrialResponse, status_code=status.HTTP_201_CREATED)
async def create_trial(
    trial_data: ClinicalTrialCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new clinical trial - Admin only"""
    print(f"🔍 CREATE TRIAL: User {current_user.id} ({current_user.username}) attempting to create trial")
    print(f"   User is_superuser: {current_user.is_superuser}")
    
    is_admin = is_clinical_admin(current_user, db)
    print(f"   is_clinical_admin check: {is_admin}")
    
    if not is_admin:
        print(f"   ❌ Access denied - user is not a clinical admin")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can create trials"
        )
    
    print(f"   ✅ Access granted - proceeding with trial creation")
    print(f"   Trial data received: trial_id={trial_data.trial_id}, title={trial_data.title}, status={trial_data.status}")
    
    # Check if trial_id already exists
    existing_trial = db.query(ClinicalTrial).filter(ClinicalTrial.trial_id == trial_data.trial_id).first()
    if existing_trial:
        print(f"   ❌ Trial with ID '{trial_data.trial_id}' already exists")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trial with this ID already exists"
        )
    
    try:
        # Convert string enum to Enum type
        trial_dict = trial_data.dict()
        print(f"   Trial dict created: {list(trial_dict.keys())}")
        
        if 'status' in trial_dict and trial_dict['status']:
            try:
                trial_dict['status'] = TrialStatus(trial_dict['status'].lower())
                print(f"   Status converted: {trial_dict['status']}")
            except ValueError as e:
                print(f"   ❌ Invalid status value: {trial_dict['status']}")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid status: {trial_dict['status']}"
                )
        
        print(f"   Creating trial object...")
        trial = ClinicalTrial(**trial_dict)
        print(f"   Trial object created, adding to DB...")
        db.add(trial)
        try:
            db.commit()
            print(f"   ✅ Commit successful")
        except Exception as commit_error:
            print(f"   ❌ Commit failed: {commit_error}")
            db.rollback()
            raise
        
        # Flush and refresh to get the ID
        db.flush()
        db.refresh(trial)
        print(f"   ✅ Trial created successfully with ID: {trial.id}, trial_id: {trial.trial_id}")
        
        # Force a fresh query in a new session to verify it's actually in the database
        from core.db import SessionLocal
        verify_db = SessionLocal()
        try:
            verify_trial = verify_db.query(ClinicalTrial).filter(ClinicalTrial.id == trial.id).first()
            if verify_trial:
                print(f"   ✅ Verification: Trial {trial.id} exists in DB with trial_id: {verify_trial.trial_id}, created_at: {verify_trial.created_at}")
            else:
                print(f"   ❌ WARNING: Trial {trial.id} NOT found in DB after commit!")
            
            # Also count total trials in fresh session
            total_trials = verify_db.query(ClinicalTrial).count()
            print(f"   📊 Total trials in database: {total_trials}")
        finally:
            verify_db.close()
        
        return trial
    except Exception as e:
        print(f"   ❌ Error creating trial: {str(e)}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create trial: {str(e)}"
        )


@router.put("/trials/{trial_id}", response_model=ClinicalTrialResponse)
async def update_trial(
    trial_id: int,
    trial_data: ClinicalTrialUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a clinical trial - Admin only"""
    print(f"🔍 UPDATE TRIAL: User {current_user.id} ({current_user.username}) attempting to update trial {trial_id}")
    
    is_admin = is_clinical_admin(current_user, db)
    if not is_admin:
        print(f"   ❌ Access denied - user is not a clinical admin")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can update trials"
        )
    
    print(f"   ✅ Access granted - proceeding with trial update")
    
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Update trial fields
    update_data = trial_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        # Convert string enum to Enum type if needed
        if field == 'status' and value is not None:
            value = TrialStatus(value)
        setattr(trial, field, value)
    
    db.commit()
    db.refresh(trial)
    
    return trial


@router.delete("/trials/{trial_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trial(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a clinical trial - Admin only"""
    print(f"🔍 DELETE TRIAL: User {current_user.id} ({current_user.username}) attempting to delete trial {trial_id}")
    
    is_admin = is_clinical_admin(current_user, db)
    if not is_admin:
        print(f"   ❌ Access denied - user is not a clinical admin")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can delete trials"
        )
    
    print(f"   ✅ Access granted - proceeding with trial deletion")
    
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    db.delete(trial)
    db.commit()
    
    return None


# ============================================================================
# USER TRIAL ROLE ENDPOINTS (JOIN TABLE)
# ============================================================================

@router.get("/user-trials", response_model=UserTrialsResponse)
async def get_user_trials(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    user_id: Optional[int] = None
):
    """
    Get all trials for a user with their roles
    Filters and joins tables to show user's trial records
    """
    if not check_permission(current_user, "clinical.trials.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Use provided user_id or current user's id
    target_user_id = user_id if user_id and current_user.is_superuser else current_user.id
    
    # If not admin trying to access another user's data
    if user_id and user_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own trial records"
        )
    
    # Join user_trial_roles with clinical_trials, filtered by user_id
    user_trial_roles = db.query(UserTrialRole).options(
        joinedload(UserTrialRole.trial)
    ).filter(
        UserTrialRole.user_id == target_user_id,
        UserTrialRole.is_active == True
    ).all()
    
    return UserTrialsResponse(
        user_id=target_user_id,
        trials=user_trial_roles
    )


@router.get("/trials/{trial_id}/users", response_model=List[UserTrialRoleResponse])
async def get_trial_users(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all users assigned to a trial with their roles"""
    if not check_permission(current_user, "clinical.trials.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Get all user roles for this trial
    user_roles = db.query(UserTrialRole).options(
        joinedload(UserTrialRole.user)
    ).filter(
        UserTrialRole.trial_id == trial_id,
        UserTrialRole.is_active == True
    ).all()
    
    return user_roles


@router.post("/trials/{trial_id}/assign-role", response_model=UserTrialRoleResponse, status_code=status.HTTP_201_CREATED)
async def assign_user_to_trial(
    trial_id: int,
    assignment_data: UserTrialRoleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Assign a user to a trial with a specific role - Admin only"""
    try:
        print(f"🔍 ASSIGN USER TO TRIAL: User {current_user.id} assigning user {assignment_data.user_id} to trial {trial_id}")
        print(f"   Assignment data received: {assignment_data.dict()}")
        print(f"   Trial ID from path: {trial_id}")
    except Exception as e:
        print(f"   ⚠️ Error parsing assignment data: {e}")
        import traceback
        traceback.print_exc()
    
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can assign users to trials"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Verify user exists
    user = db.query(User).filter(User.id == assignment_data.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if assignment already exists
    existing_assignment = db.query(UserTrialRole).filter(
        UserTrialRole.user_id == assignment_data.user_id,
        UserTrialRole.trial_id == trial_id,
        UserTrialRole.is_active == True
    ).first()
    
    if existing_assignment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already assigned to this trial"
        )
    
    try:
        # Convert string enum to Enum type
        assignment_dict = assignment_data.dict()
        print(f"   Assignment dict: {assignment_dict}")
        assignment_dict['trial_id'] = trial_id
        assignment_dict['assigned_by'] = current_user.id
        
        if 'role' in assignment_dict and assignment_dict['role']:
            try:
                assignment_dict['role'] = UserTrialRoleEnum(assignment_dict['role'])
                print(f"   Role converted to enum: {assignment_dict['role']}")
            except ValueError as e:
                print(f"   ❌ Invalid role value: {assignment_dict['role']}")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid role: {assignment_dict['role']}"
                )
        
        print(f"   Creating UserTrialRole with: {assignment_dict}")
        user_trial_role = UserTrialRole(**assignment_dict)
        db.add(user_trial_role)
        db.commit()
        db.refresh(user_trial_role)
        print(f"   ✅ Assignment created successfully with ID: {user_trial_role.id}")
        
        return user_trial_role
    except Exception as e:
        print(f"   ❌ Error creating assignment: {str(e)}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create assignment: {str(e)}"
        )


@router.put("/user-trials/{assignment_id}", response_model=UserTrialRoleResponse)
async def update_user_trial_role(
    assignment_id: int,
    update_data: UserTrialRoleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a user's role in a trial - Admin only"""
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can update user assignments"
        )
    
    user_trial_role = db.query(UserTrialRole).filter(UserTrialRole.id == assignment_id).first()
    if not user_trial_role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    
    # Update fields
    update_dict = update_data.dict(exclude_unset=True)
    for field, value in update_dict.items():
        # Convert string enum to Enum type if needed
        if field == 'role' and value is not None:
            value = UserTrialRoleEnum(value)
        setattr(user_trial_role, field, value)
    
    db.commit()
    db.refresh(user_trial_role)
    
    return user_trial_role


@router.get("/trials/{trial_id}/subjects", response_model=TrialSubjectsResponse)
async def get_trial_subjects(
    trial_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all subjects for a specific trial with their case IDs"""
    if not check_permission(current_user, "clinical.trials.read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # If not admin, verify user is assigned to this trial
    if not current_user.is_superuser:
        user_assignment = db.query(UserTrialRole).filter(
            UserTrialRole.user_id == current_user.id,
            UserTrialRole.trial_id == trial_id,
            UserTrialRole.is_active == True
        ).first()
        
        if not user_assignment:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have access to this trial"
            )
    
    # Get all active subjects for this trial
    subjects = db.query(ClinicalSubject).filter(
        ClinicalSubject.trial_id == trial_id,
        ClinicalSubject.is_active == True
    ).order_by(ClinicalSubject.case_id).all()
    
    return TrialSubjectsResponse(
        trial_id=trial_id,
        total_subjects=len(subjects),
        subjects=subjects
    )


@router.delete("/user-trials/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_user_from_trial(
    assignment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove a user from a trial (deactivate assignment) - Admin only"""
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can remove user assignments"
        )
    
    user_trial_role = db.query(UserTrialRole).filter(UserTrialRole.id == assignment_id).first()
    if not user_trial_role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )
    
    # Deactivate instead of delete
    user_trial_role.is_active = False
    db.commit()
    
    return None


# Subject Management Endpoints
@router.post("/trials/{trial_id}/subjects", response_model=ClinicalSubjectResponse, status_code=status.HTTP_201_CREATED)
async def create_subject(
    trial_id: int,
    subject_data: ClinicalSubjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new subject (case ID) for a trial - Admin only"""
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can create subjects"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Verify trial_id matches
    if subject_data.trial_id != trial_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trial ID mismatch"
        )
    
    # Check if case_id already exists
    existing_subject = db.query(ClinicalSubject).filter(
        ClinicalSubject.case_id == subject_data.case_id
    ).first()
    
    if existing_subject:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Case ID already exists"
        )
    
    # Convert status string to enum if provided
    status_enum = None
    if subject_data.status:
        try:
            status_enum = SubjectStatus(subject_data.status.lower())
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {subject_data.status}"
            )
    
    # Create subject
    subject = ClinicalSubject(
        trial_id=trial_id,
        case_id=subject_data.case_id,
        subject_id=subject_data.subject_id,
        enrollment_date=subject_data.enrollment_date,
        status=status_enum or SubjectStatus.SCREENING,
        age_at_enrollment=subject_data.age_at_enrollment,
        gender=subject_data.gender,
        notes=subject_data.notes,
        is_active=subject_data.is_active
    )
    
    db.add(subject)
    db.commit()
    db.refresh(subject)
    
    return subject


@router.put("/trials/{trial_id}/subjects/{subject_id}", response_model=ClinicalSubjectResponse)
async def update_subject(
    trial_id: int,
    subject_id: int,
    subject_data: ClinicalSubjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a subject (case ID) - Admin only"""
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can update subjects"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Get subject
    subject = db.query(ClinicalSubject).filter(
        ClinicalSubject.id == subject_id,
        ClinicalSubject.trial_id == trial_id
    ).first()
    
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Update fields
    if subject_data.subject_id is not None:
        subject.subject_id = subject_data.subject_id
    if subject_data.enrollment_date is not None:
        subject.enrollment_date = subject_data.enrollment_date
    if subject_data.status is not None:
        try:
            subject.status = SubjectStatus(subject_data.status.lower())
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {subject_data.status}"
            )
    if subject_data.age_at_enrollment is not None:
        subject.age_at_enrollment = subject_data.age_at_enrollment
    if subject_data.gender is not None:
        subject.gender = subject_data.gender
    if subject_data.notes is not None:
        subject.notes = subject_data.notes
    if subject_data.is_active is not None:
        subject.is_active = subject_data.is_active
    
    db.commit()
    db.refresh(subject)
    
    return subject


@router.delete("/trials/{trial_id}/subjects/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subject(
    trial_id: int,
    subject_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete (deactivate) a subject (case ID) - Admin only"""
    if not is_clinical_admin(current_user, db):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clinical administrators can delete subjects"
        )
    
    # Verify trial exists
    trial = db.query(ClinicalTrial).filter(ClinicalTrial.id == trial_id).first()
    if not trial:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trial not found"
        )
    
    # Get subject
    subject = db.query(ClinicalSubject).filter(
        ClinicalSubject.id == subject_id,
        ClinicalSubject.trial_id == trial_id
    ).first()
    
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    # Deactivate instead of delete
    subject.is_active = False
    db.commit()
    
    return None

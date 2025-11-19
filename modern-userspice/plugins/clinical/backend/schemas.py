"""
Clinical plugin Pydantic schemas for request/response validation
"""

from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field


# Clinical Trial Schemas
class ClinicalTrialBase(BaseModel):
    """Base clinical trial schema"""
    trial_id: str = Field(..., description="Unique trial identifier")
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = "planning"
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    enrollment_start_date: Optional[datetime] = None
    enrollment_end_date: Optional[datetime] = None
    protocol_number: Optional[str] = None
    nct_number: Optional[str] = None
    notes: Optional[str] = None
    is_active: bool = True


class ClinicalTrialCreate(ClinicalTrialBase):
    """Schema for creating a clinical trial"""
    pass


class ClinicalTrialUpdate(BaseModel):
    """Schema for updating a clinical trial"""
    title: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    enrollment_start_date: Optional[datetime] = None
    enrollment_end_date: Optional[datetime] = None
    protocol_number: Optional[str] = None
    nct_number: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class ClinicalTrialResponse(ClinicalTrialBase):
    """Schema for clinical trial response"""
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


# User Trial Role Schemas
class UserTrialRoleBase(BaseModel):
    """Base user-trial-role schema"""
    user_id: int
    trial_id: int
    role: str
    is_active: bool = True
    notes: Optional[str] = None


class UserTrialRoleCreate(BaseModel):
    """Schema for creating a user-trial-role assignment"""
    user_id: int
    # trial_id comes from URL path parameter, not request body
    role: str
    is_active: bool = True
    notes: Optional[str] = None
    
    class Config:
        # Allow extra fields but ignore them
        extra = "forbid"


class UserTrialRoleUpdate(BaseModel):
    """Schema for updating a user-trial-role assignment"""
    role: Optional[str] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None


class UserTrialRoleResponse(UserTrialRoleBase):
    """Schema for user-trial-role response"""
    id: int
    assigned_date: datetime
    assigned_by: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


# Response schemas with relationships
class UserTrialRoleWithTrial(UserTrialRoleResponse):
    """User-trial-role with trial details"""
    trial: ClinicalTrialResponse


class ClinicalTrialWithUsers(ClinicalTrialResponse):
    """Clinical trial with user roles"""
    user_trial_roles: List[UserTrialRoleResponse] = []


class UserTrialsResponse(BaseModel):
    """Response schema for user's trials with roles"""
    user_id: int
    trials: List[UserTrialRoleWithTrial] = []
    
    class Config:
        from_attributes = True


# Clinical Subject Schemas
class ClinicalSubjectBase(BaseModel):
    """Base clinical subject schema"""
    trial_id: int
    case_id: str = Field(..., description="Unique case identifier")
    subject_id: Optional[str] = None
    enrollment_date: Optional[datetime] = None
    status: Optional[str] = "screening"
    age_at_enrollment: Optional[int] = None
    gender: Optional[str] = None
    notes: Optional[str] = None
    is_active: bool = True


class ClinicalSubjectCreate(ClinicalSubjectBase):
    """Schema for creating a clinical subject"""
    pass


class ClinicalSubjectUpdate(BaseModel):
    """Schema for updating a clinical subject"""
    subject_id: Optional[str] = None
    enrollment_date: Optional[datetime] = None
    status: Optional[str] = None
    age_at_enrollment: Optional[int] = None
    gender: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class ClinicalSubjectResponse(ClinicalSubjectBase):
    """Schema for clinical subject response"""
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class TrialSubjectsResponse(BaseModel):
    """Response schema for trial's subjects"""
    trial_id: int
    total_subjects: int
    subjects: List[ClinicalSubjectResponse] = []
    
    class Config:
        from_attributes = True


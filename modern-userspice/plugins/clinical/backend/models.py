"""
Clinical plugin database models - Simplified structure
"""

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.db import Base
import enum


class TrialStatus(str, enum.Enum):
    """Trial status"""
    PLANNING = "planning"
    RECRUITING = "recruiting"
    ACTIVE = "active"
    COMPLETED = "completed"
    TERMINATED = "terminated"
    SUSPENDED = "suspended"


class UserTrialRoleEnum(str, enum.Enum):
    """User roles in clinical trials"""
    PRINCIPAL_INVESTIGATOR = "principal_investigator"
    CLINICAL_COORDINATOR = "clinical_coordinator"
    DATA_COORDINATOR = "data_coordinator"
    RESEARCH_ASSISTANT = "research_assistant"
    DATA_ANALYST = "data_analyst"
    MONITOR = "monitor"


class ClinicalTrial(Base):
    """Clinical trial model"""
    
    __tablename__ = "clinical_trials"
    
    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    location = Column(String(255), nullable=True)
    status = Column(Enum(TrialStatus), default=TrialStatus.PLANNING, nullable=False)
    
    # Dates
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    enrollment_start_date = Column(DateTime, nullable=True)
    enrollment_end_date = Column(DateTime, nullable=True)
    
    # Additional data
    protocol_number = Column(String(100), nullable=True)
    nct_number = Column(String(20), nullable=True)  # ClinicalTrials.gov identifier
    
    # Metadata
    is_active = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user_trial_roles = relationship("UserTrialRole", back_populates="trial", cascade="all, delete-orphan")
    subjects = relationship("ClinicalSubject", back_populates="trial", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ClinicalTrial(id={self.id}, trial_id='{self.trial_id}', title='{self.title}')>"


class UserTrialRole(Base):
    """User-trial-role junction table - Links users to trials with specific roles"""
    
    __tablename__ = "user_trial_roles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False, index=True)
    trial_id = Column(Integer, ForeignKey('clinical_trials.id'), nullable=False, index=True)
    role = Column(Enum(UserTrialRoleEnum), nullable=False)
    
    # Additional metadata
    assigned_date = Column(DateTime(timezone=True), server_default=func.now())
    assigned_by = Column(Integer, ForeignKey('users.id'), nullable=True)
    is_active = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    trial = relationship("ClinicalTrial", back_populates="user_trial_roles")
    assigner = relationship("User", foreign_keys=[assigned_by])
    
    def __repr__(self):
        return f"<UserTrialRole(id={self.id}, user_id={self.user_id}, trial_id={self.trial_id}, role='{self.role}')>"


class SubjectStatus(str, enum.Enum):
    """Subject enrollment status"""
    SCREENING = "screening"
    ENROLLED = "enrolled"
    ACTIVE = "active"
    COMPLETED = "completed"
    WITHDRAWN = "withdrawn"
    LOST_TO_FOLLOWUP = "lost_to_followup"


class ClinicalSubject(Base):
    """Clinical trial subject/patient model - Stores case IDs and subject data"""
    
    __tablename__ = "clinical_subjects"
    
    id = Column(Integer, primary_key=True, index=True)
    trial_id = Column(Integer, ForeignKey('clinical_trials.id'), nullable=False, index=True)
    case_id = Column(String(50), unique=True, index=True, nullable=False)  # Unique case identifier
    subject_id = Column(String(50), nullable=True, index=True)  # Subject identifier within trial
    
    # Enrollment info
    enrollment_date = Column(DateTime, nullable=True)
    status = Column(Enum(SubjectStatus), default=SubjectStatus.SCREENING, nullable=False)
    
    # Basic demographics (HIPAA compliant - minimal PHI)
    age_at_enrollment = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    
    # Additional metadata
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    trial = relationship("ClinicalTrial", back_populates="subjects")
    
    def __repr__(self):
        return f"<ClinicalSubject(id={self.id}, case_id='{self.case_id}', trial_id={self.trial_id})>"


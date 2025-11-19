"""
Clinical plugin backend
"""

from .routes import router
from .models import ClinicalTrial, UserTrialRole, TrialStatus, UserTrialRole as UserTrialRoleEnum
from .models import ClinicalSubject, SubjectStatus
from .permissions import init_clinical_plugin

# Export router for plugin loader
__all__ = ["router", "ClinicalTrial", "UserTrialRole", "TrialStatus", "UserTrialRoleEnum", "ClinicalSubject", "SubjectStatus", "init_clinical_plugin"]

"""
Clinical plugin backend
"""

from .routes import router
from .models import ClinicalTrial, UserTrialRole, TrialStatus, UserTrialRole as UserTrialRoleEnum
from .models import ClinicalSubject, SubjectStatus
from .permissions import init_clinical_plugin

# Define plugin metadata
PLUGIN_METADATA = {
    "name": "clinical",
    "display_name": "Clinical Trials",
    "version": "1.0.0",
    "icon": "🏥",
    "custom_routes": [
        {
            "label": "Clinical Admin",
            "path": "/clinical/admin",
            "icon": "⚙️",
            "permission": "clinical.trials.admin",
            "component_name": "AdminPage"
        }
    ]
}

def get_plugin_metadata():
    """Return plugin metadata"""
    return PLUGIN_METADATA

# Export router for plugin loader
__all__ = ["router", "ClinicalTrial", "UserTrialRole", "TrialStatus", "UserTrialRoleEnum", "ClinicalSubject", "SubjectStatus", "init_clinical_plugin", "get_plugin_metadata", "PLUGIN_METADATA"]

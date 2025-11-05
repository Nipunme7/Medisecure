"""
Clinical plugin routes
"""

from fastapi import APIRouter

router = APIRouter()


@router.get("/patients")
async def get_patients():
    """Get all patients"""
    return {"message": "Clinical plugin - Get patients endpoint"}


@router.post("/patients")
async def create_patient():
    """Create a new patient"""
    return {"message": "Clinical plugin - Create patient endpoint"}


@router.get("/trials")
async def get_trials():
    """Get all clinical trials"""
    return {"message": "Clinical plugin - Get trials endpoint"}

"""
Inventory plugin routes
"""

from fastapi import APIRouter

router = APIRouter()


@router.get("/items")
async def get_items():
    """Get all inventory items"""
    return {"message": "Inventory plugin - Get items endpoint"}


@router.post("/items")
async def create_item():
    """Create a new inventory item"""
    return {"message": "Inventory plugin - Create item endpoint"}


@router.get("/categories")
async def get_categories():
    """Get all inventory categories"""
    return {"message": "Inventory plugin - Get categories endpoint"}

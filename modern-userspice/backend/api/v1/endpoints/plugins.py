"""
Plugin endpoints - returns plugin metadata for frontend
"""

from fastapi import APIRouter
from typing import List, Dict, Any
from pydantic import BaseModel

from core.plugin_loader import get_plugin_manager

router = APIRouter()


class PluginMenuItem(BaseModel):
    """Plugin menu item schema"""
    label: str
    path: str
    icon: str = "📦"
    permission: str = None


class PluginMetadata(BaseModel):
    """Plugin metadata schema"""
    name: str
    display_name: str
    version: str = "1.0.0"
    routes: List[Dict[str, Any]] = []
    menu: Dict[str, List[PluginMenuItem]] = {}


@router.get("/", response_model=List[PluginMetadata])
async def get_plugins():
    """Get all available plugins with their metadata"""
    plugin_manager = get_plugin_manager()
    plugins_metadata = []
    
    for plugin_name in plugin_manager.list_plugins():
        plugin = plugin_manager.get_plugin(plugin_name)
        
        # Get plugin routes
        plugin_routes = []
        for route in plugin_manager.get_plugin_routes():
            if route['plugin'] == plugin_name:
                plugin_routes.append({
                    "path": route['prefix'],
                    "component": "Dashboard"  # Default component name
                })
        
        # Build menu items from routes
        menu_items = []
        for route in plugin_routes:
            # Extract path after /plugins/{plugin_name}
            path_parts = route['path'].split('/')
            if len(path_parts) >= 3:
                route_path = '/' + '/'.join(path_parts[2:])  # Remove /plugins/{plugin_name}
                if route_path == '/' or route_path == '':
                    route_path = f"/{plugin_name}"
                
                menu_items.append(PluginMenuItem(
                    label=plugin_name.replace('_', ' ').title(),
                    path=route_path,
                    icon="🏥" if plugin_name == "clinical" else "📦"
                ))
        
        # Get display name (capitalize and replace underscores)
        display_name = plugin_name.replace('_', ' ').title()
        
        plugins_metadata.append(PluginMetadata(
            name=plugin_name,
            display_name=display_name,
            version="1.0.0",
            routes=plugin_routes,
            menu={"items": menu_items}
        ))
    
    return plugins_metadata


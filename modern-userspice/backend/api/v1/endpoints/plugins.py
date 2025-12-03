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
    component_name: str = None  # Optional: specific component to load (e.g., "AdminPage", "Dashboard")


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
        
        # Try to get plugin metadata from the plugin module
        plugin_metadata = None
        if plugin and 'backend_module' in plugin:
            backend_module = plugin['backend_module']
            # Check for get_plugin_metadata function or PLUGIN_METADATA constant
            if hasattr(backend_module, 'get_plugin_metadata'):
                try:
                    plugin_metadata = backend_module.get_plugin_metadata()
                except Exception as e:
                    print(f"⚠️  Error getting metadata for {plugin_name}: {e}")
            elif hasattr(backend_module, 'PLUGIN_METADATA'):
                plugin_metadata = backend_module.PLUGIN_METADATA
        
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
        # Get icon from metadata or use default
        default_icon = plugin_metadata.get('icon', '📦') if plugin_metadata else '📦'
        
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
                    icon=default_icon
                ))
        
        # Add custom routes from plugin metadata
        if plugin_metadata and 'custom_routes' in plugin_metadata:
            for custom_route in plugin_metadata['custom_routes']:
                menu_items.append(PluginMenuItem(
                    label=custom_route.get('label', ''),
                    path=custom_route.get('path', ''),
                    icon=custom_route.get('icon', default_icon),
                    permission=custom_route.get('permission'),
                    component_name=custom_route.get('component_name')
                ))
        
        # Get display name from metadata or generate from plugin name
        display_name = plugin_metadata.get('display_name', plugin_name.replace('_', ' ').title()) if plugin_metadata else plugin_name.replace('_', ' ').title()
        
        # Get version from metadata or use default
        version = plugin_metadata.get('version', '1.0.0') if plugin_metadata else '1.0.0'
        
        plugins_metadata.append(PluginMetadata(
            name=plugin_name,
            display_name=display_name,
            version=version,
            routes=plugin_routes,
            menu={"items": menu_items}
        ))
    
    return plugins_metadata


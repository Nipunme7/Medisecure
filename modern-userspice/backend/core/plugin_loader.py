"""
Plugin loading and registration system
"""

import os
import sys
import importlib
from typing import Dict, List, Any
from pathlib import Path

from core.config import settings

# Add project root to Python path to enable plugin imports
_project_root = Path(__file__).parent.parent.parent
if str(_project_root) not in sys.path:
    sys.path.insert(0, str(_project_root))


class PluginManager:
    """Manages plugin loading and registration"""
    
    def __init__(self):
        self.plugins: Dict[str, Any] = {}
        self.plugin_routes: List[Any] = []
        self.plugin_components: List[Any] = []
    
    def load_plugins(self):
        """Load all plugins from the plugins directory"""
        # Get plugins directory relative to backend (go up one level to project root)
        current_dir = Path(__file__).parent.parent.parent  # Go from backend/core/plugin_loader.py to project root
        plugins_dir = current_dir / "plugins"
        
        if not plugins_dir.exists():
            print(f"⚠️  Plugins directory not found at: {plugins_dir}")
            return
        
        for plugin_dir in plugins_dir.iterdir():
            if plugin_dir.is_dir() and not plugin_dir.name.startswith("."):
                self.load_plugin(plugin_dir.name)
    
    def load_plugin(self, plugin_name: str):
        """Load a specific plugin"""
        try:
            plugin_path = f"plugins.{plugin_name}"
            backend_loaded = False
            frontend_loaded = False
            
            # Load backend plugin
            backend_path = f"{plugin_path}.backend"
            if self._plugin_module_exists(backend_path):
                try:
                    backend_module = importlib.import_module(backend_path)
                    self._register_backend_plugin(plugin_name, backend_module)
                    backend_loaded = True
                except Exception as e:
                    print(f"⚠️  Failed to load backend for plugin '{plugin_name}': {e}")
            
            # Load frontend plugin
            frontend_path = f"{plugin_path}.frontend"
            if self._plugin_module_exists(frontend_path):
                try:
                    frontend_module = importlib.import_module(frontend_path)
                    self._register_frontend_plugin(plugin_name, frontend_module)
                    frontend_loaded = True
                except Exception as e:
                    print(f"⚠️  Failed to load frontend for plugin '{plugin_name}': {e}")
            
            # Only print success if at least one part was loaded
            if backend_loaded or frontend_loaded:
                parts = []
                if backend_loaded:
                    parts.append("backend")
                if frontend_loaded:
                    parts.append("frontend")
                print(f"✅ Plugin '{plugin_name}' loaded successfully ({', '.join(parts)})")
            # If neither loaded, silently skip (plugin directory might exist but not be a valid plugin)
            
        except Exception as e:
            # Only show error if it's not an ImportError (which is expected for missing modules)
            if not isinstance(e, ImportError):
                print(f"⚠️  Unexpected error loading plugin '{plugin_name}': {e}")
    
    def _plugin_module_exists(self, module_path: str) -> bool:
        """Check if plugin module exists"""
        try:
            importlib.import_module(module_path)
            return True
        except ImportError:
            return False
    
    def _register_backend_plugin(self, plugin_name: str, module: Any):
        """Register backend plugin routes and components"""
        self.plugins[plugin_name] = {
            "name": plugin_name,
            "backend_module": module,
            "type": "backend"
        }
        
        # Register routes if they exist
        if hasattr(module, "router"):
            self.plugin_routes.append({
                "plugin": plugin_name,
                "router": module.router,
                "prefix": f"/plugins/{plugin_name}"
            })
    
    def _register_frontend_plugin(self, plugin_name: str, module: Any):
        """Register frontend plugin components"""
        if plugin_name not in self.plugins:
            self.plugins[plugin_name] = {}
        
        self.plugins[plugin_name].update({
            "frontend_module": module,
            "type": "frontend"
        })
        
        # Register components if they exist
        if hasattr(module, "components"):
            self.plugin_components.append({
                "plugin": plugin_name,
                "components": module.components
            })
    
    def get_plugin_routes(self) -> List[Dict]:
        """Get all plugin routes"""
        return self.plugin_routes
    
    def get_plugin_components(self) -> List[Dict]:
        """Get all plugin components"""
        return self.plugin_components
    
    def get_plugin(self, plugin_name: str) -> Dict:
        """Get specific plugin"""
        return self.plugins.get(plugin_name, {})
    
    def list_plugins(self) -> List[str]:
        """List all loaded plugins"""
        return list(self.plugins.keys())


# Global plugin manager instance
plugin_manager = PluginManager()


def load_plugins():
    """Load all plugins"""
    plugin_manager.load_plugins()
    print(f"📦 Loaded {len(plugin_manager.list_plugins())} plugins")


def get_plugin_manager() -> PluginManager:
    """Get plugin manager instance"""
    return plugin_manager

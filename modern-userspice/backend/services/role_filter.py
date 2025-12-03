"""
Helper functions for filtering roles by loaded plugins
"""
from typing import List
from sqlalchemy.orm import Session
from models.role import Role
from core.plugin_loader import get_plugin_manager


def get_filtered_roles_query(db: Session, query=None):
    """
    Filter roles query to only include:
    - Core roles (plugin_name is None)
    - Roles from currently loaded plugins
    
    Args:
        db: Database session
        query: Optional base query (defaults to all roles)
    
    Returns:
        Filtered SQLAlchemy query
    """
    if query is None:
        query = db.query(Role)
    
    plugin_manager = get_plugin_manager()
    loaded_plugins = plugin_manager.list_plugins()
    
    # Build filter: plugin_name is None (core) OR plugin_name in loaded_plugins
    if loaded_plugins:
        # Core roles (plugin_name is None) OR roles from loaded plugins
        from sqlalchemy import or_
        filter_condition = or_(
            Role.plugin_name.is_(None),
            Role.plugin_name.in_(loaded_plugins)
        )
        return query.filter(filter_condition)
    else:
        # No plugins loaded, only return core roles
        return query.filter(Role.plugin_name.is_(None))


def filter_user_roles(user_roles: List[Role]) -> List[Role]:
    """
    Filter a list of user roles to only include roles from loaded plugins or core roles.
    
    Args:
        user_roles: List of Role objects assigned to a user
    
    Returns:
        Filtered list of Role objects
    """
    plugin_manager = get_plugin_manager()
    loaded_plugins = plugin_manager.list_plugins()
    
    filtered = []
    for role in user_roles:
        # Include if: core role (plugin_name is None) OR from loaded plugin
        if role.plugin_name is None or role.plugin_name in loaded_plugins:
            filtered.append(role)
    
    return filtered


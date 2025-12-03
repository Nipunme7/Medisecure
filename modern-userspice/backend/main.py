"""
Modern UserSpice - FastAPI Backend
Main application entry point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from core.config import settings
from core.db import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    print("🚀 Starting Modern UserSpice Backend...")
    
    # STEP 1: Load plugins FIRST (to import plugin models)
    # This ensures plugin models are registered with Base.metadata
    print("📦 Loading plugins...")
    from core.plugin_loader import load_plugins, get_plugin_manager
    load_plugins()
    
    # STEP 2: Register plugin routes
    print("🔌 Registering plugin routes...")
    plugin_manager = get_plugin_manager()
    for plugin_route in plugin_manager.get_plugin_routes():
        app.include_router(
            plugin_route['router'],
            prefix=plugin_route['prefix'],
            tags=[f"plugin-{plugin_route['plugin']}"]
        )
        print(f"✅ Registered routes for plugin: {plugin_route['plugin']}")
    
    # STEP 3: Initialize database (creates tables for core + plugins)
    print("🗄️  Initializing database...")
    await init_db()
    
    # STEP 4: Initialize plugin permissions and roles
    print("🔐 Initializing plugin permissions and roles...")
    from core.db import SessionLocal
    db = SessionLocal()
    try:
        # Dynamically initialize permissions for all loaded plugins
        plugin_manager = get_plugin_manager()
        for plugin_name in plugin_manager.list_plugins():
            plugin = plugin_manager.get_plugin(plugin_name)
            if plugin and 'backend_module' in plugin:
                backend_module = plugin['backend_module']
                # Check for init function (can be named init_{plugin_name}_plugin or init_plugin)
                init_function = None
                if hasattr(backend_module, f'init_{plugin_name}_plugin'):
                    init_function = getattr(backend_module, f'init_{plugin_name}_plugin')
                elif hasattr(backend_module, 'init_plugin'):
                    init_function = getattr(backend_module, 'init_plugin')
                elif hasattr(backend_module, 'permissions'):
                    # Check if permissions module has init function
                    try:
                        from importlib import import_module
                        permissions_module = import_module(f'plugins.{plugin_name}.backend.permissions')
                        if hasattr(permissions_module, f'init_{plugin_name}_plugin'):
                            init_function = getattr(permissions_module, f'init_{plugin_name}_plugin')
                        elif hasattr(permissions_module, 'init_plugin'):
                            init_function = getattr(permissions_module, 'init_plugin')
                    except ImportError:
                        pass
                
                if init_function:
                    try:
                        print(f"  🔐 Initializing {plugin_name} plugin permissions...")
                        
                        # Get roles count before initialization (to identify new roles)
                        from models.role import Role
                        roles_before = {r.name for r in db.query(Role).all()}
                        
                        # Run plugin initialization
                        init_function(db)
                        db.commit()  # Ensure changes are committed
                        
                        # Get roles after initialization and update plugin_name for new roles
                        roles_after = db.query(Role).all()
                        for role in roles_after:
                            # If role was created during init (not in before) and doesn't have plugin_name set
                            if role.name not in roles_before and role.plugin_name is None:
                                role.plugin_name = plugin_name
                                print(f"    📝 Set plugin_name='{plugin_name}' for role '{role.name}'")
                        
                        db.commit()
                        print(f"  ✅ {plugin_name} plugin permissions initialized")
                    except Exception as e:
                        print(f"  ⚠️  Failed to initialize {plugin_name} plugin permissions: {e}")
                        db.rollback()
    finally:
        db.close()
    
    print("✅ Backend started successfully!")
    
    yield
    
    # Shutdown
    print("🛑 Shutting down Modern UserSpice Backend...")


# Create FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="A modular, extensible user management framework",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS - Using FastAPI's built-in with ALL origins
print("🔧 Configuring CORS with allow_origins=['*']")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins
    allow_credentials=False,  # MUST be False when origins is "*"
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)
print("✅ CORS middleware added")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Welcome to Modern UserSpice API",
        "version": "0.1.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "modern-userspice-backend"}


# Include API routes
from api.v1.api import api_router
app.include_router(api_router, prefix=settings.API_V1_STR)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )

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
        # Initialize clinical plugin if it exists
        try:
            from plugins.clinical.backend.permissions import init_clinical_plugin
            init_clinical_plugin(db)
        except ImportError:
            print("⚠️  Clinical plugin not found, skipping initialization")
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

"""
Database configuration and session management
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from core.config import settings

# Create database engine
# For SQLite, use WAL mode for better concurrency
connect_args = {}
if "sqlite" in settings.DATABASE_URL:
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    poolclass=StaticPool if "sqlite" in settings.DATABASE_URL else None,
    connect_args=connect_args,
    echo=settings.DEBUG
)

# Enable WAL mode for SQLite (better concurrency and immediate visibility across connections)
if "sqlite" in settings.DATABASE_URL:
    from sqlalchemy import text
    with engine.connect() as conn:
        conn.execute(text("PRAGMA journal_mode=WAL"))
        conn.execute(text("PRAGMA synchronous=NORMAL"))
        conn.execute(text("PRAGMA foreign_keys=ON"))
        conn.commit()

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()


async def init_db():
    """Initialize database tables"""
    try:
        # Import all core models here to ensure they are registered
        from models import user, role, tenant
        
        # Import plugin models (plugins should be loaded before init_db)
        # This ensures plugin tables are registered with Base.metadata
        try:
            # Try to import clinical plugin models if plugin is installed
            from plugins.clinical.backend import models as clinical_models
            print("✅ Clinical plugin models imported")
        except ImportError:
            print("⚠️  Clinical plugin models not found (plugin may not be installed)")
        
        # Create all tables (core + plugins)
        Base.metadata.create_all(bind=engine)
        print("✅ Database initialized successfully")
        
        # List all tables for debugging
        print(f"📋 Created {len(Base.metadata.tables)} tables:")
        for table_name in Base.metadata.tables.keys():
            if table_name.startswith('clinical_') or table_name == 'user_trial_roles':
                print(f"  📋 Plugin table: {table_name}")
            elif table_name not in ['sqlite_sequence']:
                print(f"  📋 Core table: {table_name}")
        
        # Initialize default data
        from services.init_data import init_default_data
        db = SessionLocal()
        try:
            init_default_data(db)
        finally:
            db.close()
            
    except Exception as e:
        print(f"❌ Database initialization failed: {e}")
        raise


def get_db():
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_tenant_db(tenant_id: str):
    """Get tenant-specific database session"""
    # This will be implemented for multi-tenancy
    # For now, return the default database session
    return get_db()

"""
Configuration settings for Modern UserSpice
"""

from typing import List, Optional
from pydantic import validator
from pydantic_settings import BaseSettings
from decouple import config


class Settings(BaseSettings):
    """Application settings"""
    
    # Project
    PROJECT_NAME: str = "Modern UserSpice"
    VERSION: str = "0.1.0"
    DEBUG: bool = config("DEBUG", default=False, cast=bool)
    
    # API
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = config(
        "DATABASE_URL",
        default="sqlite:///./modern_userspice.db"
    )
    
    # Security
    SECRET_KEY: str = config(
        "SECRET_KEY",
        default="your-super-secret-key-here-change-this-in-production"
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours for development
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # OAuth2
    OAUTH2_SECRET_KEY: str = config("OAUTH2_SECRET_KEY", default="oauth2-secret")
    GOOGLE_CLIENT_ID: Optional[str] = config("GOOGLE_CLIENT_ID", default=None)
    GOOGLE_CLIENT_SECRET: Optional[str] = config("GOOGLE_CLIENT_SECRET", default=None)
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:8080",  # For external app tests
        "http://localhost:8081",  # Node.js frontend
        "http://localhost:8082",  # HTML test server
        "http://127.0.0.1:5500",  # VS Code Live Server
        "http://127.0.0.1:8082",  # HTML test server (127.0.0.1)
        "https://localhost:5173",
        "https://localhost:5174"
    ]
    
    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v):
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)
    
    # Multi-tenancy
    TENANT_HEADER_NAME: str = "X-Tenant-ID"
    API_KEY_HEADER_NAME: str = "X-API-Key"
    
    # Redis
    REDIS_URL: str = config("REDIS_URL", default="redis://localhost:6379")
    
    # Email
    SMTP_TLS: bool = True
    SMTP_PORT: int = 587
    SMTP_HOST: Optional[str] = None
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAILS_FROM_EMAIL: Optional[str] = None
    EMAILS_FROM_NAME: Optional[str] = None
    
    # File Upload
    UPLOAD_MAX_SIZE: int = 10485760  # 10MB
    UPLOAD_ALLOWED_EXTENSIONS: List[str] = [
        "jpg", "jpeg", "png", "gif", "pdf", "doc", "docx"
    ]
    
    # Logging
    LOG_LEVEL: str = config("LOG_LEVEL", default="INFO")
    
    class Config:
        case_sensitive = True


# Global settings instance
settings = Settings()

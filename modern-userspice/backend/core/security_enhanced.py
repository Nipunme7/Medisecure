"""
Enhanced Security utilities for multi-tenant authentication and authorization
"""

from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status
import secrets

from core.config import settings

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_access_token(
    data: dict, 
    expires_delta: Optional[timedelta] = None,
    tenant_id: Optional[int] = None
) -> str:
    """
    Create JWT access token with tenant scope
    
    Args:
        data: Token payload data
        expires_delta: Custom expiration time
        tenant_id: Optional tenant ID for multi-tenant scope
    
    Returns:
        Encoded JWT access token
    """
    to_encode = data.copy()
    
    # Set expiration
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
    
    to_encode.update({
        "exp": expire,
        "iat": datetime.utcnow(),  # Issued at
        "type": "access"
    })
    
    # Add tenant scope if provided
    if tenant_id:
        to_encode["tenant_id"] = tenant_id
    
    # Sign and encode
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt


def create_refresh_token(
    data: dict, 
    expires_delta: Optional[timedelta] = None,
    tenant_id: Optional[int] = None,
    jti: Optional[str] = None  # JWT ID for revocation tracking
) -> Dict[str, str]:
    """
    Create JWT refresh token with rotation support
    
    Args:
        data: Token payload data
        expires_delta: Custom expiration time
        tenant_id: Optional tenant ID for multi-tenant scope
        jti: Optional JWT ID (creates new if None)
    
    Returns:
        Dict with 'refresh_token' and 'jti' (JWT ID)
    """
    to_encode = data.copy()
    
    # Set expiration
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )
    
    # Generate JWT ID for tracking
    if not jti:
        jti = secrets.token_urlsafe(32)
    
    to_encode.update({
        "exp": expire,
        "iat": datetime.utcnow(),
        "type": "refresh",
        "jti": jti  # Unique token identifier
    })
    
    # Add tenant scope if provided
    if tenant_id:
        to_encode["tenant_id"] = tenant_id
    
    # Sign and encode
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    
    return {
        "refresh_token": encoded_jwt,
        "jti": jti
    }


def verify_token(
    token: str, 
    token_type: str = "access",
    tenant_id: Optional[int] = None
) -> dict:
    """
    Verify JWT token with optional tenant scope validation
    
    Args:
        token: JWT token string
        token_type: Expected token type ('access' or 'refresh')
        tenant_id: Optional tenant ID to validate against
    
    Returns:
        Decoded token payload
    
    Raises:
        HTTPException: If token is invalid or expired
    """
    try:
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        
        # Check token type
        if payload.get("type") != token_type:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token type. Expected: {token_type}",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Check expiration (handled by jwt.decode, but explicit check)
        exp = payload.get("exp")
        if exp is None or datetime.utcnow() > datetime.fromtimestamp(exp):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token expired",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Validate tenant scope if provided
        if tenant_id and payload.get("tenant_id") != tenant_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Token tenant scope mismatch",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        return payload
        
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash password using bcrypt"""
    return pwd_context.hash(password)


def generate_api_key() -> str:
    """Generate secure API key for tenants"""
    return secrets.token_urlsafe(32)


def generate_tenant_secret() -> str:
    """Generate secure secret for tenant encryption"""
    return secrets.token_hex(32)  # 256-bit key


def create_tenant_encryption_key(tenant_id: int) -> str:
    """
    Create tenant-specific encryption key
    Uses a deterministic derivation from tenant_id + master key
    
    WARNING: For production, use proper key derivation (PBKDF2, Argon2)
    """
    from hashlib import sha256
    master_key = settings.SECRET_KEY
    combined = f"{master_key}:{tenant_id}".encode()
    return sha256(combined).hexdigest()


def rotate_refresh_token(old_jti: str) -> str:
    """
    Generate new JWT ID after token rotation
    
    Args:
        old_jti: Previous JWT ID
    
    Returns:
        New JWT ID
    """
    # In production, add old_jti to revocation list
    # For now, just generate new ID
    return secrets.token_urlsafe(32)

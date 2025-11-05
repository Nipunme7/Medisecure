"""
Authentication service for user authentication and authorization
"""

from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from models.user import User
from models.role import Role, Permission
from models.schemas import LoginRequest, RegisterRequest, UserCreate
from core.security import verify_password, get_password_hash, create_access_token, create_refresh_token, verify_token
from core.config import settings


class AuthService:
    """Service for authentication and authorization"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """Authenticate a user with email and password"""
        user = self.db.query(User).filter(User.email == email).first()
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        if not user.is_active:
            return None
        return user
    
    def login(self, login_data: LoginRequest) -> Dict[str, Any]:
        """Login a user and return tokens"""
        user = self.authenticate_user(login_data.email, login_data.password)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Update last login
        user.last_login = datetime.utcnow()
        self.db.commit()
        
        # Create tokens
        access_token = create_access_token(data={"sub": user.email, "user_id": user.id})
        refresh_token = create_refresh_token(data={"sub": user.email, "user_id": user.id})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # Convert minutes to seconds
            "user": user
        }
    
    def register(self, register_data: RegisterRequest) -> Dict[str, Any]:
        """Register a new user"""
        # Check if user already exists
        existing_user = self.db.query(User).filter(
            (User.email == register_data.email) | (User.username == register_data.username)
        ).first()
        
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email or username already registered"
            )
        
        # Create new user
        user_data = UserCreate(
            email=register_data.email,
            username=register_data.username,
            password=register_data.password,
            full_name=register_data.full_name
        )
        
        user = User(
            email=user_data.email,
            username=user_data.username,
            hashed_password=get_password_hash(user_data.password),
            full_name=user_data.full_name,
            is_active=True,
            is_verified=False
        )
        
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        
        # Assign default role (if exists)
        default_role = self.db.query(Role).filter(Role.name == "user").first()
        if default_role:
            from models.role import UserRole
            user_role = UserRole(user_id=user.id, role_id=default_role.id)
            self.db.add(user_role)
            self.db.commit()
        
        # Create tokens
        access_token = create_access_token(data={"sub": user.email, "user_id": user.id})
        refresh_token = create_refresh_token(data={"sub": user.email, "user_id": user.id})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # Convert minutes to seconds
            "user": user
        }
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        """Refresh access token using refresh token"""
        try:
            payload = verify_token(refresh_token, token_type="refresh")
            user_email = payload.get("sub")
            user_id = payload.get("user_id")
            
            if not user_email or not user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid refresh token"
                )
            
            user = self.db.query(User).filter(User.id == user_id).first()
            if not user or not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found or inactive"
                )
            
            # Create new tokens
            access_token = create_access_token(data={"sub": user.email, "user_id": user.id})
            new_refresh_token = create_refresh_token(data={"sub": user.email, "user_id": user.id})
            
            return {
                "access_token": access_token,
                "refresh_token": new_refresh_token,
                "token_type": "bearer",
                "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # Convert minutes to seconds
            }
            
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token"
            )
    
    def get_current_user(self, token: str) -> User:
        """Get current user from token"""
        try:
            payload = verify_token(token)
            user_email = payload.get("sub")
            user_id = payload.get("user_id")
            
            if not user_email or not user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token"
                )
            
            user = self.db.query(User).filter(User.id == user_id).first()
            if not user or not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found or inactive"
                )
            
            return user
            
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token"
            )
    
    def has_permission(self, user: User, permission: str) -> bool:
        """Check if user has a specific permission"""
        return user.has_permission(permission)
    
    def has_role(self, user: User, role_name: str) -> bool:
        """Check if user has a specific role"""
        return user.has_role(role_name)

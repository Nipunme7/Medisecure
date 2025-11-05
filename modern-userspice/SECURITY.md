# 🔐 Modern UserSpice - Security Architecture

## Overview

Modern UserSpice implements a comprehensive, multi-layered security architecture designed for enterprise-grade security. This document explains all security measures, their implementation, and workflow.

---

## 🔑 1. Authentication System

### 1.1 JWT (JSON Web Token) Authentication

**Technology**: HS256 (HMAC-SHA256) with `python-jose` library

**How It Works**:

1. **Token Creation**:
   - User logs in with email/password
   - System verifies credentials
   - Creates two JWT tokens:
     - **Access Token**: Short-lived (24 hours)
     - **Refresh Token**: Long-lived (7 days)

2. **Token Structure**:
   ```json
   {
     "sub": "user@example.com",  // Subject (email)
     "user_id": 1,                // User ID
     "exp": 1234567890,           // Expiration timestamp
     "type": "access|refresh"     // Token type
   }
   ```

3. **Token Storage**:
   - Frontend: `localStorage` for `access_token` and `refresh_token`
   - Backend: Signed with `SECRET_KEY` from environment

**Security Features**:
- ✅ Tokens signed with secret key (cannot be tampered)
- ✅ Automatic expiration (prevents long-term token theft)
- ✅ Token type separation (access vs refresh)
- ✅ Payload contains minimal sensitive data

---

### 1.2 Password Security

**Technology**: Bcrypt with `passlib[bcrypt]`

**Implementation**:
```python
# Hashing password
hashed = pwd_context.hash("user_password")
# Returns: $2b$12$KIXtknpGKJX.DgYbP4X9m...

# Verifying password
is_valid = pwd_context.verify("user_password", hashed)
```

**Security Features**:
- ✅ **Bcrypt**: Industry-standard password hashing
- ✅ **Salt**: Automatic salt generation per password
- ✅ **Cost Factor**: 12 rounds (2^12 = 4,096 iterations)
- ✅ **One-Way Hash**: Cannot be reversed
- ✅ **Timing-Safe**: Prevents timing attacks

---


# Authentication Architecture: How External Apps Use Your Backend

## 🎯 Overview

This document explains how the `modern-userspice-auth.js` script works and how external applications authenticate with your MediSecure backend.

---

## 📐 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    External Application                       │
│  (Any HTML/JS app, React, Vue, Angular, etc.)                │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  modern-userspice-auth.js (Client Library)          │    │
│  │  - Stores tokens in localStorage                     │    │
│  │  - Verifies tokens with backend                      │    │
│  │  - Handles redirects                                 │    │
│  └─────────────────────────────────────────────────────┘    │
│                        │                                      │
│                        │ HTTP Requests (JWT Tokens)          │
│                        ▼                                      │
└─────────────────────────────────────────────────────────────┘
                        │
                        │ HTTPS/HTTP
                        │
┌─────────────────────────────────────────────────────────────┐
│              MediSecure Backend (FastAPI)                    │
│  http://localhost:8000                                       │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  /api/v1/auth/login    → Returns JWT tokens          │    │
│  │  /api/v1/auth/me       → Verifies JWT token          │    │
│  │  /api/v1/auth/refresh  → Refreshes expired token     │    │
│  │  /api/v1/users/        → Protected endpoints         │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  Database (SQLite)                                    │    │
│  │  - Users                                              │    │
│  │  - Roles                                              │    │
│  │  - Permissions                                        │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Complete Authentication Flow

### **Step 1: User Visits Protected Page**

```html
<!-- External App: patient-portal.html -->
<!DOCTYPE html>
<html>
<head>
    <title>Patient Portal</title>
</head>
<body>
    <h1>My Medical Records</h1>
    
    <!-- Include the auth library -->
    <script src="https://your-backend.com/static/js/modern-userspice-auth.js"></script>
    
    <!-- Secure the page -->
    <script>
        ModernUserSpiceAuth.securePage({
            onSuccess: (userData) => {
                // User is authenticated - show content
                document.getElementById('content').innerHTML = 
                    `Welcome, ${userData.username}!`;
            }
        });
    </script>
</body>
</html>
```

**What happens:**
1. Page loads → Script executes
2. `securePage()` function runs
3. Checks `localStorage.getItem('access_token')`
4. **If no token** → Redirects to login page

---

### **Step 2: Redirect to Login**

```javascript
// Inside modern-userspice-auth.js

function redirectToLogin() {
    // Get current page name
    const currentPage = window.location.pathname.split('/').pop();
    // Encode it as return URL
    const returnUrl = encodeURIComponent(currentPage);
    // Redirect with return URL
    window.location.href = `${LOGIN_PAGE}?returnUrl=${returnUrl}`;
}
```

**Result:**
- User redirected to: `login.html?returnUrl=patient-portal.html`
- Return URL is preserved in query parameter

---

### **Step 3: User Logs In**

```html
<!-- Login Page: login.html -->
<form id="loginForm">
    <input type="email" id="email" />
    <input type="password" id="password" />
    <button type="submit">Login</button>
</form>

<script>
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    // Call YOUR backend API
    const response = await fetch('http://your-backend.com/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
        // Store tokens in localStorage
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
        
        // Get return URL and redirect back
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('returnUrl') || 'dashboard.html';
        
        // Redirect back to original page
        window.location.href = returnUrl;
    }
});
</script>
```

**What happens:**
1. User enters credentials
2. Frontend sends POST to `/api/v1/auth/login`
3. Backend validates credentials
4. Backend returns JWT tokens:
   ```json
   {
     "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     "user": {
       "id": 1,
       "email": "patient@example.com",
       "username": "patient123"
     }
   }
   ```
5. Tokens stored in `localStorage`
6. User redirected back to original page

---

### **Step 4: Token Verification**

```javascript
// Back on patient-portal.html, securePage() runs again

async function securePage(options = {}) {
    // Step 1: Get token from localStorage
    const accessToken = localStorage.getItem('access_token');
    
    if (!accessToken) {
        redirectToLogin(); // No token = redirect
        return null;
    }
    
    // Step 2: Verify token with backend
    const userData = await verifyToken(accessToken);
    
    if (!userData) {
        // Token invalid/expired
        clearAuth();
        redirectToLogin();
        return null;
    }
    
    // Step 3: Token valid! User authenticated
    if (options.onSuccess) {
        options.onSuccess(userData);
    }
    return userData;
}

async function verifyToken(token) {
    // Make API call to verify token
    const response = await fetch('http://your-backend.com/api/v1/auth/me', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });
    
    if (response.ok) {
        const userData = await response.json();
        return userData; // Token is valid!
    }
    
    return null; // Token invalid
}
```

**What happens:**
1. Script finds token in localStorage
2. Makes API call: `GET /api/v1/auth/me` with `Authorization: Bearer <token>`
3. Backend validates JWT signature
4. Backend returns user data if valid
5. Page content displays

---

### **Step 5: Making Protected API Calls**

```javascript
// External app wants to fetch patient data

async function loadPatientData() {
    // Get token from localStorage
    const token = localStorage.getItem('access_token');
    
    // Make API call with token
    const response = await fetch('http://your-backend.com/api/v1/patients/', {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    });
    
    if (response.ok) {
        const data = await response.json();
        return data;
    } else if (response.status === 401) {
        // Token expired - redirect to login
        ModernUserSpiceAuth.logout();
    }
}
```

---

## 🔐 Security Model

### **JWT (JSON Web Token) Structure**

```
Header.Payload.Signature

Example:
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyQGV4YW1wbGUuY29tIiwidXNlcl9pZCI6MSwiZXhwIjoxNzY0OTcxMDQ3fQ.signature
```

**Parts:**
1. **Header**: Algorithm and token type
2. **Payload**: User data (user_id, email, exp)
3. **Signature**: Cryptographically signed by backend secret

### **Why JWT?**

✅ **Stateless**: No server-side sessions needed
✅ **Scalable**: Works across multiple servers
✅ **Cross-Domain**: Works from any domain
✅ **Self-Contained**: User info in token itself

### **Token Storage**

```javascript
// Stored in browser localStorage
localStorage.setItem('access_token', 'eyJhbGci...');
localStorage.setItem('refresh_token', 'eyJhbGci...');
```

**Security Considerations:**
- ⚠️ **XSS Risk**: If site has XSS vulnerability, tokens can be stolen
- ✅ **Mitigation**: Use HttpOnly cookies for production (requires CORS setup)
- ✅ **HTTPS**: Always use HTTPS in production
- ✅ **Token Expiration**: Tokens expire automatically

---

## 🌐 How External Apps Integrate

### **Scenario 1: Simple HTML App**

```html
<!-- patient-portal.html -->
<!DOCTYPE html>
<html>
<head>
    <title>Patient Portal</title>
</head>
<body>
    <div id="app">
        <h1>Loading...</h1>
    </div>
    
    <!-- Load auth library from your backend -->
    <script src="http://your-backend.com/static/js/modern-userspice-auth.js"></script>
    
    <script>
        // Configure the library for your backend
        ModernUserSpiceAuth.config.baseUrl = 'http://your-backend.com';
        ModernUserSpiceAuth.config.loginPage = 'http://your-backend.com/login';
        
        // Secure the page
        ModernUserSpiceAuth.securePage({
            onSuccess: (user) => {
                document.getElementById('app').innerHTML = `
                    <h1>Welcome, ${user.username}!</h1>
                    <p>Your medical records are secure.</p>
                `;
            }
        });
    </script>
</body>
</html>
```

---

### **Scenario 2: React Application**

```jsx
// App.jsx
import { useEffect, useState } from 'react';
import './modern-userspice-auth.js'; // Import the library

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        // Check authentication
        ModernUserSpiceAuth.securePage({
            redirect: false, // Don't auto-redirect in SPA
            onSuccess: (userData) => {
                setUser(userData);
                setLoading(false);
            },
            onFailure: () => {
                // Redirect to login manually
                window.location.href = '/login';
            }
        });
    }, []);
    
    if (loading) return <div>Loading...</div>;
    if (!user) return <div>Not authenticated</div>;
    
    return (
        <div>
            <h1>Welcome, {user.username}!</h1>
            <button onClick={() => ModernUserSpiceAuth.logout()}>
                Logout
            </button>
        </div>
    );
}
```

---

### **Scenario 3: Vue.js Application**

```vue
<template>
    <div v-if="loading">Loading...</div>
    <div v-else-if="user">
        <h1>Welcome, {{ user.username }}!</h1>
    </div>
    <div v-else>Please login</div>
</template>

<script>
export default {
    data() {
        return {
            user: null,
            loading: true
        }
    },
    async mounted() {
        const userData = await ModernUserSpiceAuth.getCurrentUser();
        if (userData) {
            this.user = userData;
        } else {
            window.location.href = '/login';
        }
        this.loading = false;
    }
}
</script>
```

---

### **Scenario 4: Mobile App (React Native)**

```javascript
// Using AsyncStorage instead of localStorage
import AsyncStorage from '@react-native-async-storage/async-storage';

// Custom auth service
class AuthService {
    async login(email, password) {
        const response = await fetch('http://your-backend.com/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store tokens in AsyncStorage
            await AsyncStorage.setItem('access_token', data.access_token);
            await AsyncStorage.setItem('refresh_token', data.refresh_token);
            return data;
        }
        throw new Error('Login failed');
    }
    
    async getCurrentUser() {
        const token = await AsyncStorage.getItem('access_token');
        if (!token) return null;
        
        const response = await fetch('http://your-backend.com/api/v1/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            return await response.json();
        }
        return null;
    }
}
```

---

## 🔧 Backend API Endpoints

### **1. Login Endpoint**

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "username": "user123",
    "roles": [
      {"id": 1, "name": "patient", "description": "Patient role"}
    ]
  }
}
```

---

### **2. Verify Token Endpoint**

```http
GET /api/v1/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "user123",
  "full_name": "John Doe",
  "roles": [
    {
      "id": 1,
      "name": "patient",
      "description": "Patient role",
      "permissions": [...]
    }
  ]
}
```

---

### **3. Refresh Token Endpoint**

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### **4. Protected Endpoints**

```http
GET /api/v1/users/
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Backend validates token:**
1. Extracts token from `Authorization` header
2. Verifies JWT signature
3. Checks expiration
4. Returns data if valid
5. Returns 401 if invalid

---

## 🎯 Real-World Example: Hospital Patient Portal

### **Architecture:**

```
┌─────────────────────────────────────┐
│  Hospital Website (hospital.com)     │
│  - Public pages                       │
│  - Patient portal link               │
└─────────────────────────────────────┘
              │
              │ User clicks "Patient Portal"
              ▼
┌─────────────────────────────────────┐
│  Patient Portal (portal.hospital.com)│
│  - Uses modern-userspice-auth.js     │
│  - Authenticates with MediSecure     │
│  - Shows patient records             │
└─────────────────────────────────────┘
              │
              │ API Calls
              ▼
┌─────────────────────────────────────┐
│  MediSecure Backend                  │
│  (secure.medisecure.com)             │
│  - Validates tokens                  │
│  - Returns patient data              │
│  - Enforces permissions              │
└─────────────────────────────────────┘
```

### **Code Example:**

```html
<!-- portal.hospital.com/patient-dashboard.html -->
<!DOCTYPE html>
<html>
<head>
    <title>Patient Dashboard - Hospital</title>
</head>
<body>
    <div id="app">
        <h1>Loading your medical records...</h1>
    </div>
    
    <!-- Load auth library from MediSecure backend -->
    <script src="https://secure.medisecure.com/static/js/modern-userspice-auth.js"></script>
    
    <script>
        // Configure for MediSecure backend
        ModernUserSpiceAuth.config.baseUrl = 'https://secure.medisecure.com';
        ModernUserSpiceAuth.config.loginPage = 'https://secure.medisecure.com/login';
        
        // Secure the page
        ModernUserSpiceAuth.securePage({
            onSuccess: async (user) => {
                // User authenticated - load their data
                const token = ModernUserSpiceAuth.getAccessToken();
                
                // Fetch patient records from MediSecure backend
                const response = await fetch(
                    'https://secure.medisecure.com/api/v1/patients/records',
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    }
                );
                
                const records = await response.json();
                
                // Display records
                document.getElementById('app').innerHTML = `
                    <h1>Welcome, ${user.username}!</h1>
                    <h2>Your Medical Records</h2>
                    <ul>
                        ${records.map(r => `<li>${r.date}: ${r.description}</li>`).join('')}
                    </ul>
                    <button onclick="ModernUserSpiceAuth.logout()">Logout</button>
                `;
            }
        });
    </script>
</body>
</html>
```

---

## 🔒 Security Best Practices

### **1. Always Use HTTPS in Production**

```javascript
// Development
const BASE_URL = 'http://localhost:8000';

// Production
const BASE_URL = 'https://secure.medisecure.com';
```

### **2. Token Expiration**

```javascript
// Backend sets token expiration (e.g., 15 minutes)
// Frontend should handle expired tokens:

async function makeApiCall() {
    const token = ModernUserSpiceAuth.getAccessToken();
    const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.status === 401) {
        // Token expired - try refresh
        const refreshed = await refreshToken();
        if (refreshed) {
            // Retry request
            return makeApiCall();
        } else {
            // Refresh failed - redirect to login
            ModernUserSpiceAuth.logout();
        }
    }
}
```

### **3. CORS Configuration**

```python
# Backend (FastAPI)
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://hospital.com",
        "https://portal.hospital.com",
        # Add your external app domains
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### **4. Content Security Policy**

```html
<!-- In external app HTML -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self' https://secure.medisecure.com; 
               connect-src 'self' https://secure.medisecure.com;">
```

---

## 📊 Flow Summary

```
┌─────────────────────────────────────────────────────────┐
│  EXTERNAL APP AUTHENTICATION FLOW                       │
└─────────────────────────────────────────────────────────┘

1. User visits protected page
   ↓
2. Script checks localStorage for token
   ↓
3a. No token? → Redirect to login
   ↓
3b. Has token? → Verify with backend
   ↓
4. Backend validates JWT
   ↓
5a. Invalid? → Clear tokens, redirect to login
   ↓
5b. Valid? → Show page content
   ↓
6. User makes API calls with token
   ↓
7. Backend validates token on each request
   ↓
8. Returns data if authorized
```

---

## 🎓 Key Concepts

### **1. Stateless Authentication**
- No server-side sessions
- All auth info in JWT token
- Backend validates token on each request

### **2. Token-Based Security**
- Access token: Short-lived (15 min)
- Refresh token: Long-lived (7 days)
- Tokens stored client-side (localStorage)

### **3. Cross-Domain Support**
- Works from any domain
- CORS configured on backend
- Tokens work across subdomains

### **4. Role-Based Access Control**
- User roles in token payload
- Backend checks permissions
- Frontend can check roles for UI

---

## 🚀 Deployment Checklist

- [ ] Configure CORS for external domains
- [ ] Use HTTPS in production
- [ ] Set proper token expiration times
- [ ] Implement token refresh logic
- [ ] Add rate limiting to prevent abuse
- [ ] Log authentication attempts
- [ ] Monitor for suspicious activity
- [ ] Use environment variables for secrets
- [ ] Test with multiple external apps
- [ ] Document API endpoints

---

## 📝 Summary

**How it works:**
1. External app includes `modern-userspice-auth.js`
2. Script checks for JWT token in localStorage
3. If no token → redirects to login
4. If token exists → verifies with backend API
5. Backend validates JWT and returns user data
6. External app uses token for all API calls
7. Backend validates token on each request

**Key Benefits:**
- ✅ Simple integration (one script tag)
- ✅ Works with any frontend framework
- ✅ Scalable (stateless)
- ✅ Secure (JWT with expiration)
- ✅ Cross-domain support

This architecture allows **any external application** to authenticate users through your MediSecure backend while maintaining security and scalability! 🎯









#!/usr/bin/env python3
"""
External App API Test - Python Client
Tests authentication and API access from a Python script
"""

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"
API_BASE = f"{BASE_URL}/api/v1"

def print_section(title):
    """Print a formatted section title"""
    print("\n" + "=" * 60)
    print(f" {title}")
    print("=" * 60)

def test_health_check():
    """Test health check endpoint"""
    print_section("💚 Testing Health Check")
    try:
        response = requests.get(f"{BASE_URL}/health")
        response.raise_for_status()
        data = response.json()
        print(f"✅ Health check successful!")
        print(f"   Status: {data.get('status')}")
        return True
    except Exception as e:
        print(f"❌ Health check failed: {e}")
        return False

def test_login():
    """Test login and get tokens"""
    print_section("🔐 Testing Login")
    try:
        response = requests.post(
            f"{API_BASE}/auth/login",
            json={
                "email": "admin@modernuserspice.com",
                "password": "admin123"
            }
        )
        response.raise_for_status()
        data = response.json()
        
        print(f"✅ Login successful!")
        print(f"   Access Token: {data['access_token'][:50]}...")
        print(f"   Refresh Token: {data['refresh_token'][:50]}...")
        print(f"   User: {data['user']['email']}")
        
        return data['access_token'], data['refresh_token']
    except Exception as e:
        print(f"❌ Login failed: {e}")
        if hasattr(e, 'response'):
            print(f"   Response: {e.response.text}")
        return None, None

def test_protected_api(access_token):
    """Test accessing protected API"""
    print_section("🔒 Testing Protected API")
    try:
        headers = {"Authorization": f"Bearer {access_token}"}
        response = requests.get(f"{API_BASE}/users/", headers=headers)
        response.raise_for_status()
        data = response.json()
        
        print(f"✅ Protected API access successful!")
        print(f"   Found {len(data)} users:")
        for user in data[:3]:  # Show first 3
            print(f"   - {user['email']} ({user['username']})")
        
        return True
    except Exception as e:
        print(f"❌ Protected API failed: {e}")
        if hasattr(e, 'response'):
            print(f"   Response: {e.response.text}")
        return False

def test_roles_api(access_token):
    """Test roles API"""
    print_section("🔐 Testing Roles API")
    try:
        headers = {"Authorization": f"Bearer {access_token}"}
        response = requests.get(f"{API_BASE}/roles/", headers=headers)
        response.raise_for_status()
        data = response.json()
        
        print(f"✅ Roles API access successful!")
        print(f"   Found {len(data)} roles:")
        for role in data:
            print(f"   - {role['name']}: {role.get('description', 'No description')}")
        
        return True
    except Exception as e:
        print(f"❌ Roles API failed: {e}")
        if hasattr(e, 'response'):
            print(f"   Response: {e.response.text}")
        return False

def test_without_token():
    """Test accessing API without token"""
    print_section("🚫 Testing Access Without Token")
    try:
        response = requests.get(f"{API_BASE}/users/")
        
        if response.status_code == 401:
            print("✅ Correctly rejected without token (401 Unauthorized)")
            return True
        else:
            print(f"❌ Unexpected response: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

def test_refresh_token(refresh_token):
    """Test token refresh"""
    print_section("🔄 Testing Token Refresh")
    try:
        response = requests.post(
            f"{API_BASE}/auth/refresh",
            json={"refresh_token": refresh_token}
        )
        response.raise_for_status()
        data = response.json()
        
        print(f"✅ Token refresh successful!")
        print(f"   New Access Token: {data['access_token'][:50]}...")
        
        return data['access_token']
    except Exception as e:
        print(f"❌ Token refresh failed: {e}")
        if hasattr(e, 'response'):
            print(f"   Response: {e.response.text}")
        return None

def main():
    """Run all tests"""
    print_section("External App API Test Suite (Python)")
    
    # Test health check
    if not test_health_check():
        print("\n❌ Backend is not running or not accessible")
        return
    
    # Test login
    access_token, refresh_token = test_login()
    if not access_token:
        print("\n❌ Login failed, cannot continue tests")
        return
    
    # Test protected API
    test_protected_api(access_token)
    
    # Test roles API
    test_roles_api(access_token)
    
    # Test without token
    test_without_token()
    
    # Test token refresh
    if refresh_token:
        new_access_token = test_refresh_token(refresh_token)
        if new_access_token:
            print_section("🔄 Testing Refreshed Token")
            test_protected_api(new_access_token)
    
    print_section("✅ All Tests Completed!")

if __name__ == "__main__":
    main()

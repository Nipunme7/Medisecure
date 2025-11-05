# 🧪 External App Integration Testing Guide

## Overview
This guide shows you how to test if external applications can consume Modern UserSpice authentication and APIs.

## Testing Methods

### Method 1: Browser-based Testing (HTML/JavaScript)
**File**: `test_external_app.html`

1. Save the HTML file to your computer
2. Open it in a browser
3. Click "Register & Get API Key" to get an API key
4. Test authentication and API calls using the interface

### Method 2: Command Line Testing (cURL)

#### Step 1: Register and Get API Key
```bash
curl -X POST http://localhost:8000/api/v1/external/register
```

Response will contain an API key like:
```json
{
  "api_key": "abc123xyz...",
  "message": "Store this API key securely..."
}
```

#### Step 2: Test Authentication
```bash
# Replace YOUR_API_KEY with the key from step 1
curl -X GET http://localhost:8000/api/v1/external/test-auth \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### Step 3: Call Protected Endpoint
```bash
curl -X GET http://localhost:8000/api/v1/external/get-users \
  -H "Authorization: Bearer YOUR_API_KEY"
```

#### Step 4: Test Webhook
```bash
curl -X POST http://localhost:8000/api/v1/external/webhook-example \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"event": "test", "data": "Hello from external app!"}'
```

### Method 3: Python Client

Save this as `test_client.py`:

```python
import requests

API_BASE_URL = "http://localhost:8000/api/v1"

# Step 1: Register and get API key
print("1. Registering external app...")
response = requests.post(f"{API_BASE_URL}/external/register")
data = response.json()
api_key = data["api_key"]
print(f"✅ API Key: {api_key}\n")

# Step 2: Test authentication
print("2. Testing authentication...")
headers = {"Authorization": f"Bearer {api_key}"}
response = requests.get(f"{API_BASE_URL}/external/test-auth", headers=headers)
print(f"✅ Auth Result: {response.json()}\n")

# Step 3: Get users
print("3. Getting users (protected endpoint)...")
response = requests.get(f"{API_BASE_URL}/external/get-users", headers=headers)
print(f"✅ Users: {response.json()}\n")

# Step 4: Test webhook
print("4. Testing webhook...")
payload = {"event": "test", "message": "Hello!"}
response = requests.post(
    f"{API_BASE_URL}/external/webhook-example", 
    headers=headers, 
    json=payload
)
print(f"✅ Webhook Result: {response.json()}\n")

print("🎉 All tests passed!")
```

Run it:
```bash
python3 test_client.py
```

### Method 4: Node.js Client

Save this as `test_client.js`:

```javascript
const axios = require('axios');

const API_BASE_URL = 'http://localhost:8000/api/v1';

async function testIntegration() {
    try {
        // Step 1: Register
        console.log('1. Registering external app...');
        const registerResponse = await axios.post(`${API_BASE_URL}/external/register`);
        const apiKey = registerResponse.data.api_key;
        console.log(`✅ API Key: ${apiKey}\n`);

        const headers = { Authorization: `Bearer ${apiKey}` };

        // Step 2: Test auth
        console.log('2. Testing authentication...');
        const authResponse = await axios.get(`${API_BASE_URL}/external/test-auth`, { headers });
        console.log(`✅ Auth Result:`, authResponse.data, '\n');

        // Step 3: Get users
        console.log('3. Getting users...');
        const usersResponse = await axios.get(`${API_BASE_URL}/external/get-users`, { headers });
        console.log(`✅ Users:`, usersResponse.data, '\n');

        // Step 4: Test webhook
        console.log('4. Testing webhook...');
        const webhookResponse = await axios.post(
            `${API_BASE_URL}/external/webhook-example`,
            { event: 'test', message: 'Hello!' },
            { headers }
        );
        console.log(`✅ Webhook Result:`, webhookResponse.data, '\n');

        console.log('🎉 All tests passed!');
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testIntegration();
```

Run it:
```bash
node test_client.js
```

## Test Flow

```
┌─────────────────────────────────────────┐
│  1. Register External App               │
│     POST /api/v1/external/register      │
│     Returns: API Key                     │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  2. Test Authentication                 │
│     GET /api/v1/external/test-auth      │
│     Header: Authorization: Bearer KEY    │
│     Returns: Auth status                │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  3. Call Protected Endpoint             │
│     GET /api/v1/external/get-users      │
│     Header: Authorization: Bearer KEY    │
│     Returns: List of users              │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  4. Test Webhook                        │
│     POST /api/v1/external/webhook-...   │
│     Header: Authorization: Bearer KEY    │
│     Body: { event, data }               │
│     Returns: Confirmation               │
└─────────────────────────────────────────┘
```

## Expected Results

### ✅ Success Response
```json
{
  "authenticated": true,
  "auth_method": "API Key",
  "tenant_id": 1
}
```

### ❌ Error Response
```json
{
  "detail": "API key required"
}
```

## Troubleshooting

### "API key required"
- Make sure you included the API key in the Authorization header
- Format: `Authorization: Bearer YOUR_API_KEY`

### "Connection refused"
- Make sure the backend is running on `localhost:8000`
- Check: `curl http://localhost:8000/health`

### "Invalid API key"
- The API key might have expired (restart clears the in-memory storage)
- Register again to get a new key

## Production Considerations

For production, you would:
1. Store API keys in database (not in-memory)
2. Add expiration dates to API keys
3. Implement rate limiting per API key
4. Add API key rotation support
5. Implement permissions per API key
6. Add audit logging for API key usage

## Next Steps

1. ✅ Test with the HTML interface
2. ✅ Test with cURL commands
3. ✅ Test with Python script
4. ✅ Test with Node.js script
5. ⏳ Build a full external app integration


/**
 * API service for communicating with the backend
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

class ApiService {
    constructor() {
        this.baseURL = API_BASE_URL;
        this.token = localStorage.getItem('access_token');
    }

    /**
     * Set authentication token
     */
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('access_token', token);
        } else {
            localStorage.removeItem('access_token');
        }
    }

    /**
     * Get authentication headers
     * Always reads the latest token from localStorage to ensure it's up-to-date
     */
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };

        // Always get the latest token from localStorage
        const token = localStorage.getItem('access_token') || this.token;
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
            // Update this.token to keep it in sync
            this.token = token;
        }

        return headers;
    }

    /**
     * Make API request with automatic token refresh
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        
        // Add timeout to all requests (default 10 seconds, can be overridden)
        const timeoutMs = options.timeout || 10000
        const controller = new AbortController()
        const timeoutId = setTimeout(() => {
            console.warn(`⚠️ API request timeout after ${timeoutMs}ms: ${endpoint}`)
            controller.abort()
        }, timeoutMs)
        
        const config = {
            headers: this.getHeaders(),
            ...options,
            signal: controller.signal,
        };
        // Remove timeout from config (not a valid fetch option)
        delete config.timeout

        try {
            const response = await fetch(url, config);
            clearTimeout(timeoutId) // Clear timeout if request completes

            // Handle 204 No Content responses (no body to parse)
            if (response.status === 204) {
                if (response.ok) {
                    return { success: true };
                } else {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
            }

            // Handle empty responses
            const contentType = response.headers.get('content-type');
            const contentLength = response.headers.get('content-length');
            
            // If content-length is 0 or no content-type, don't try to parse JSON
            if (contentLength === '0' || (!contentType && !response.ok)) {
                if (response.ok) {
                    return { success: true };
                } else {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
            }

            // Handle non-JSON responses
            if (contentType && !contentType.includes('application/json')) {
                if (response.ok) {
                    return { success: true };
                } else {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
            }

            // Try to parse JSON, but handle empty body gracefully
            let data;
            try {
                const text = await response.text();
                if (!text || text.trim() === '') {
                    // Empty body, return success
                    if (response.ok) {
                        return { success: true };
                    } else {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                }
                data = JSON.parse(text);
            } catch (parseError) {
                clearTimeout(timeoutId) // Clear timeout on error
                // If parsing fails and response is OK, treat as success
                if (response.ok) {
                    return { success: true };
                }
                // Otherwise, throw the parsing error or a generic error
                throw new Error(`Failed to parse response: ${parseError.message}`);
            }

            // Handle 401 Unauthorized - token might be expired or invalid
            if (response.status === 401) {
                // Try to refresh token if we have a refresh token
                const refreshToken = localStorage.getItem('refresh_token');
                if (refreshToken && (data.detail === 'Token expired' || data.detail === 'Invalid token' || data.detail?.includes('token'))) {
                    console.log('Token expired/invalid, attempting refresh...');
                    const refreshResult = await this.refreshToken(refreshToken);

                if (refreshResult.success) {
                    // Retry the original request with new token
                    config.headers = this.getHeaders();
                    const retryResponse = await fetch(url, config);

                    if (!retryResponse.ok) {
                            try {
                                const retryText = await retryResponse.text();
                                if (retryText) {
                                    const retryData = JSON.parse(retryText);
                        throw new Error(retryData.detail || `HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
                                } else {
                                    throw new Error(`HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
                                }
                            } catch (parseErr) {
                                throw new Error(`HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
                            }
                        }

                        // Handle empty or 204 responses for retry
                        if (retryResponse.status === 204) {
                            return { success: true };
                        }
                        
                        const retryText = await retryResponse.text();
                        if (!retryText || retryText.trim() === '') {
                            return { success: true };
                        }
                        
                        return JSON.parse(retryText);
                } else {
                    // Refresh failed, redirect to login
                    this.setToken(null);
                    localStorage.removeItem('refresh_token');
                    window.location.href = '/login';
                    throw new Error('Session expired. Please log in again.');
                    }
                } else {
                    // No refresh token or different 401 error
                    throw new Error(data.detail || 'Unauthorized. Please log in again.');
                }
            }
            
            clearTimeout(timeoutId) // Clear timeout after parsing

            if (!response.ok) {
                // Handle validation errors (422) - they often have detailed error info
                if (response.status === 422 && data) {
                    // Pydantic validation errors have a specific format
                    if (data.detail && Array.isArray(data.detail)) {
                        // Multiple validation errors
                        const errorMessages = data.detail.map(err => {
                            if (typeof err === 'object' && err.loc && err.msg) {
                                return `${err.loc.join('.')}: ${err.msg}`;
                            }
                            return String(err);
                        }).join('; ');
                        throw new Error(`Validation error: ${errorMessages}`);
                    } else if (data.detail) {
                        throw new Error(typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail));
                    } else {
                        throw new Error(`Validation error: ${JSON.stringify(data)}`);
                    }
                }
                // Handle other errors
                const errorMsg = data.detail || data.message || `HTTP ${response.status}: ${response.statusText}`;
                throw new Error(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
            }

            return data;
        } catch (error) {
            // Make sure to clear timeout on any error
            if (typeof timeoutId !== 'undefined') {
                clearTimeout(timeoutId)
            }
            console.error('API request failed:', error);
            
            // Handle AbortError (timeout)
            if (error.name === 'AbortError') {
                throw new Error(`Request timeout: ${endpoint} did not respond within ${timeoutMs}ms`);
            }
            
            throw error;
        }
    }

    /**
     * Authentication endpoints
     */
    async login(email, password) {
        return this.request('/api/v1/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    async register(email, username, password, fullName = null) {
        return this.request('/api/v1/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                email,
                username,
                password,
                full_name: fullName
            }),
        });
    }

    async refreshToken(refreshToken) {
        try {
            const response = await fetch(`${this.baseURL}/api/v1/auth/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ refresh_token: refreshToken }),
            });

            if (!response.ok) {
                return { success: false, error: 'Refresh failed' };
            }

            const data = await response.json();

            // Update tokens
            this.setToken(data.access_token);
            localStorage.setItem('refresh_token', data.refresh_token);

            return { success: true };
        } catch (error) {
            console.error('Token refresh failed:', error);
            return { success: false, error: error.message };
        }
    }

    async logout() {
        try {
            await this.request('/api/v1/auth/logout', {
                method: 'POST',
            });
        } finally {
            this.setToken(null);
            localStorage.removeItem('refresh_token');
        }
    }

    async getCurrentUser() {
        return this.request('/api/v1/auth/me');
    }

    /**
     * User management endpoints
     */
    async getUsers(skip = 0, limit = 100) {
        return this.request(`/api/v1/users/?skip=${skip}&limit=${limit}`);
    }

    async getUser(userId) {
        return this.request(`/api/v1/users/${userId}`);
    }

    async createUser(userData) {
        return this.request('/api/v1/users/', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    async updateUser(userId, userData) {
        return this.request(`/api/v1/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
        });
    }

    async deleteUser(userId) {
        return this.request(`/api/v1/users/${userId}`, {
            method: 'DELETE',
        });
    }

    async assignRole(userId, roleId) {
        return this.request(`/api/v1/users/${userId}/roles`, {
            method: 'POST',
            body: JSON.stringify({ role_id: roleId }),
        });
    }

    async removeRole(userId, roleId) {
        return this.request(`/api/v1/users/${userId}/roles/${roleId}`, {
            method: 'DELETE',
        });
    }

    /**
     * Role management endpoints
     */
    async getRoles() {
        return this.request('/api/v1/roles/');
    }

    async getRole(roleId) {
        return this.request(`/api/v1/roles/${roleId}`);
    }

    async createRole(roleData) {
        return this.request('/api/v1/roles/', {
            method: 'POST',
            body: JSON.stringify(roleData),
        });
    }

    async updateRole(roleId, roleData) {
        return this.request(`/api/v1/roles/${roleId}`, {
            method: 'PUT',
            body: JSON.stringify(roleData),
        });
    }

    async deleteRole(roleId) {
        return this.request(`/api/v1/roles/${roleId}`, {
            method: 'DELETE',
        });
    }

    async getAllPermissions() {
        return this.request('/api/v1/roles/permissions/all');
    }

    async assignPermissionToRole(roleId, permissionId) {
        return this.request(`/api/v1/roles/${roleId}/permissions`, {
            method: 'POST',
            body: JSON.stringify({ permission_id: permissionId }),
        });
    }

    async removePermissionFromRole(roleId, permissionId) {
        return this.request(`/api/v1/roles/${roleId}/permissions/${permissionId}`, {
            method: 'DELETE',
        });
    }

    /**
     * Tenant management endpoints
     */
    async getTenants() {
        return this.request('/api/v1/tenants/');
    }

    async getTenant(tenantId) {
        return this.request(`/api/v1/tenants/${tenantId}`);
    }

    async createTenant(tenantData) {
        return this.request('/api/v1/tenants/', {
            method: 'POST',
            body: JSON.stringify(tenantData),
        });
    }

    async updateTenant(tenantId, tenantData) {
        return this.request(`/api/v1/tenants/${tenantId}`, {
            method: 'PUT',
            body: JSON.stringify(tenantData),
        });
    }

    async deleteTenant(tenantId) {
        return this.request(`/api/v1/tenants/${tenantId}`, {
            method: 'DELETE',
        });
    }

    /**
     * Generic GET request helper
     */
    async get(endpoint) {
        return this.request(endpoint, {
            method: 'GET',
        });
    }

    /**
     * Generic POST request helper
     */
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    /**
     * Generic PUT request helper
     */
    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    /**
     * Generic DELETE request helper
     */
    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE',
        });
    }
}

// Create and export a singleton instance
const apiService = new ApiService();
export default apiService;

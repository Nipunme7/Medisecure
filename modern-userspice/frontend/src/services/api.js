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
     */
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    /**
     * Make API request with automatic token refresh
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options,
        };

        try {
            const response = await fetch(url, config);

            // Handle non-JSON responses
            if (!response.headers.get('content-type')?.includes('application/json')) {
                if (response.ok) {
                    return { success: true };
                } else {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
            }

            const data = await response.json();

            // If token expired, try to refresh and retry once
            if (!response.ok && data.detail === 'Token expired' && this.token) {
                console.log('Token expired, attempting refresh...');
                const refreshResult = await this.refreshToken(localStorage.getItem('refresh_token'));

                if (refreshResult.success) {
                    // Retry the original request with new token
                    config.headers = this.getHeaders();
                    const retryResponse = await fetch(url, config);

                    if (!retryResponse.ok) {
                        const retryData = await retryResponse.json();
                        throw new Error(retryData.detail || `HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
                    }

                    return await retryResponse.json();
                } else {
                    // Refresh failed, redirect to login
                    this.setToken(null);
                    localStorage.removeItem('refresh_token');
                    window.location.href = '/login';
                    throw new Error('Session expired. Please log in again.');
                }
            }

            if (!response.ok) {
                throw new Error(data.detail || `HTTP ${response.status}: ${response.statusText}`);
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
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
}

// Create and export a singleton instance
const apiService = new ApiService();
export default apiService;

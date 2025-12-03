/**
 * Authentication context for managing user state
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import apiService from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Initialize authentication state
    useEffect(() => {
        initializeAuth();
    }, []);

    const initializeAuth = async () => {
        // Add timeout to ensure we always finish initialization
        const timeoutId = setTimeout(() => {
            console.warn('⚠️ Auth initialization timeout - continuing without user')
            setLoading(false)
        }, 7000) // 7 second timeout
        
        try {
            const token = localStorage.getItem('access_token');
            if (token) {
                apiService.setToken(token);
                try {
                    // Add timeout to getCurrentUser call
                    const userData = await Promise.race([
                        apiService.getCurrentUser(),
                        new Promise((_, reject) => 
                            setTimeout(() => reject(new Error('Auth timeout')), 6000)
                        )
                    ])
                    
                    clearTimeout(timeoutId)
                setUser(userData);
                } catch (error) {
                    clearTimeout(timeoutId)
                    // If getCurrentUser fails, token is likely invalid/expired
                    console.warn('Failed to get current user, clearing tokens:', error.message || error);
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    apiService.setToken(null);
                }
            } else {
                clearTimeout(timeoutId)
            }
        } catch (error) {
            clearTimeout(timeoutId)
            console.error('Failed to initialize auth:', error);
            // Token might be expired, clear it
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            apiService.setToken(null);
        } finally {
            // Always set loading to false, even if there's an error
            clearTimeout(timeoutId) // Extra safety
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        try {
            setError(null);
            setLoading(true);

            const response = await apiService.login(email, password);

            // Store tokens
            apiService.setToken(response.access_token);
            localStorage.setItem('refresh_token', response.refresh_token);

            // Fetch full user (with roles) after login
            const userData = await apiService.getCurrentUser();
            setUser(userData);

            return { success: true, user: userData };
        } catch (error) {
            setError(error.message);
            return { success: false, error: error.message };
        } finally {
            setLoading(false);
        }
    };

    const register = async (email, username, password, fullName) => {
        try {
            setError(null);
            setLoading(true);

            const response = await apiService.register(email, username, password, fullName);

            // Store tokens
            apiService.setToken(response.access_token);
            localStorage.setItem('refresh_token', response.refresh_token);

            // Fetch full user (with roles) after registration
            const userData = await apiService.getCurrentUser();
            setUser(userData);

            return { success: true, user: userData };
        } catch (error) {
            setError(error.message);
            return { success: false, error: error.message };
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        try {
            await apiService.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            // Clear user state regardless of API call success
            setUser(null);
            setError(null);
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            apiService.setToken(null);
        }
    };

    const refreshToken = async () => {
        try {
            const refreshToken = localStorage.getItem('refresh_token');
            if (!refreshToken) {
                throw new Error('No refresh token available');
            }

            const response = await apiService.refreshToken(refreshToken);

            // Update tokens
            apiService.setToken(response.access_token);
            localStorage.setItem('refresh_token', response.refresh_token);

            return { success: true };
        } catch (error) {
            console.error('Token refresh failed:', error);
            // Refresh failed, logout user
            logout();
            return { success: false, error: error.message };
        }
    };

    const clearError = () => {
        setError(null);
    };

    const value = {
        user,
        loading,
        error,
        login,
        register,
        logout,
        refreshToken,
        clearError,
        isAuthenticated: !!user,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

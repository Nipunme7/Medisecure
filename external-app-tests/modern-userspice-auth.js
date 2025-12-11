/**
 * Modern UserSpice Authentication Library
 * Simple one-line authentication for external apps
 * 
 * Usage:
 * <script src="modern-userspice-auth.js"></script>
 * <script>ModernUserSpiceAuth.securePage();</script>
 */

const ModernUserSpiceAuth = (function () {
    // Default configuration (can be overridden)
    let BASE_URL = 'http://localhost:8000';
    let LOGIN_PAGE = 'test-auth.html';
    
    /**
     * Configure the library (call before using other functions)
     * @param {Object} config - Configuration object
     * @param {string} config.baseUrl - Backend API URL (e.g., 'https://api.example.com' or 'http://localhost:8000')
     * @param {string} config.loginPage - Login page URL (e.g., 'login.html' or '/auth/login')
     */
    function configure(config) {
        if (config.baseUrl) {
            BASE_URL = config.baseUrl.replace(/\/$/, ''); // Remove trailing slash
        }
        if (config.loginPage) {
            LOGIN_PAGE = config.loginPage;
        }
        console.log('🔧 ModernUserSpiceAuth configured:', { baseUrl: BASE_URL, loginPage: LOGIN_PAGE });
    }

    /**
     * Get the current access token from localStorage
     */
    function getAccessToken() {
        return localStorage.getItem('access_token');
    }

    /**
     * Get the refresh token from localStorage
     */
    function getRefreshToken() {
        return localStorage.getItem('refresh_token');
    }

    /**
     * Get current user data from localStorage (cached)
     */
    function getCachedUser() {
        const userData = localStorage.getItem('user_data');
        return userData ? JSON.parse(userData) : null;
    }

    /**
     * Store user data in localStorage
     */
    function cacheUserData(userData) {
        localStorage.setItem('user_data', JSON.stringify(userData));
    }

    /**
     * Clear all authentication data
     */
    function clearAuth() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('user_data');
    }

    /**
     * Redirect to login page with return URL
     */
    function redirectToLogin() {
        const currentPage = window.location.pathname.split('/').pop() || 'test.html';
        const returnUrl = encodeURIComponent(currentPage);
        window.location.href = `${LOGIN_PAGE}?returnUrl=${returnUrl}`;
    }

    /**
     * Verify token with the backend
     */
    async function verifyToken(token) {
        try {
            const response = await fetch(`${BASE_URL}/api/v1/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const userData = await response.json();
                cacheUserData(userData);
                return userData;
            }
            return null;
        } catch (error) {
            console.error('Error verifying token:', error);
            return null;
        }
    }

    /**
     * Main function: Secure a page - checks authentication and redirects if needed
     * This is the equivalent of UserSpice's securePage()
     * 
     * @param {Object} options - Configuration options
     * @param {boolean} options.redirect - Whether to redirect to login (default: true)
     * @param {Function} options.onSuccess - Callback when authenticated
     * @param {Function} options.onFailure - Callback when not authenticated
     * @returns {Promise<Object|null>} User data if authenticated, null otherwise
     */
    async function securePage(options = {}) {
        const {
            redirect = true,
            onSuccess = null,
            onFailure = null
        } = options;

        // Warn if using defaults in what looks like production
        if (BASE_URL.includes('localhost') === false && LOGIN_PAGE === 'test-auth.html') {
            console.warn('⚠️ ModernUserSpiceAuth: Using default login page. Make sure to configure loginPage for your website!');
            console.warn('   Example: ModernUserSpiceAuth.configure({ loginPage: "/login" })');
        }

        const accessToken = getAccessToken();

        if (!accessToken) {
            console.log('No access token found');
            if (onFailure) onFailure();
            if (redirect) {
                redirectToLogin();
            }
            return null;
        }

        // Verify token is valid
        const userData = await verifyToken(accessToken);

        if (!userData) {
            console.log('Token is invalid or expired');
            clearAuth();
            if (onFailure) onFailure();
            if (redirect) {
                redirectToLogin();
            }
            return null;
        }

        // User is authenticated
        if (onSuccess) onSuccess(userData);
        return userData;
    }

    /**
     * Check if user is logged in (non-blocking, doesn't redirect)
     */
    async function isLoggedIn() {
        const result = await securePage({ redirect: false });
        return result !== null;
    }

    /**
     * Get current user data (checks token and returns user info)
     */
    async function getCurrentUser() {
        return await securePage({ redirect: false });
    }

    /**
     * Logout - clear tokens and redirect to login
     */
    function logout(redirectToLoginPage = true) {
        console.log('🚪 Logging out...');
        clearAuth();
        console.log('✅ Tokens cleared');

        if (redirectToLoginPage) {
            // Include the current page as returnUrl so user comes back after re-login
            const currentPage = window.location.pathname.split('/').pop() || 'test.html';
            const returnUrl = encodeURIComponent(currentPage);
            const redirectUrl = `${LOGIN_PAGE}?returnUrl=${returnUrl}`;
            console.log('🔄 Redirecting to:', redirectUrl);
            window.location.href = redirectUrl;
        }
    }

    /**
     * Check if user has a specific role
     */
    function hasRole(userData, roleName) {
        if (!userData || !userData.roles) return false;
        return userData.roles.some(role =>
            role.name.toLowerCase() === roleName.toLowerCase()
        );
    }

    /**
     * Check if user has any of the specified roles
     */
    function hasAnyRole(userData, roleNames) {
        if (!userData || !userData.roles) return false;
        return roleNames.some(roleName => hasRole(userData, roleName));
    }

    /**
     * Check if user has all of the specified roles
     */
    function hasAllRoles(userData, roleNames) {
        if (!userData || !userData.roles) return false;
        return roleNames.every(roleName => hasRole(userData, roleName));
    }

    /**
     * Require specific role(s) to access page
     */
    async function requireRole(roleNames, options = {}) {
        const roles = Array.isArray(roleNames) ? roleNames : [roleNames];
        const userData = await securePage({ redirect: false });

        if (!userData) {
            if (options.redirect !== false) {
                redirectToLogin();
            }
            return false;
        }

        const hasRequiredRole = hasAnyRole(userData, roles);

        if (!hasRequiredRole) {
            if (options.onUnauthorized) {
                options.onUnauthorized(userData);
            } else if (options.redirect !== false) {
                alert('You do not have permission to access this page.');
                window.location.href = options.redirectTo || 'test-auth.html';
            }
            return false;
        }

        if (options.onSuccess) {
            options.onSuccess(userData);
        }
        return true;
    }

    // Public API
    return {
        // Main authentication function (like UserSpice's securePage)
        securePage,

        // Utility functions
        isLoggedIn,
        getCurrentUser,
        logout,

        // Role checking
        hasRole,
        hasAnyRole,
        hasAllRoles,
        requireRole,

        // Token management
        getAccessToken,
        getRefreshToken,
        getCachedUser,
        clearAuth,

        // Configuration
        configure,
        config: {
            get baseUrl() { return BASE_URL; },
            get loginPage() { return LOGIN_PAGE; }
        }
    };
})();

// Make it available globally
window.ModernUserSpiceAuth = ModernUserSpiceAuth;


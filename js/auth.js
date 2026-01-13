// Frontend Authentication Utilities
// Handles login, registration, token storage, and auth state

const API_BASE = window.location.origin;

/**
 * Register a new user
 */
async function register(userData) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.errors?.[0]?.msg || 'Registration failed');
        }

        // Store token and user data
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        return data;
    } catch (error) {
        console.error('Registration error:', error);
        throw error;
    }
}

/**
 * Login user
 */
async function login(email, password) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }

        // Store token and user data
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        return data;
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
}

/**
 * Logout user
 */
async function logout() {
    try {
        const token = getToken();
        if (token) {
            // Call logout endpoint (optional, mainly for logging)
            await fetch(`${API_BASE}/api/auth/logout`, {
                method: 'POST',
                headers: getAuthHeaders()
            });
        }
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        // Clear local storage regardless
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');

        // Redirect to home page
        window.location.href = '/index.html';
    }
}

/**
 * Get current auth token
 */
function getToken() {
    return localStorage.getItem('authToken');
}

/**
 * Get current user data
 */
function getUser() {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;

    try {
        return JSON.parse(userStr);
    } catch (e) {
        console.error('Failed to parse user data:', e);
        return null;
    }
}

/**
 * Check if user is logged in
 */
function isLoggedIn() {
    return !!getToken();
}

/**
 * Get authorization headers for API requests
 */
function getAuthHeaders() {
    const token = getToken();
    return {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
    };
}

/**
 * Get user profile from API
 */
async function getProfile() {
    try {
        const response = await fetch(`${API_BASE}/api/auth/profile`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            if (response.status === 401) {
                // Token expired or invalid, logout
                logout();
                throw new Error('Session expired. Please login again.');
            }
            throw new Error('Failed to get profile');
        }

        const data = await response.json();

        // Update stored user data
        localStorage.setItem('user', JSON.stringify(data.user));

        return data.user;
    } catch (error) {
        console.error('Get profile error:', error);
        throw error;
    }
}

/**
 * Update user profile
 */
async function updateProfile(updates) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/profile`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(updates)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to update profile');
        }

        // Update stored user data
        localStorage.setItem('user', JSON.stringify(data.user));

        return data.user;
    } catch (error) {
        console.error('Update profile error:', error);
        throw error;
    }
}

/**
 * Change password
 */
async function changePassword(currentPassword, newPassword) {
    try {
        const response = await fetch(`${API_BASE}/api/auth/change-password`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ currentPassword, newPassword })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to change password');
        }

        return data;
    } catch (error) {
        console.error('Change password error:', error);
        throw error;
    }
}

/**
 * Check if user has specific role
 */
function hasRole(role) {
    const user = getUser();
    return user && user.role === role;
}

/**
 * Require authentication - redirect to login if not logged in
 */
function requireAuth() {
    if (!isLoggedIn()) {
        // Store current page to redirect back after login
        localStorage.setItem('redirectAfterLogin', window.location.pathname);
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

/**
 * Require specific role - redirect if user doesn't have it
 */
function requireRole(role) {
    if (!requireAuth()) return false;

    if (!hasRole(role)) {
        alert(`Access denied. ${role} role required.`);
        window.location.href = '/index.html';
        return false;
    }

    return true;
}

/**
 * Update navigation to show user status
 * Call this on page load
 */
function updateNavigation() {
    const user = getUser();
    const userBox = document.querySelector('.user_box');

    if (!userBox) return;

    if (user) {
        // User is logged in
        userBox.innerHTML = `
      <div class="user_box_profile user_box_link">
        <a href="/profile.html">
          <i class="fa fa-user"></i> ${user.name}
        </a>
      </div>
      <div class="user_box_logout user_box_link">
        <a href="#" onclick="event.preventDefault(); logout();">logout</a>
      </div>
    `;
    } else {
        // User is logged out
        userBox.innerHTML = `
      <div class="user_box_login user_box_link">
        <a href="/login.html">login</a>
      </div>
      <div class="user_box_register user_box_link">
        <a href="/register.html">register</a>
      </div>
    `;
    }
}

// Auto-update navigation on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateNavigation);
} else {
    updateNavigation();
}

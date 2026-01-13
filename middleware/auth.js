const { verifyToken, extractToken } = require('../utils/hash');
const { queryOne } = require('../database/db');

/**
 * Middleware to authenticate JWT token
 * Attaches user object to req.user if token is valid
 * Returns 401 if token is missing or invalid
 */
function authenticateToken(req, res, next) {
    try {
        // Get token from Authorization header
        const authHeader = req.headers['authorization'];
        const token = extractToken(authHeader);

        if (!token) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        // Verify token
        const decoded = verifyToken(token);

        // Get user from database
        const user = queryOne(
            'SELECT id, name, email, role, phone, profile_picture, created_at FROM users WHERE id = ? AND is_active = 1',
            [decoded.userId]
        );

        if (!user) {
            return res.status(401).json({ error: 'Invalid token. User not found.' });
        }

        // Attach user to request
        req.user = user;
        req.token = token;

        next();
    } catch (error) {
        if (error.message.includes('expired')) {
            return res.status(401).json({ error: 'Token has expired. Please login again.' });
        }
        return res.status(403).json({ error: 'Invalid token.' });
    }
}

/**
 * Middleware to check if user has specific role
 * Must be used after authenticateToken middleware
 * @param {string} role - Required role (e.g., 'admin', 'driver')
 */
function requireRole(role) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        if (req.user.role !== role) {
            return res.status(403).json({
                error: `Access denied. ${role} role required.`,
                yourRole: req.user.role
            });
        }

        next();
    };
}

/**
 * Middleware to check if user has ONE of the specified roles
 * @param {string[]} roles - Array of allowed roles
 */
function requireAnyRole(roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                error: `Access denied. One of these roles required: ${roles.join(', ')}`,
                yourRole: req.user.role
            });
        }

        next();
    };
}

/**
 * Optional authentication - attaches user if token exists, but doesn't require it
 * Useful for pages that show different content based on login status
 */
function optionalAuth(req, res, next) {
    try {
        const authHeader = req.headers['authorization'];
        const token = extractToken(authHeader);

        if (token) {
            const decoded = verifyToken(token);
            const user = queryOne(
                'SELECT id, name, email, role, phone, profile_picture FROM users WHERE id = ? AND is_active = 1',
                [decoded.userId]
            );

            if (user) {
                req.user = user;
                req.token = token;
            }
        }
    } catch (error) {
        // Silently fail for optional auth
    }

    next();
}

/**
 * Middleware to check if user owns the resource
 * Compares req.user.id with req.params.userId or req.body.userId
 */
function requireOwnership(req, res, next) {
    const resourceUserId = req.params.userId || req.body.userId;

    if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    // Admins can access any resource
    if (req.user.role === 'admin') {
        return next();
    }

    if (req.user.id !== parseInt(resourceUserId)) {
        return res.status(403).json({ error: 'Access denied. You can only access your own resources.' });
    }

    next();
}

module.exports = {
    authenticateToken,
    requireRole,
    requireAnyRole,
    optionalAuth,
    requireOwnership
};

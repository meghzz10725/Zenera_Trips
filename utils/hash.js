const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Salt rounds for bcrypt
const SALT_ROUNDS = 10;

// JWT secret (should be in .env in production)
const JWT_SECRET = process.env.JWT_SECRET || 'travelix-super-secret-key-change-this-in-production';

// Token expiry (24 hours)
const TOKEN_EXPIRY = '24h';

/**
 * Hash a password using bcrypt
 * @param {string} password - Plain text password
 * @returns {Promise<string>} Hashed password
 */
async function hashPassword(password) {
    try {
        const hash = await bcrypt.hash(password, SALT_ROUNDS);
        return hash;
    } catch (error) {
        throw new Error('Password hashing failed: ' + error.message);
    }
}

/**
 * Compare password with hash
 * @param {string} password - Plain text password
 * @param {string} hash - Hashed password from database
 * @returns {Promise<boolean>} True if password matches
 */
async function comparePassword(password, hash) {
    try {
        const match = await bcrypt.compare(password, hash);
        return match;
    } catch (error) {
        throw new Error('Password comparison failed: ' + error.message);
    }
}

/**
 * Generate JWT token for user
 * @param {number} userId - User ID
 * @param {string} email - User email
 * @param {string} role - User role
 * @returns {string} JWT token
 */
function generateToken(userId, email, role) {
    try {
        const payload = {
            userId,
            email,
            role,
            iat: Math.floor(Date.now() / 1000)
        };

        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
        return token;
    } catch (error) {
        throw new Error('Token generation failed: ' + error.message);
    }
}

/**
 * Verify and decode JWT token
 * @param {string} token - JWT token
 * @returns {object} Decoded token payload
 */
function verifyToken(token) {
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return decoded;
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            throw new Error('Token has expired');
        } else if (error.name === 'JsonWebTokenError') {
            throw new Error('Invalid token');
        } else {
            throw new Error('Token verification failed: ' + error.message);
        }
    }
}

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} Token or null
 */
function extractToken(authHeader) {
    if (!authHeader) return null;

    // Expected format: "Bearer <token>"
    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') {
        return parts[1];
    }

    return null;
}

/**
 * Hash password synchronously (for migration scripts)
 * @param {string} password - Plain text password
 * @returns {string} Hashed password
 */
function hashPasswordSync(password) {
    return bcrypt.hashSync(password, SALT_ROUNDS);
}

module.exports = {
    hashPassword,
    hashPasswordSync,
    comparePassword,
    generateToken,
    verifyToken,
    extractToken,
    JWT_SECRET,
    TOKEN_EXPIRY
};

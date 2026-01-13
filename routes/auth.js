const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { hashPassword, comparePassword, generateToken } = require('../utils/hash');
const { getDb, queryOne, run } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

// ===== REGISTER =====
router.post('/register',
    // Validation middleware
    [
        body('name').trim().notEmpty().withMessage('Name is required'),
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
        body('phone').optional().trim(),
        body('role').optional().isIn(['customer', 'driver']).withMessage('Role must be customer or driver')
    ],
    async (req, res) => {
        try {
            // Check validation errors
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { name, email, password, phone, role } = req.body;

            // Check if user already exists
            const existingUser = queryOne('SELECT id FROM users WHERE email = ?', [email]);
            if (existingUser) {
                return res.status(400).json({ error: 'Email already registered' });
            }

            // Hash password
            const passwordHash = await hashPassword(password);

            // Insert user
            const result = run(
                `INSERT INTO users (name, email, password_hash, phone, role) 
         VALUES (?, ?, ?, ?, ?)`,
                [name, email, passwordHash, phone || null, role || 'customer']
            );

            // Get created user
            const user = queryOne(
                'SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?',
                [result.lastInsertRowid]
            );

            // Generate token
            const token = generateToken(user.id, user.email, user.role);

            // Update last login
            run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

            console.log(`✅ New user registered: ${user.email}`);

            res.status(201).json({
                message: 'Registration successful',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    phone: user.phone
                },
                token
            });

        } catch (error) {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Registration failed. Please try again.' });
        }
    }
);

// ===== LOGIN =====
router.post('/login',
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password').notEmpty().withMessage('Password is required')
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password } = req.body;

            // Get user from database
            const user = queryOne(
                'SELECT id, name, email, password_hash, role, phone, profile_picture, is_active FROM users WHERE email = ?',
                [email]
            );

            if (!user) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            // Check if account is active
            if (!user.is_active) {
                return res.status(403).json({ error: 'Account is disabled. Contact administrator.' });
            }

            // Verify password
            const passwordMatch = await comparePassword(password, user.password_hash);
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            // Generate token
            const token = generateToken(user.id, user.email, user.role);

            // Update last login
            run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

            console.log(`✅ User logged in: ${user.email}`);

            res.json({
                message: 'Login successful',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    phone: user.phone,
                    profilePicture: user.profile_picture
                },
                token
            });

        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Login failed. Please try again.' });
        }
    }
);

// ===== GET PROFILE =====
router.get('/profile', authenticateToken, (req, res) => {
    try {
        // req.user is attached by authenticateToken middleware
        res.json({
            user: {
                id: req.user.id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
                phone: req.user.phone,
                profilePicture: req.user.profile_picture,
                createdAt: req.user.created_at
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

// ===== UPDATE PROFILE =====
router.put('/profile',
    authenticateToken,
    [
        body('name').optional().trim().notEmpty(),
        body('phone').optional().trim(),
        body('profilePicture').optional().trim()
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { name, phone, profilePicture } = req.body;
            const userId = req.user.id;

            // Build update query dynamically based on provided fields
            const updates = [];
            const params = [];

            if (name) {
                updates.push('name = ?');
                params.push(name);
            }
            if (phone !== undefined) {
                updates.push('phone = ?');
                params.push(phone);
            }
            if (profilePicture !== undefined) {
                updates.push('profile_picture = ?');
                params.push(profilePicture);
            }

            if (updates.length === 0) {
                return res.status(400).json({ error: 'No fields to update' });
            }

            params.push(userId);
            const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
            run(sql, params);

            // Get updated user
            const updatedUser = queryOne(
                'SELECT id, name, email, role, phone, profile_picture FROM users WHERE id = ?',
                [userId]
            );

            console.log(`✅ User updated profile: ${updatedUser.email}`);

            res.json({
                message: 'Profile updated successfully',
                user: {
                    id: updatedUser.id,
                    name: updatedUser.name,
                    email: updatedUser.email,
                    role: updatedUser.role,
                    phone: updatedUser.phone,
                    profilePicture: updatedUser.profile_picture
                }
            });

        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ error: 'Failed to update profile' });
        }
    }
);

// ===== CHANGE PASSWORD =====
router.put('/change-password',
    authenticateToken,
    [
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { currentPassword, newPassword } = req.body;
            const userId = req.user.id;

            // Get current password hash
            const user = queryOne('SELECT password_hash FROM users WHERE id = ?', [userId]);

            // Verify current password
            const passwordMatch = await comparePassword(currentPassword, user.password_hash);
            if (!passwordMatch) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            // Hash new password
            const newPasswordHash = await hashPassword(newPassword);

            // Update password
            run('UPDATE users SET password_hash = ? WHERE id = ?', [newPasswordHash, userId]);

            console.log(`✅ User changed password: ${req.user.email}`);

            res.json({ message: 'Password changed successfully' });

        } catch (error) {
            console.error('Change password error:', error);
            res.status(500).json({ error: 'Failed to change password' });
        }
    }
);

// ===== LOGOUT =====
router.post('/logout', authenticateToken, (req, res) => {
    // In a stateless JWT system, logout is handled client-side by removing the token
    // If we were using a session table, we would delete the session here

    console.log(`✅ User logged out: ${req.user.email}`);

    res.json({ message: 'Logged out successfully' });
});

module.exports = router;

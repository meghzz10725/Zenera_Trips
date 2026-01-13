const express = require('express');
const router = express.Router();
const { query, queryOne, run } = require('../database/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const nodemailer = require('nodemailer');

// Email transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    },
    tls: {
        rejectUnauthorized: false
    }
});

// =================================================================
// 🚗 CAR RIDE ROUTES (Specific routes FIRST to avoid :id collision)
// =================================================================

// 1. Get all rides for current user
router.get('/my-rides', authenticateToken, (req, res) => {
    try {
        const userId = req.user.id;
        const rides = query(
            `SELECT id, pickup, drop_location as dropLocation, start_date, end_date, vehicle_type, passengers, status, created_at, accepted_at
             FROM ride_requests 
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );
        res.json({ rides });
    } catch (error) {
        console.error('Get user rides error:', error);
        res.status(500).json({ error: 'Failed to get rides' });
    }
});

// 2. Get single ride details (for payment page)
router.get('/rides/:id', authenticateToken, (req, res) => {
    try {
        const rideId = req.params.id;
        const userId = req.user.id;

        console.log(`🔍 Fetching ride #${rideId} for user ${userId}`);

        const ride = queryOne(
            `SELECT * FROM ride_requests WHERE id = ? AND user_id = ?`,
            [rideId, userId]
        );

        if (!ride) {
            console.log(`❌ Ride #${rideId} not found for user ${userId}`);
            return res.status(404).json({ error: 'Ride request not found in database' });
        }

        res.json({ ride });
    } catch (error) {
        console.error('Get single ride error:', error);
        res.status(500).json({ error: 'Internal server error fetching ride' });
    }
});

// 3. Confirm ride payment
router.patch('/rides/:id/pay', authenticateToken, (req, res) => {
    try {
        const rideId = req.params.id;
        const userId = req.user.id;

        run(
            'UPDATE ride_requests SET status = ?, accepted_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
            ['confirmed', rideId, userId]
        );

        console.log(`✅ Ride #${rideId} payment confirmed for user ${userId}`);
        res.json({ ok: true, message: 'Payment confirmed successfully' });
    } catch (error) {
        console.error('Confirm ride payment error:', error);
        res.status(500).json({ error: 'Failed to confirm ride payment' });
    }
});

// 4. Delete/Remove ride from dashboard
router.delete('/rides/:id', authenticateToken, (req, res) => {
    try {
        const rideId = req.params.id;
        const userId = req.user.id;

        const ride = queryOne('SELECT * FROM ride_requests WHERE id = ? AND user_id = ?', [rideId, userId]);

        if (!ride) {
            return res.status(404).json({ error: 'Ride request not found' });
        }

        // Only allow deletion of completed/confirmed/accepted rides
        if (ride.status === 'pending') {
            return res.status(400).json({ error: 'Cannot delete a pending ride. Cancel it instead.' });
        }

        run('DELETE FROM ride_requests WHERE id = ?', [rideId]);
        console.log(`🗑️ Ride #${rideId} deleted by user ${userId}`);
        res.json({ ok: true });
    } catch (error) {
        console.error('Delete ride error:', error);
        res.status(500).json({ error: 'Failed to delete ride' });
    }
});

// 5. Cancel ride request
router.patch('/rides/:id/cancel', authenticateToken, (req, res) => {
    try {
        const rideId = req.params.id;
        const userId = req.user.id;

        run('UPDATE ride_requests SET status = ? WHERE id = ? AND user_id = ?', ['cancelled', rideId, userId]);
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to cancel' });
    }
});

// =================================================================
// 🏨 TOUR BOOKING ROUTES
// =================================================================

// 1. Get all tour bookings
router.get('/my', authenticateToken, (req, res) => {
    try {
        const userId = req.user.id;
        const bookings = query(
            `SELECT id, listing_id, listing_title, date_range, adults, children, notes, status, created_at, confirmed_at
             FROM bookings 
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );
        res.json({ bookings });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get bookings' });
    }
});

// 2. Create new tour booking
router.post('/', optionalAuth, (req, res) => {
    try {
        const { listingId, listingTitle, dateRange, name, email, phone, adults, children, notes } = req.body;
        const userId = req.user ? req.user.id : null;

        console.log(`🆕 Creating new booking for ${listingTitle} | User: ${userId || 'Guest'}`);

        const result = run(
            `INSERT INTO bookings 
            (user_id, listing_id, listing_title, date_range, name, email, phone, adults, children, notes, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [
                userId,
                listingId || 0,
                listingTitle || '',
                dateRange || '',
                name || '',
                email || '',
                phone || '',
                adults || 1,
                children || 0,
                notes || '',
                'pending'
            ]
        );

        const newId = result.lastInsertRowid;
        console.log(`✅ Booking #${newId} created successfully`);

        res.status(201).json({
            ok: true,
            message: 'Booking request received',
            booking: { id: newId }
        });

    } catch (error) {
        console.error('Create booking error:', error);
        res.status(500).json({ error: 'Internal server error creating booking' });
    }
});

// 2. Get single tour booking
router.get('/:id', authenticateToken, (req, res) => {
    try {
        const bookingId = req.params.id;
        const userId = req.user.id;
        const booking = queryOne(`SELECT * FROM bookings WHERE id = ? AND user_id = ?`, [bookingId, userId]);
        if (!booking) return res.status(404).json({ error: 'Booking not found' });
        res.json({ booking });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 3. Confirm tour payment
router.patch('/:id/pay', authenticateToken, (req, res) => {
    try {
        const bookingId = req.params.id;
        const userId = req.user.id;
        run('UPDATE bookings SET status = ?, confirmed_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?', ['confirmed', bookingId, userId]);
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: 'Payment failed' });
    }
});

// 4. Cancel tour booking
router.patch('/:id/cancel', authenticateToken, (req, res) => {
    try {
        const bookingId = req.params.id;
        const userId = req.user.id;
        run('UPDATE bookings SET status = ? WHERE id = ? AND user_id = ?', ['cancelled', bookingId, userId]);
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: 'Cancel failed' });
    }
});

// 5. Delete tour booking
router.delete('/:id', authenticateToken, (req, res) => {
    try {
        const bookingId = req.params.id;
        const userId = req.user.id;
        run('DELETE FROM bookings WHERE id = ? AND user_id = ? AND status = "confirmed"', [bookingId, userId]);
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: 'Delete failed' });
    }
});

module.exports = router;

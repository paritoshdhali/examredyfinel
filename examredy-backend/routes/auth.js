const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const { generateReferralCode, isValidEmail } = require('../utils/helpers');

// Register
router.post('/register', async (req, res) => {
    try {
        const { email, password, name, referralCode } = req.body;

        // Validation
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Please provide all required fields' });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user already exists
        const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Handle referral
        let referredBy = null;
        if (referralCode) {
            const referrer = await db.query('SELECT id FROM users WHERE referral_code = $1', [referralCode]);
            if (referrer.rows.length > 0) {
                referredBy = referrer.rows[0].id;
            }
        }

        // Create user
        const result = await db.query(
            `INSERT INTO users (email, password_hash, name, referred_by) 
       VALUES ($1, $2, $3, $4) RETURNING id`,
            [email, hashedPassword, name, referredBy]
        );

        const userId = result.rows[0].id;

        // Generate and update referral code
        const userReferralCode = generateReferralCode(userId);
        await db.query('UPDATE users SET referral_code = $1 WHERE id = $2', [userReferralCode, userId]);

        // Create referral record if referred
        if (referredBy) {
            await db.query(
                'INSERT INTO referrals (referrer_id, referred_user_id) VALUES ($1, $2)',
                [referredBy, userId]
            );
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId, email, isAdmin: false },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: userId,
                email,
                name,
                referralCode: userReferralCode
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error during registration' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Please provide email and password' });
        }

        // Find user
        const result = await db.query(
            'SELECT id, email, password_hash, name, is_admin, referral_code FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, isAdmin: user.is_admin },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                isAdmin: user.is_admin,
                referralCode: user.referral_code
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error during login' });
    }
});

// Get current user info
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, email, name, is_admin, referral_code, created_at 
       FROM users WHERE id = $1`,
            [req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user: result.rows[0] });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Verify token
router.get('/verify-token', authMiddleware, (req, res) => {
    res.json({
        valid: true,
        userId: req.userId,
        isAdmin: req.isAdmin
    });
});

module.exports = router;

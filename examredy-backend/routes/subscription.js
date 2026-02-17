const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const paymentService = require('../services/paymentService');
const { calculateExpiryTime } = require('../utils/helpers');

// Get all active subscription plans
router.get('/plans', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, name, duration_hours, price 
       FROM subscription_plans 
       WHERE is_active = true 
       ORDER BY duration_hours`
        );
        res.json({ plans: result.rows });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({ error: 'Failed to fetch subscription plans' });
    }
});

// Create Razorpay order
router.post('/create-order', authMiddleware, async (req, res) => {
    try {
        const { planId } = req.body;
        const userId = req.userId;

        // Get plan details
        const planResult = await db.query(
            'SELECT id, name, price FROM subscription_plans WHERE id = $1 AND is_active = true',
            [planId]
        );

        if (planResult.rows.length === 0) {
            return res.status(404).json({ error: 'Subscription plan not found' });
        }

        const plan = planResult.rows[0];
        const receipt = `rcpt_${userId}_${Date.now()}`;

        // Create Razorpay order
        const order = await paymentService.createOrder(plan.price, 'INR', receipt);

        // Store payment record
        await db.query(
            `INSERT INTO payments (user_id, plan_id, amount, razorpay_order_id, status)
       VALUES ($1, $2, $3, $4, 'pending')`,
            [userId, planId, plan.price, order.id]
        );

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            planName: plan.name,
            razorpayKeyId: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ error: 'Failed to create payment order' });
    }
});

// Verify payment and activate subscription
router.post('/verify-payment', authMiddleware, async (req, res) => {
    try {
        const { orderId, paymentId, signature } = req.body;
        const userId = req.userId;

        // Verify signature
        const isValid = paymentService.verifyPaymentSignature(orderId, paymentId, signature);

        if (!isValid) {
            return res.status(400).json({ error: 'Invalid payment signature' });
        }

        // Get payment record
        const paymentResult = await db.query(
            'SELECT id, plan_id, amount FROM payments WHERE razorpay_order_id = $1 AND user_id = $2',
            [orderId, userId]
        );

        if (paymentResult.rows.length === 0) {
            return res.status(404).json({ error: 'Payment record not found' });
        }

        const payment = paymentResult.rows[0];

        // Update payment status
        await db.query(
            `UPDATE payments 
       SET razorpay_payment_id = $1, razorpay_signature = $2, status = 'success' 
       WHERE id = $3`,
            [paymentId, signature, payment.id]
        );

        // Get plan duration
        const planResult = await db.query(
            'SELECT duration_hours FROM subscription_plans WHERE id = $1',
            [payment.plan_id]
        );

        const durationHours = planResult.rows[0].duration_hours;
        const expiresAt = calculateExpiryTime(durationHours);

        // Create subscription
        await db.query(
            `INSERT INTO user_subscriptions (user_id, plan_id, activated_at, expires_at, is_active, source)
       VALUES ($1, $2, NOW(), $3, true, 'payment')`,
            [userId, payment.plan_id, expiresAt]
        );

        res.json({
            success: true,
            message: 'Subscription activated successfully',
            expiresAt
        });

    } catch (error) {
        console.error('Verify payment error:', error);
        res.status(500).json({ error: 'Failed to verify payment' });
    }
});

// Get user's current subscription
router.get('/my-subscription', authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;

        const result = await db.query(
            `SELECT us.id, us.activated_at, us.expires_at, us.is_active, us.source,
              sp.name as plan_name, sp.duration_hours
       FROM user_subscriptions us
       LEFT JOIN subscription_plans sp ON us.plan_id = sp.id
       WHERE us.user_id = $1 AND us.is_active = true AND us.expires_at > NOW()
       ORDER BY us.expires_at DESC
       LIMIT 1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.json({
                hasSubscription: false,
                type: 'free'
            });
        }

        const subscription = result.rows[0];
        res.json({
            hasSubscription: true,
            type: subscription.source === 'referral' ? 'referral' : 'prime',
            planName: subscription.plan_name,
            activatedAt: subscription.activated_at,
            expiresAt: subscription.expires_at,
            hoursRemaining: ((new Date(subscription.expires_at) - new Date()) / (1000 * 60 * 60)).toFixed(2)
        });

    } catch (error) {
        console.error('Get subscription error:', error);
        res.status(500).json({ error: 'Failed to fetch subscription' });
    }
});

// Check if user can practice (subscription + free limit)
router.post('/check-limit', authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;

        // Check active subscription
        const subResult = await db.query(
            `SELECT * FROM user_subscriptions 
       WHERE user_id = $1 AND is_active = true AND expires_at > NOW()
       ORDER BY expires_at DESC LIMIT 1`,
            [userId]
        );

        if (subResult.rows.length > 0) {
            return res.json({
                canPractice: true,
                hasSubscription: true,
                reason: 'active_subscription'
            });
        }

        // Get system settings
        const settingsResult = await db.query(
            'SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN ($1, $2)',
            ['FREE_DAILY_LIMIT', 'FREE_LIMIT_WINDOW_HOURS']
        );

        const settings = {};
        settingsResult.rows.forEach(row => {
            settings[row.setting_key] = parseInt(row.setting_value);
        });

        const freeLimit = settings.FREE_DAILY_LIMIT || 2;

        // Check free usage
        const today = new Date().toISOString().split('T')[0];
        const usageResult = await db.query(
            `SELECT practice_count FROM user_daily_usage 
       WHERE user_id = $1 AND usage_date = $2`,
            [userId, today]
        );

        const currentUsage = usageResult.rows.length > 0 ? usageResult.rows[0].practice_count : 0;
        const canPractice = currentUsage < freeLimit;

        res.json({
            canPractice,
            hasSubscription: false,
            freeUsed: currentUsage,
            freeLimit,
            remaining: Math.max(0, freeLimit - currentUsage)
        });

    } catch (error) {
        console.error('Check limit error:', error);
        res.status(500).json({ error: 'Failed to check practice limit' });
    }
});

module.exports = router;

const db = require('../db');

const subscriptionMiddleware = async (req, res, next) => {
    try {
        const userId = req.userId;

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
        const windowHours = settings.FREE_LIMIT_WINDOW_HOURS || 24;

        // Check if user has active subscription
        const subResult = await db.query(
            `SELECT * FROM user_subscriptions 
       WHERE user_id = $1 AND is_active = true AND expires_at > NOW()
       ORDER BY expires_at DESC LIMIT 1`,
            [userId]
        );

        if (subResult.rows.length > 0) {
            req.hasActiveSubscription = true;
            req.subscriptionExpiry = subResult.rows[0].expires_at;
            return next();
        }

        // Check free usage
        const today = new Date().toISOString().split('T')[0];
        const usageResult = await db.query(
            `SELECT practice_count, last_reset FROM user_daily_usage 
       WHERE user_id = $1 AND usage_date = $2`,
            [userId, today]
        );

        let practiceCount = 0;
        let shouldReset = false;

        if (usageResult.rows.length > 0) {
            const lastReset = new Date(usageResult.rows[0].last_reset);
            const hoursSinceReset = (Date.now() - lastReset.getTime()) / (1000 * 60 * 60);

            if (hoursSinceReset >= windowHours) {
                shouldReset = true;
            } else {
                practiceCount = usageResult.rows[0].practice_count;
            }
        }

        if (shouldReset) {
            await db.query(
                `UPDATE user_daily_usage SET practice_count = 0, last_reset = NOW()
         WHERE user_id = $1 AND usage_date = $2`,
                [userId, today]
            );
            practiceCount = 0;
        }

        req.hasActiveSubscription = false;
        req.freeUsageCount = practiceCount;
        req.freeLimit = freeLimit;
        req.canPractice = practiceCount < freeLimit;

        next();
    } catch (error) {
        console.error('Subscription middleware error:', error);
        res.status(500).json({ error: 'Failed to check subscription status' });
    }
};

module.exports = subscriptionMiddleware;

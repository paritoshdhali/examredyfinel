const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const aiService = require('../services/aiService');
const bcrypt = require('bcryptjs');

// Apply auth and admin middleware to all routes
router.use(authMiddleware);
router.use(adminMiddleware);

// ==================== SYSTEM SETTINGS ====================

// Get all system settings
router.get('/settings', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM system_settings ORDER BY setting_key');
        res.json({ settings: result.rows });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});

// Update system setting
router.put('/settings/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const { value, description } = req.body;

        await db.query(
            `UPDATE system_settings 
       SET setting_value = $1, description = $2, updated_at = NOW() 
       WHERE setting_key = $3`,
            [value, description, key]
        );

        res.json({ success: true, message: 'Setting updated successfully' });
    } catch (error) {
        console.error('Update setting error:', error);
        res.status(500).json({ error: 'Failed to update setting' });
    }
});

// ==================== CATEGORIES ====================

// Get all categories
router.get('/categories', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM categories ORDER BY display_order, name');
        res.json({ categories: result.rows });
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Create category
router.post('/categories', async (req, res) => {
    try {
        const { name, slug, description, imageUrl, displayOrder } = req.body;

        const result = await db.query(
            `INSERT INTO categories (name, slug, description, image_url, display_order)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [name, slug, description, imageUrl, displayOrder || 0]
        );

        res.json({ success: true, category: result.rows[0] });
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ error: 'Failed to create category' });
    }
});

// Update category
router.put('/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, slug, description, imageUrl, displayOrder, isActive } = req.body;

        await db.query(
            `UPDATE categories 
       SET name = $1, slug = $2, description = $3, image_url = $4, 
           display_order = $5, is_active = $6
       WHERE id = $7`,
            [name, slug, description, imageUrl, displayOrder, isActive, id]
        );

        res.json({ success: true, message: 'Category updated successfully' });
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({ error: 'Failed to update category' });
    }
});

// Delete category
router.delete('/categories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM categories WHERE id = $1', [id]);
        res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

// ==================== STATES ====================

// Get all states
router.get('/states', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM states ORDER BY name');
        res.json({ states: result.rows });
    } catch (error) {
        console.error('Get states error:', error);
        res.status(500).json({ error: 'Failed to fetch states' });
    }
});

// Create state
router.post('/states', async (req, res) => {
    try {
        const { name } = req.body;
        const result = await db.query(
            'INSERT INTO states (name) VALUES ($1) RETURNING *',
            [name]
        );
        res.json({ success: true, state: result.rows[0] });
    } catch (error) {
        console.error('Create state error:', error);
        res.status(500).json({ error: 'Failed to create state' });
    }
});

// Update state
router.put('/states/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, isActive } = req.body;
        await db.query(
            'UPDATE states SET name = $1, is_active = $2 WHERE id = $3',
            [name, isActive, id]
        );
        res.json({ success: true, message: 'State updated successfully' });
    } catch (error) {
        console.error('Update state error:', error);
        res.status(500).json({ error: 'Failed to update state' });
    }
});

// Delete state
router.delete('/states/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM states WHERE id = $1', [id]);
        res.json({ success: true, message: 'State deleted successfully' });
    } catch (error) {
        console.error('Delete state error:', error);
        res.status(500).json({ error: 'Failed to delete state' });
    }
});

// ==================== BOARDS ====================

// Get all boards
router.get('/boards', async (req, res) => {
    try {
        const result = await db.query(`
      SELECT b.*, s.name as state_name 
      FROM boards b 
      JOIN states s ON b.state_id = s.id 
      ORDER BY s.name, b.name
    `);
        res.json({ boards: result.rows });
    } catch (error) {
        console.error('Get boards error:', error);
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
});

// Create board
router.post('/boards', async (req, res) => {
    try {
        const { stateId, name } = req.body;
        const result = await db.query(
            'INSERT INTO boards (state_id, name) VALUES ($1, $2) RETURNING *',
            [stateId, name]
        );
        res.json({ success: true, board: result.rows[0] });
    } catch (error) {
        console.error('Create board error:', error);
        res.status(500).json({ error: 'Failed to create board' });
    }
});

// Update board
router.put('/boards/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { stateId, name, isActive } = req.body;
        await db.query(
            'UPDATE boards SET state_id = $1, name = $2, is_active = $3 WHERE id = $4',
            [stateId, name, isActive, id]
        );
        res.json({ success: true, message: 'Board updated successfully' });
    } catch (error) {
        console.error('Update board error:', error);
        res.status(500).json({ error: 'Failed to update board' });
    }
});

// Delete board
router.delete('/boards/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM boards WHERE id = $1', [id]);
        res.json({ success: true, message: 'Board deleted successfully' });
    } catch (error) {
        console.error('Delete board error:', error);
        res.status(500).json({ error: 'Failed to delete board' });
    }
});

// ==================== SUBJECTS ====================

// Get all subjects
router.get('/subjects', async (req, res) => {
    try {
        const result = await db.query(`
      SELECT s.*, 
             c.name as category_name,
             b.name as board_name,
             cl.name as class_name,
             st.name as stream_name,
             l.name as language_name
      FROM subjects s
      LEFT JOIN categories c ON s.category_id = c.id
      LEFT JOIN boards b ON s.board_id = b.id
      LEFT JOIN classes cl ON s.class_id = cl.id
      LEFT JOIN streams st ON s.stream_id = st.id
      LEFT JOIN languages l ON s.language_id = l.id
      ORDER BY s.name
    `);
        res.json({ subjects: result.rows });
    } catch (error) {
        console.error('Get subjects error:', error);
        res.status(500).json({ error: 'Failed to fetch subjects' });
    }
});

// Create subject
router.post('/subjects', async (req, res) => {
    try {
        const { name, categoryId, boardId, classId, streamId, languageId } = req.body;
        const result = await db.query(
            `INSERT INTO subjects (name, category_id, board_id, class_id, stream_id, language_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [name, categoryId, boardId, classId, streamId, languageId]
        );
        res.json({ success: true, subject: result.rows[0] });
    } catch (error) {
        console.error('Create subject error:', error);
        res.status(500).json({ error: 'Failed to create subject' });
    }
});

// Update subject
router.put('/subjects/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, categoryId, boardId, classId, streamId, languageId, isActive } = req.body;
        await db.query(
            `UPDATE subjects 
       SET name = $1, category_id = $2, board_id = $3, class_id = $4, 
           stream_id = $5, language_id = $6, is_active = $7
       WHERE id = $8`,
            [name, categoryId, boardId, classId, streamId, languageId, isActive, id]
        );
        res.json({ success: true, message: 'Subject updated successfully' });
    } catch (error) {
        console.error('Update subject error:', error);
        res.status(500).json({ error: 'Failed to update subject' });
    }
});

// Delete subject
router.delete('/subjects/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM subjects WHERE id = $1', [id]);
        res.json({ success: true, message: 'Subject deleted successfully' });
    } catch (error) {
        console.error('Delete subject error:', error);
        res.status(500).json({ error: 'Failed to delete subject' });
    }
});

// ==================== CHAPTERS ====================

// Get all chapters
router.get('/chapters', async (req, res) => {
    try {
        const { subjectId } = req.query;
        let query = `
      SELECT ch.*, s.name as subject_name 
      FROM chapters ch 
      JOIN subjects s ON ch.subject_id = s.id
    `;
        const params = [];

        if (subjectId) {
            query += ' WHERE ch.subject_id = $1';
            params.push(subjectId);
        }

        query += ' ORDER BY ch.chapter_number, ch.name';

        const result = await db.query(query, params);
        res.json({ chapters: result.rows });
    } catch (error) {
        console.error('Get chapters error:', error);
        res.status(500).json({ error: 'Failed to fetch chapters' });
    }
});

// Create chapter
router.post('/chapters', async (req, res) => {
    try {
        const { subjectId, name, chapterNumber } = req.body;
        const result = await db.query(
            'INSERT INTO chapters (subject_id, name, chapter_number) VALUES ($1, $2, $3) RETURNING *',
            [subjectId, name, chapterNumber]
        );
        res.json({ success: true, chapter: result.rows[0] });
    } catch (error) {
        console.error('Create chapter error:', error);
        res.status(500).json({ error: 'Failed to create chapter' });
    }
});

// Update chapter
router.put('/chapters/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { subjectId, name, chapterNumber, isActive } = req.body;
        await db.query(
            'UPDATE chapters SET subject_id = $1, name = $2, chapter_number = $3, is_active = $4 WHERE id = $5',
            [subjectId, name, chapterNumber, isActive, id]
        );
        res.json({ success: true, message: 'Chapter updated successfully' });
    } catch (error) {
        console.error('Update chapter error:', error);
        res.status(500).json({ error: 'Failed to update chapter' });
    }
});

// Delete chapter
router.delete('/chapters/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM chapters WHERE id = $1', [id]);
        res.json({ success: true, message: 'Chapter deleted successfully' });
    } catch (error) {
        console.error('Delete chapter error:', error);
        res.status(500).json({ error: 'Failed to delete chapter' });
    }
});

// ==================== SUBSCRIPTION PLANS ====================

// Get all subscription plans
router.get('/plans', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM subscription_plans ORDER BY duration_hours');
        res.json({ plans: result.rows });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({ error: 'Failed to fetch plans' });
    }
});

// Create subscription plan
router.post('/plans', async (req, res) => {
    try {
        const { name, durationHours, price } = req.body;
        const result = await db.query(
            'INSERT INTO subscription_plans (name, duration_hours, price) VALUES ($1, $2, $3) RETURNING *',
            [name, durationHours, price]
        );
        res.json({ success: true, plan: result.rows[0] });
    } catch (error) {
        console.error('Create plan error:', error);
        res.status(500).json({ error: 'Failed to create plan' });
    }
});

// Update subscription plan
router.put('/plans/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, durationHours, price, isActive } = req.body;
        await db.query(
            'UPDATE subscription_plans SET name = $1, duration_hours = $2, price = $3, is_active = $4 WHERE id = $5',
            [name, durationHours, price, isActive, id]
        );
        res.json({ success: true, message: 'Plan updated successfully' });
    } catch (error) {
        console.error('Update plan error:', error);
        res.status(500).json({ error: 'Failed to update plan' });
    }
});

// Delete subscription plan
router.delete('/plans/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM subscription_plans WHERE id = $1', [id]);
        res.json({ success: true, message: 'Plan deleted successfully' });
    } catch (error) {
        console.error('Delete plan error:', error);
        res.status(500).json({ error: 'Failed to delete plan' });
    }
});

// ==================== USERS ====================

// Get all users
router.get('/users', async (req, res) => {
    try {
        const result = await db.query(`
      SELECT id, email, name, is_admin, referral_code, created_at,
             (SELECT COUNT(*) FROM user_subscriptions us 
              WHERE us.user_id = users.id AND us.is_active = true AND us.expires_at > NOW()) as has_active_subscription
      FROM users 
      ORDER BY created_at DESC
    `);
        res.json({ users: result.rows });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Create user
router.post('/users', async (req, res) => {
    try {
        const { email, password, name, isAdmin } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await db.query(
            'INSERT INTO users (email, password_hash, name, is_admin) VALUES ($1, $2, $3, $4) RETURNING *',
            [email, hashedPassword, name, isAdmin || false]
        );
        res.json({ success: true, user: result.rows[0] });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// Update user
router.put('/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, isAdmin } = req.body;
        await db.query(
            'UPDATE users SET name = $1, is_admin = $2 WHERE id = $3',
            [name, isAdmin, id]
        );
        res.json({ success: true, message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM users WHERE id = $1', [id]);
        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// ==================== AI MANAGEMENT ====================

// Trigger AI fetch for states
router.post('/ai-fetch/states', async (req, res) => {
    try {
        const states = await aiService.fetchStates();
        res.json({ success: true, states });
    } catch (error) {
        console.error('AI fetch states error:', error);
        res.status(500).json({ error: 'Failed to fetch states via AI' });
    }
});

// Trigger AI fetch for boards
router.post('/ai-fetch/boards', async (req, res) => {
    try {
        const { stateName } = req.body;
        const boards = await aiService.fetchBoards(stateName);
        res.json({ success: true, boards });
    } catch (error) {
        console.error('AI fetch boards error:', error);
        res.status(500).json({ error: 'Failed to fetch boards via AI' });
    }
});

// Get AI providers
router.get('/ai-providers', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM ai_providers ORDER BY priority');
        res.json({ providers: result.rows });
    } catch (error) {
        console.error('Get AI providers error:', error);
        res.status(500).json({ error: 'Failed to fetch AI providers' });
    }
});

// Update AI provider
router.put('/ai-providers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { apiKey, isActive, priority } = req.body;

        await db.query(
            'UPDATE ai_providers SET api_key = $1, is_active = $2, priority = $3 WHERE id = $4',
            [apiKey, isActive, priority, id]
        );

        // Reinitialize AI service
        await aiService.initialize();

        res.json({ success: true, message: 'AI provider updated successfully' });
    } catch (error) {
        console.error('Update AI provider error:', error);
        res.status(500).json({ error: 'Failed to update AI provider' });
    }
});

// ==================== ADS MANAGEMENT ====================

// Get ads settings
router.get('/ads', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM ads_settings');
        res.json({ settings: result.rows });
    } catch (error) {
        console.error('Get ads settings error:', error);
        res.status(500).json({ error: 'Failed to fetch ads settings' });
    }
});

// Update ads setting
router.put('/ads/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;

        await db.query(
            'UPDATE ads_settings SET setting_value = $1, updated_at = NOW() WHERE setting_key = $2',
            [value, key]
        );

        res.json({ success: true, message: 'Ads setting updated successfully' });
    } catch (error) {
        console.error('Update ads setting error:', error);
        res.status(500).json({ error: 'Failed to update ads setting' });
    }
});

// ==================== ANALYTICS ====================

// Get dashboard analytics
router.get('/analytics', async (req, res) => {
    try {
        // Total users
        const usersResult = await db.query('SELECT COUNT(*) as count FROM users');
        const totalUsers = parseInt(usersResult.rows[0].count);

        // Active subscriptions
        const subsResult = await db.query(
            'SELECT COUNT(*) as count FROM user_subscriptions WHERE is_active = true AND expires_at > NOW()'
        );
        const activeSubscriptions = parseInt(subsResult.rows[0].count);

        // Total revenue
        const revenueResult = await db.query(
            "SELECT SUM(amount) as total FROM payments WHERE status = 'success'"
        );
        const totalRevenue = parseFloat(revenueResult.rows[0].total || 0);

        // Total practice sessions
        const sessionsResult = await db.query(
            'SELECT COUNT(DISTINCT session_id) as count FROM mcq_user_history'
        );
        const totalSessions = parseInt(sessionsResult.rows[0].count);

        // MCQ pool count
        const mcqResult = await db.query('SELECT COUNT(*) as count FROM mcq_pool');
        const totalMCQs = parseInt(mcqResult.rows[0].count);

        // Recent payments
        const recentPayments = await db.query(`
      SELECT p.*, u.name as user_name, sp.name as plan_name
      FROM payments p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN subscription_plans sp ON p.plan_id = sp.id
      WHERE p.status = 'success'
      ORDER BY p.created_at DESC
      LIMIT 10
    `);

        res.json({
            totalUsers,
            activeSubscriptions,
            totalRevenue,
            totalSessions,
            totalMCQs,
            recentPayments: recentPayments.rows
        });

    } catch (error) {
        console.error('Get analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

module.exports = router;

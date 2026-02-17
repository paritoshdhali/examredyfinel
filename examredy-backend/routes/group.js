const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const { v4: uuidv4 } = require('crypto').randomUUID || require('uuid').v4;

// Create group session
router.post('/create', authMiddleware, async (req, res) => {
    try {
        const { subjectId, chapterId } = req.body;
        const userId = req.userId;

        // Get group size limit from settings
        const settingResult = await db.query(
            "SELECT setting_value FROM system_settings WHERE setting_key = 'GROUP_SIZE_LIMIT'"
        );
        const maxParticipants = parseInt(settingResult.rows[0]?.setting_value || '10');

        // Create group session
        const result = await db.query(
            `INSERT INTO group_sessions (created_by, subject_id, chapter_id, status, max_participants)
       VALUES ($1, $2, $3, 'waiting', $4)
       RETURNING id`,
            [userId, subjectId, chapterId, maxParticipants]
        );

        const sessionId = result.rows[0].id;

        // Add creator as first participant
        await db.query(
            'INSERT INTO group_participants (session_id, user_id) VALUES ($1, $2)',
            [sessionId, userId]
        );

        res.json({
            success: true,
            sessionId,
            message: 'Group session created successfully'
        });

    } catch (error) {
        console.error('Create group error:', error);
        res.status(500).json({ error: 'Failed to create group session' });
    }
});

// Join group session
router.post('/join/:sessionId', authMiddleware, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.userId;

        // Check if session exists and is waiting
        const sessionResult = await db.query(
            'SELECT status, max_participants FROM group_sessions WHERE id = $1',
            [sessionId]
        );

        if (sessionResult.rows.length === 0) {
            return res.status(404).json({ error: 'Group session not found' });
        }

        const session = sessionResult.rows[0];

        if (session.status !== 'waiting') {
            return res.status(400).json({ error: 'Group session already started or completed' });
        }

        // Check participant count
        const countResult = await db.query(
            'SELECT COUNT(*) as count FROM group_participants WHERE session_id = $1',
            [sessionId]
        );

        const participantCount = parseInt(countResult.rows[0].count);

        if (participantCount >= session.max_participants) {
            return res.status(400).json({ error: 'Group session is full' });
        }

        // Check if user already joined
        const existingResult = await db.query(
            'SELECT id FROM group_participants WHERE session_id = $1 AND user_id = $2',
            [sessionId, userId]
        );

        if (existingResult.rows.length > 0) {
            return res.status(400).json({ error: 'You already joined this session' });
        }

        // Add participant
        await db.query(
            'INSERT INTO group_participants (session_id, user_id) VALUES ($1, $2)',
            [sessionId, userId]
        );

        res.json({
            success: true,
            message: 'Joined group session successfully',
            participantCount: participantCount + 1
        });

    } catch (error) {
        console.error('Join group error:', error);
        res.status(500).json({ error: 'Failed to join group session' });
    }
});

// Start group session
router.post('/start/:sessionId', authMiddleware, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.userId;

        // Check if user is the creator
        const sessionResult = await db.query(
            'SELECT created_by, subject_id, chapter_id, status FROM group_sessions WHERE id = $1',
            [sessionId]
        );

        if (sessionResult.rows.length === 0) {
            return res.status(404).json({ error: 'Group session not found' });
        }

        const session = sessionResult.rows[0];

        if (session.created_by !== userId) {
            return res.status(403).json({ error: 'Only the session creator can start the session' });
        }

        if (session.status !== 'waiting') {
            return res.status(400).json({ error: 'Session already started or completed' });
        }

        // Get participants
        const participantsResult = await db.query(
            'SELECT user_id FROM group_participants WHERE session_id = $1',
            [sessionId]
        );

        if (participantsResult.rows.length < 2) {
            return res.status(400).json({ error: 'Need at least 2 participants to start' });
        }

        // Get MCQ count from settings
        const settingResult = await db.query(
            "SELECT setting_value FROM system_settings WHERE setting_key = 'MCQ_PER_SESSION'"
        );
        const mcqPerUser = parseInt(settingResult.rows[0]?.setting_value || '10');

        // Get unique MCQs for each participant
        const totalMCQsNeeded = participantsResult.rows.length * mcqPerUser;

        const mcqResult = await db.query(
            `SELECT id FROM mcq_pool 
       WHERE subject_id = $1 AND chapter_id = $2
       ORDER BY RANDOM() 
       LIMIT $3`,
            [session.subject_id, session.chapter_id, totalMCQsNeeded]
        );

        if (mcqResult.rows.length < totalMCQsNeeded) {
            return res.status(400).json({
                error: 'Not enough MCQs available for all participants',
                needed: totalMCQsNeeded,
                available: mcqResult.rows.length
            });
        }

        // Update session status
        await db.query(
            "UPDATE group_sessions SET status = 'active', started_at = NOW() WHERE id = $1",
            [sessionId]
        );

        res.json({
            success: true,
            message: 'Group session started',
            participantCount: participantsResult.rows.length
        });

    } catch (error) {
        console.error('Start group error:', error);
        res.status(500).json({ error: 'Failed to start group session' });
    }
});

// Submit answer in group session
router.post('/submit-answer', authMiddleware, async (req, res) => {
    try {
        const { sessionId, mcqId, selectedOption } = req.body;
        const userId = req.userId;

        if (!['A', 'B', 'C', 'D'].includes(selectedOption)) {
            return res.status(400).json({ error: 'Invalid option' });
        }

        // Get MCQ details
        const mcqResult = await db.query(
            'SELECT correct_option, explanation FROM mcq_pool WHERE id = $1',
            [mcqId]
        );

        if (mcqResult.rows.length === 0) {
            return res.status(404).json({ error: 'MCQ not found' });
        }

        const mcq = mcqResult.rows[0];
        const isCorrect = selectedOption === mcq.correct_option;

        // Store in group results
        await db.query(
            `INSERT INTO group_results (session_id, user_id, mcq_id, selected_option, is_correct)
       VALUES ($1, $2, $3, $4, $5)`,
            [sessionId, userId, mcqId, selectedOption, isCorrect]
        );

        // Update participant score
        if (isCorrect) {
            await db.query(
                `UPDATE group_participants 
         SET score = score + 10 
         WHERE session_id = $1 AND user_id = $2`,
                [sessionId, userId]
            );
        }

        res.json({
            correct: isCorrect,
            correctOption: mcq.correct_option,
            explanation: mcq.explanation
        });

    } catch (error) {
        console.error('Group submit answer error:', error);
        res.status(500).json({ error: 'Failed to submit answer' });
    }
});

// Get group leaderboard
router.get('/leaderboard/:sessionId', authMiddleware, async (req, res) => {
    try {
        const { sessionId } = req.params;

        // Calculate accuracy and rank
        const result = await db.query(
            `SELECT 
        gp.user_id,
        u.name,
        gp.score,
        COUNT(gr.id) as total_answered,
        SUM(CASE WHEN gr.is_correct THEN 1 ELSE 0 END) as correct_count
       FROM group_participants gp
       JOIN users u ON gp.user_id = u.id
       LEFT JOIN group_results gr ON gr.session_id = gp.session_id AND gr.user_id = gp.user_id
       WHERE gp.session_id = $1
       GROUP BY gp.user_id, u.name, gp.score
       ORDER BY gp.score DESC, total_answered DESC`,
            [sessionId]
        );

        const leaderboard = result.rows.map((row, index) => ({
            rank: index + 1,
            userId: row.user_id,
            name: row.name,
            score: row.score || 0,
            totalAnswered: parseInt(row.total_answered) || 0,
            correctCount: parseInt(row.correct_count) || 0,
            accuracy: row.total_answered > 0
                ? ((row.correct_count / row.total_answered) * 100).toFixed(2)
                : '0.00'
        }));

        // Update ranks in database
        for (const entry of leaderboard) {
            await db.query(
                `UPDATE group_participants 
         SET rank = $1, accuracy = $2 
         WHERE session_id = $3 AND user_id = $4`,
                [entry.rank, entry.accuracy, sessionId, entry.userId]
            );
        }

        res.json({ leaderboard });

    } catch (error) {
        console.error('Get leaderboard error:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

// Get session status
router.get('/status/:sessionId', authMiddleware, async (req, res) => {
    try {
        const { sessionId } = req.params;

        const result = await db.query(
            `SELECT gs.*, 
              (SELECT COUNT(*) FROM group_participants WHERE session_id = gs.id) as participant_count
       FROM group_sessions gs
       WHERE gs.id = $1`,
            [sessionId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Session not found' });
        }

        res.json({ session: result.rows[0] });

    } catch (error) {
        console.error('Get session status error:', error);
        res.status(500).json({ error: 'Failed to fetch session status' });
    }
});

module.exports = router;

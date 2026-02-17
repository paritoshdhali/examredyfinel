const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const subscriptionMiddleware = require('../middleware/subscriptionMiddleware');
const aiService = require('../services/aiService');
const { v4: uuidv4 } = require('crypto').randomUUID || require('uuid').v4;
const { formatDate } = require('../utils/helpers');

// Start practice session
router.post('/start-session', authMiddleware, subscriptionMiddleware, async (req, res) => {
    try {
        const { subjectId, chapterId, languageId } = req.body;
        const userId = req.userId;

        // Check if user can practice
        if (!req.hasActiveSubscription && !req.canPractice) {
            return res.status(403).json({
                error: 'Free limit reached',
                limitReached: true,
                freeUsageCount: req.freeUsageCount,
                freeLimit: req.freeLimit
            });
        }

        // Get MCQ_PER_SESSION from settings
        const settingResult = await db.query(
            "SELECT setting_value FROM system_settings WHERE setting_key = 'MCQ_PER_SESSION'"
        );
        const mcqCount = parseInt(settingResult.rows[0]?.setting_value || '10');

        // Get user's answered MCQ IDs to avoid duplicates
        const historyResult = await db.query(
            'SELECT DISTINCT mcq_id FROM mcq_user_history WHERE user_id = $1',
            [userId]
        );
        const answeredIds = historyResult.rows.map(row => row.mcq_id);

        // Fetch unique MCQs that user hasn't seen
        let query = `
      SELECT id, question_text, option_a, option_b, option_c, option_d, difficulty
      FROM mcq_pool
      WHERE subject_id = $1 AND chapter_id = $2 AND language_id = $3
    `;
        const params = [subjectId, chapterId, languageId];

        if (answeredIds.length > 0) {
            query += ` AND id NOT IN (${answeredIds.join(',')})`;
        }

        query += ` ORDER BY RANDOM() LIMIT $4`;
        params.push(mcqCount);

        const mcqResult = await db.query(query, params);

        // If not enough MCQs in database, generate more using AI
        if (mcqResult.rows.length < mcqCount) {
            try {
                // Get subject and chapter names
                const subjectResult = await db.query('SELECT name FROM subjects WHERE id = $1', [subjectId]);
                const chapterResult = await db.query('SELECT name FROM chapters WHERE id = $1', [chapterId]);
                const languageResult = await db.query('SELECT name FROM languages WHERE id = $1', [languageId]);

                if (subjectResult.rows.length > 0 && chapterResult.rows.length > 0) {
                    const subjectName = subjectResult.rows[0].name;
                    const chapterName = chapterResult.rows[0].name;
                    const languageName = languageResult.rows[0]?.name || 'English';

                    const needed = mcqCount - mcqResult.rows.length;
                    const generatedMCQs = await aiService.generateMCQs(subjectName, chapterName, languageName, needed);

                    // Store generated MCQs
                    await aiService.storeMCQs(generatedMCQs, subjectId, chapterId, languageId);

                    // Fetch again
                    const newMcqResult = await db.query(query, params);
                    mcqResult.rows = newMcqResult.rows;
                }
            } catch (aiError) {
                console.error('AI generation error:', aiError);
                // Continue with available MCQs
            }
        }

        if (mcqResult.rows.length === 0) {
            return res.status(404).json({ error: 'No MCQs available for this selection' });
        }

        // Create session ID
        const sessionId = uuidv4();

        // Update usage tracking if free user
        if (!req.hasActiveSubscription) {
            const today = formatDate(new Date());
            await db.query(
                `INSERT INTO user_daily_usage (user_id, usage_date, practice_count, last_reset)
         VALUES ($1, $2, 1, NOW())
         ON CONFLICT (user_id, usage_date)
         DO UPDATE SET practice_count = user_daily_usage.practice_count + 1`,
                [userId, today]
            );
        }

        // Track referral usage for bonus activation
        const today = formatDate(new Date());
        await db.query(
            `UPDATE referrals 
       SET first_practice_date = CASE 
         WHEN first_practice_date IS NULL THEN $1 
         ELSE first_practice_date 
       END,
       second_practice_date = CASE 
         WHEN first_practice_date IS NOT NULL 
         AND first_practice_date != $1 
         AND second_practice_date IS NULL 
         THEN $1 
         ELSE second_practice_date 
       END
       WHERE referred_user_id = $2`,
            [today, userId]
        );

        // Format MCQs for response (without correct answer and explanation)
        const questions = mcqResult.rows.map(mcq => ({
            id: mcq.id,
            question: mcq.question_text,
            options: {
                A: mcq.option_a,
                B: mcq.option_b,
                C: mcq.option_c,
                D: mcq.option_d
            },
            difficulty: mcq.difficulty
        }));

        res.json({
            sessionId,
            questions,
            totalQuestions: questions.length,
            hasSubscription: req.hasActiveSubscription
        });

    } catch (error) {
        console.error('Start session error:', error);
        res.status(500).json({ error: 'Failed to start practice session' });
    }
});

// Submit answer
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

        // Store in history
        await db.query(
            `INSERT INTO mcq_user_history (user_id, mcq_id, selected_option, is_correct, session_id)
       VALUES ($1, $2, $3, $4, $5)`,
            [userId, mcqId, selectedOption, isCorrect, sessionId]
        );

        res.json({
            correct: isCorrect,
            correctOption: mcq.correct_option,
            explanation: mcq.explanation
        });

    } catch (error) {
        console.error('Submit answer error:', error);
        res.status(500).json({ error: 'Failed to submit answer' });
    }
});

// Complete session and get results
router.post('/complete-session', authMiddleware, async (req, res) => {
    try {
        const { sessionId } = req.body;
        const userId = req.userId;

        // Get session results
        const result = await db.query(
            `SELECT 
        COUNT(*) as total_questions,
        SUM(CASE WHEN is_correct = true THEN 1 ELSE 0 END) as correct_answers
       FROM mcq_user_history
       WHERE user_id = $1 AND session_id = $2`,
            [userId, sessionId]
        );

        const stats = result.rows[0];
        const accuracy = stats.total_questions > 0
            ? ((stats.correct_answers / stats.total_questions) * 100).toFixed(2)
            : 0;

        // Check and activate referral bonus
        await this.checkReferralBonus(userId);

        res.json({
            totalQuestions: parseInt(stats.total_questions),
            correctAnswers: parseInt(stats.correct_answers),
            wrongAnswers: parseInt(stats.total_questions) - parseInt(stats.correct_answers),
            accuracy: parseFloat(accuracy),
            score: parseInt(stats.correct_answers) * 10
        });

    } catch (error) {
        console.error('Complete session error:', error);
        res.status(500).json({ error: 'Failed to complete session' });
    }
});

// Check and activate referral bonus
async function checkReferralBonus(userId) {
    try {
        const referralResult = await db.query(
            `SELECT id, referrer_id, first_practice_date, second_practice_date, bonus_activated
       FROM referrals
       WHERE referred_user_id = $1 AND bonus_activated = false`,
            [userId]
        );

        if (referralResult.rows.length > 0) {
            const referral = referralResult.rows[0];

            // Check if practiced on 2 different days
            if (referral.first_practice_date && referral.second_practice_date) {
                // Activate 1.5 hour bonus for referrer
                const expiresAt = new Date();
                expiresAt.setHours(expiresAt.getHours() + 1.5);

                await db.query(
                    `INSERT INTO user_subscriptions (user_id, plan_id, activated_at, expires_at, is_active, source)
           VALUES ($1, NULL, NOW(), $2, true, 'referral')`,
                    [referral.referrer_id, expiresAt]
                );

                await db.query(
                    'UPDATE referrals SET bonus_activated = true, bonus_expires_at = $1 WHERE id = $2',
                    [expiresAt, referral.id]
                );

                console.log(`Referral bonus activated for user ${referral.referrer_id}`);
            }
        }
    } catch (error) {
        console.error('Referral bonus check error:', error);
    }
}

// Get practice history
router.get('/history', authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { limit = 20, offset = 0 } = req.query;

        const result = await db.query(
            `SELECT 
        session_id,
        MIN(answered_at) as session_date,
        COUNT(*) as total_questions,
        SUM(CASE WHEN is_correct = true THEN 1 ELSE 0 END) as correct_answers
       FROM mcq_user_history
       WHERE user_id = $1
       GROUP BY session_id
       ORDER BY MIN(answered_at) DESC
       LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const sessions = result.rows.map(session => ({
            sessionId: session.session_id,
            date: session.session_date,
            totalQuestions: parseInt(session.total_questions),
            correctAnswers: parseInt(session.correct_answers),
            accuracy: ((parseInt(session.correct_answers) / parseInt(session.total_questions)) * 100).toFixed(2)
        }));

        res.json({ sessions });

    } catch (error) {
        console.error('Get history error:', error);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all active states
router.get('/states', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, name FROM states WHERE is_active = true ORDER BY name'
        );
        res.json({ states: result.rows });
    } catch (error) {
        console.error('Get states error:', error);
        res.status(500).json({ error: 'Failed to fetch states' });
    }
});

// Get all active languages
router.get('/languages', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, name, code FROM languages WHERE is_active = true ORDER BY name'
        );
        res.json({ languages: result.rows });
    } catch (error) {
        console.error('Get languages error:', error);
        res.status(500).json({ error: 'Failed to fetch languages' });
    }
});

// Get all active categories
router.get('/categories', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, name, slug, description, image_url 
       FROM categories 
       WHERE is_active = true 
       ORDER BY display_order, name`
        );
        res.json({ categories: result.rows });
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// Get boards by state
router.get('/boards/:stateId', async (req, res) => {
    try {
        const { stateId } = req.params;
        const result = await db.query(
            'SELECT id, name FROM boards WHERE state_id = $1 AND is_active = true ORDER BY name',
            [stateId]
        );
        res.json({ boards: result.rows });
    } catch (error) {
        console.error('Get boards error:', error);
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
});

// Get boards (all or filtered)
router.get('/boards', async (req, res) => {
    try {
        const { stateId } = req.query;
        let query = 'SELECT b.id, b.name, s.name as state_name FROM boards b JOIN states s ON b.state_id = s.id WHERE b.is_active = true';
        const params = [];

        if (stateId) {
            query += ' AND b.state_id = $1';
            params.push(stateId);
        }

        query += ' ORDER BY b.name';

        const result = await db.query(query, params);
        res.json({ boards: result.rows });
    } catch (error) {
        console.error('Get boards error:', error);
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
});

// Get classes by board
router.get('/classes/:boardId', async (req, res) => {
    try {
        const { boardId } = req.params;
        const result = await db.query(
            'SELECT id, name FROM classes WHERE board_id = $1 AND is_active = true ORDER BY name',
            [boardId]
        );
        res.json({ classes: result.rows });
    } catch (error) {
        console.error('Get classes error:', error);
        res.status(500).json({ error: 'Failed to fetch classes' });
    }
});

// Get streams by class
router.get('/streams/:classId', async (req, res) => {
    try {
        const { classId } = req.params;
        const result = await db.query(
            'SELECT id, name FROM streams WHERE class_id = $1 AND is_active = true ORDER BY name',
            [classId]
        );
        res.json({ streams: result.rows });
    } catch (error) {
        console.error('Get streams error:', error);
        res.status(500).json({ error: 'Failed to fetch streams' });
    }
});

// Get subjects with filters
router.get('/subjects', async (req, res) => {
    try {
        const { categoryId, boardId, classId, streamId, languageId } = req.query;

        let query = `
      SELECT s.id, s.name, 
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
      WHERE s.is_active = true
    `;

        const params = [];
        let paramCount = 1;

        if (categoryId) {
            query += ` AND s.category_id = $${paramCount}`;
            params.push(categoryId);
            paramCount++;
        }
        if (boardId) {
            query += ` AND s.board_id = $${paramCount}`;
            params.push(boardId);
            paramCount++;
        }
        if (classId) {
            query += ` AND s.class_id = $${paramCount}`;
            params.push(classId);
            paramCount++;
        }
        if (streamId) {
            query += ` AND s.stream_id = $${paramCount}`;
            params.push(streamId);
            paramCount++;
        }
        if (languageId) {
            query += ` AND s.language_id = $${paramCount}`;
            params.push(languageId);
            paramCount++;
        }

        query += ' ORDER BY s.name';

        const result = await db.query(query, params);
        res.json({ subjects: result.rows });
    } catch (error) {
        console.error('Get subjects error:', error);
        res.status(500).json({ error: 'Failed to fetch subjects' });
    }
});

// Get chapters by subject
router.get('/chapters/:subjectId', async (req, res) => {
    try {
        const { subjectId } = req.params;
        const result = await db.query(
            `SELECT id, name, chapter_number 
       FROM chapters 
       WHERE subject_id = $1 AND is_active = true 
       ORDER BY chapter_number, name`,
            [subjectId]
        );
        res.json({ chapters: result.rows });
    } catch (error) {
        console.error('Get chapters error:', error);
        res.status(500).json({ error: 'Failed to fetch chapters' });
    }
});

module.exports = router;

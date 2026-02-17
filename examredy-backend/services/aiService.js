const axios = require('axios');
const db = require('../db');
const { generateQuestionHash } = require('../utils/helpers');

class AIService {
    constructor() {
        this.activeProvider = null;
        this.providerConfig = {};
    }

    // Initialize AI provider from database
    async initialize() {
        try {
            const result = await db.query(
                'SELECT * FROM ai_providers WHERE is_active = true ORDER BY priority LIMIT 1'
            );

            if (result.rows.length > 0) {
                this.activeProvider = result.rows[0].provider_name;
                this.providerConfig = result.rows[0];
            }
        } catch (error) {
            console.error('Failed to initialize AI provider:', error);
        }
    }

    // Generate MCQs using AI
    async generateMCQs(subject, chapter, language, count = 10) {
        if (!this.activeProvider) {
            await this.initialize();
        }

        if (!this.activeProvider) {
            throw new Error('No active AI provider configured');
        }

        try {
            if (this.activeProvider === 'openai') {
                return await this.generateWithOpenAI(subject, chapter, language, count);
            } else if (this.activeProvider === 'gemini') {
                return await this.generateWithGemini(subject, chapter, language, count);
            }
        } catch (error) {
            console.error('AI MCQ generation error:', error);
            throw error;
        }
    }

    // OpenAI implementation
    async generateWithOpenAI(subject, chapter, language, count) {
        const prompt = `Generate ${count} multiple choice questions about "${chapter}" in the subject "${subject}".
    
Requirements:
- Language: ${language}
- Each question must have exactly 4 options (A, B, C, D)
- Mark the correct option
- Provide a detailed explanation for the correct answer
- Questions should be of varying difficulty
- Format as JSON array

Response format:
[
  {
    "question": "Question text here?",
    "options": {
      "A": "Option A text",
      "B": "Option B text",
      "C": "Option C text",
      "D": "Option D text"
    },
    "correct": "A",
    "explanation": "Detailed explanation here",
    "difficulty": "easy|medium|hard"
  }
]`;

        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: 'You are an expert educator creating high-quality MCQ questions.' },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.7,
                max_tokens: 2000
            },
            {
                headers: {
                    'Authorization': `Bearer ${this.providerConfig.api_key}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const content = response.data.choices[0].message.content;
        return JSON.parse(content);
    }

    // Gemini implementation
    async generateWithGemini(subject, chapter, language, count) {
        const prompt = `Generate ${count} multiple choice questions about "${chapter}" in the subject "${subject}".
    
Requirements:
- Language: ${language}
- Each question must have exactly 4 options (A, B, C, D)
- Mark the correct option
- Provide a detailed explanation for the correct answer
- Questions should be of varying difficulty
- Format as JSON array

Response format:
[
  {
    "question": "Question text here?",
    "options": {
      "A": "Option A text",
      "B": "Option B text",
      "C": "Option C text",
      "D": "Option D text"
    },
    "correct": "A",
    "explanation": "Detailed explanation here",
    "difficulty": "easy|medium|hard"
  }
]`;

        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.providerConfig.api_key}`,
            {
                contents: [{
                    parts: [{ text: prompt }]
                }]
            },
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            }
        );

        const content = response.data.candidates[0].content.parts[0].text;
        // Extract JSON from markdown code blocks if present
        const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/\[[\s\S]*\]/);
        const jsonContent = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content;
        return JSON.parse(jsonContent);
    }

    // Store generated MCQs in database
    async storeMCQs(mcqs, subjectId, chapterId, languageId) {
        const stored = [];

        for (const mcq of mcqs) {
            const questionHash = generateQuestionHash(
                mcq.question,
                Object.values(mcq.options)
            );

            try {
                const result = await db.query(
                    `INSERT INTO mcq_pool 
          (subject_id, chapter_id, question_text, option_a, option_b, option_c, option_d, 
           correct_option, explanation, difficulty, language_id, question_hash)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT (question_hash) DO NOTHING
          RETURNING id`,
                    [
                        subjectId,
                        chapterId,
                        mcq.question,
                        mcq.options.A,
                        mcq.options.B,
                        mcq.options.C,
                        mcq.options.D,
                        mcq.correct,
                        mcq.explanation,
                        mcq.difficulty || 'medium',
                        languageId,
                        questionHash
                    ]
                );

                if (result.rows.length > 0) {
                    stored.push(result.rows[0].id);
                }
            } catch (error) {
                console.error('Error storing MCQ:', error);
            }
        }

        return stored;
    }

    // Fetch states via AI
    async fetchStates() {
        const prompt = 'List all states and union territories of India. Return as JSON array: [{"name": "State Name"}]';

        try {
            const response = await this.callAI(prompt);
            return JSON.parse(response);
        } catch (error) {
            console.error('AI fetch states error:', error);
            return [];
        }
    }

    // Fetch boards by state via AI
    async fetchBoards(stateName) {
        const prompt = `List all education boards available in ${stateName}, India. Return as JSON array: [{"name": "Board Name"}]`;

        try {
            const response = await this.callAI(prompt);
            return JSON.parse(response);
        } catch (error) {
            console.error('AI fetch boards error:', error);
            return [];
        }
    }

    // Generic AI call
    async callAI(prompt) {
        if (!this.activeProvider) {
            await this.initialize();
        }

        if (this.activeProvider === 'openai') {
            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                {
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.7
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.providerConfig.api_key}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            return response.data.choices[0].message.content;
        } else if (this.activeProvider === 'gemini') {
            const response = await axios.post(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.providerConfig.api_key}`,
                {
                    contents: [{
                        parts: [{ text: prompt }]
                    }]
                }
            );
            return response.data.candidates[0].content.parts[0].text;
        }

        throw new Error('No AI provider available');
    }
}

module.exports = new AIService();

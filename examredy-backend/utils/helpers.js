const crypto = require('crypto');

// Generate unique hash for MCQ questions
const generateQuestionHash = (questionText, options) => {
    const content = questionText + options.join('');
    return crypto.createHash('sha256').update(content).digest('hex');
};

// Generate random referral code
const generateReferralCode = (userId) => {
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `REF${userId}${randomStr}`;
};

// Calculate expiry time
const calculateExpiryTime = (hours) => {
    const now = new Date();
    now.setHours(now.getHours() + hours);
    return now;
};

// Validate email format
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Format date to YYYY-MM-DD
const formatDate = (date) => {
    return new Date(date).toISOString().split('T')[0];
};

module.exports = {
    generateQuestionHash,
    generateReferralCode,
    calculateExpiryTime,
    isValidEmail,
    formatDate
};

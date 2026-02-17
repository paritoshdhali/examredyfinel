const jwt = require('jsonwebtoken');

const authMiddleware = async (req, res, next) => {
    try {
        // Get token from header
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ error: 'No authentication token, access denied' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach user to request
        req.userId = decoded.userId;
        req.userEmail = decoded.email;
        req.isAdmin = decoded.isAdmin;

        next();
    } catch (error) {
        res.status(401).json({ error: 'Token is invalid or expired' });
    }
};

module.exports = authMiddleware;

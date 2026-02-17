const adminMiddleware = (req, res, next) => {
    if (!req.isAdmin) {
        return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }
    next();
};

module.exports = adminMiddleware;

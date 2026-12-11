const db = require("../db");

const authMiddleware = (req, res, next) => {
    // Temporary login: default user is Rahim (ID 1)
    const userId = Number(req.headers["x-user-id"] || 1);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid user ID"
        });
    }

    const user = db.prepare(
        "SELECT id, name, email, balance FROM users WHERE id = ?"
    ).get(userId);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User not found"
        });
    }

    req.user = user;
    next();
};

module.exports = authMiddleware;
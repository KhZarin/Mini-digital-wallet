const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    addMoney,
    getStatement
} = require("../controllers/walletController");

// F3: Add Money
router.post(
    "/add",
    authMiddleware,
    addMoney
);

// F4: Statement
router.get(
    "/transactions",
    authMiddleware,
    getStatement
);

module.exports = router;
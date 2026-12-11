
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import Member 2 Wallet Routes
const walletRoutes = require("./routes/walletRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// ===================================
// HOME ROUTE
// ===================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Mini Digital Wallet Backend Running!"
    });
});

// ===================================
// HEALTH CHECK
// ===================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Wallet API is working"
    });
});

// ===================================
// MEMBER 2: WALLET ROUTES
// ===================================

// F3: Add Money
// F4: Statement and Filters

app.use("/api/wallet", walletRoutes);

// ===================================
// SERVER
// ===================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("Mini Digital Wallet Server");
    console.log("--------------------------------");
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("Member 2 Wallet Routes Connected!");
    console.log("--------------------------------");
});
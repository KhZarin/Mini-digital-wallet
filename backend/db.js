const Database = require("better-sqlite3");
const path = require("path");

// Database connection
const db = new Database(
    path.join(__dirname, "..", "wallet.db")
);

// Database settings
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create database tables
db.exec(`

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 0 CHECK (balance >= 0),
    pin_hash TEXT,
    pin_failed_attempts INTEGER NOT NULL DEFAULT 0,
    pin_blocked_until INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('ADD', 'SEND')),
    from_user INTEGER REFERENCES users(id),
    to_user INTEGER REFERENCES users(id),
    amount REAL NOT NULL,
    fee REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    note TEXT
);

CREATE INDEX IF NOT EXISTS idx_tx_from
ON transactions(from_user, created_at);

CREATE INDEX IF NOT EXISTS idx_tx_to
ON transactions(to_user, created_at);

CREATE TABLE IF NOT EXISTS money_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_user INTEGER NOT NULL REFERENCES users(id),
    to_user INTEGER NOT NULL REFERENCES users(id),
    amount REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

`);

console.log("Database connected successfully!");

module.exports = db;
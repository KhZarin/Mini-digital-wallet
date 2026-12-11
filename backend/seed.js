const bcrypt = require("bcryptjs");
const db = require("./db");

// Clear existing sample data
db.exec(`
    DELETE FROM money_requests;
    DELETE FROM transactions;
    DELETE FROM users;
`);

db.exec(`
    DELETE FROM sqlite_sequence
    WHERE name IN ('users', 'transactions', 'money_requests');
`);

// Password hashing
const hash = (password) => bcrypt.hashSync(password, 10);

// Insert users
const insertUser = db.prepare(`
    INSERT INTO users
    (name, email, password_hash, balance, pin_hash)
    VALUES (?, ?, ?, ?, ?)
`);

// Sample users
insertUser.run(
    "Rahim",
    "rahim@example.com",
    hash("password123"),
    5000,
    hash("1234")
);

insertUser.run(
    "Karim",
    "karim@example.com",
    hash("password123"),
    3000,
    hash("1234")
);

insertUser.run(
    "Salma",
    "salma@example.com",
    hash("password123"),
    1000,
    hash("1234")
);

// Insert initial transactions
const insertTx = db.prepare(`
    INSERT INTO transactions
    (type, from_user, to_user, amount, fee, note)
    VALUES (?, ?, ?, ?, ?, ?)
`);

insertTx.run("ADD", null, 1, 5000, 0, "Initial top-up");
insertTx.run("ADD", null, 2, 3000, 0, "Initial top-up");
insertTx.run("ADD", null, 3, 1000, 0, "Initial top-up");

// Sample money request
db.prepare(`
    INSERT INTO money_requests
    (from_user, to_user, amount)
    VALUES (?, ?, ?)
`).run(2, 1, 200);

console.log("Database seeded successfully!");
console.log("Users: Rahim, Karim, Salma");
console.log("Password: password123");
console.log("PIN: 1234");
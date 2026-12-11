const db = require("../db");

// =================================
// F3: ADD MONEY
// =================================

const addMoney = (req, res) => {

    const amount = Number(req.body.amount);

    // Amount validation
    if (
        !Number.isFinite(amount) ||
        Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-8
    ) {
        return res.status(400).json({
            success: false,
            message: "Amount must have maximum 2 decimal places"
        });
    }

    if (amount < 10 || amount > 10000) {
        return res.status(400).json({
            success: false,
            message: "Amount must be between 10 and 10,000 BDT"
        });
    }

    try {

        const result = db.transaction(() => {

            const userId = req.user.id;

            // Check today's total added money
            const daily = db.prepare(`
                SELECT COALESCE(SUM(amount), 0) AS total
                FROM transactions
                WHERE type = 'ADD'
                AND to_user = ?
                AND date(created_at) = date('now')
            `).get(userId);

            if (
                Math.round((daily.total + amount) * 100) / 100 > 20000
            ) {
                const error = new Error(
                    "Daily add money limit is 20,000 BDT"
                );
                error.status = 400;
                throw error;
            }

            // Update wallet balance
            db.prepare(`
                UPDATE users
                SET balance = balance + ?
                WHERE id = ?
            `).run(amount, userId);

            // Create transaction record
            const transaction = db.prepare(`
                INSERT INTO transactions
                (type, from_user, to_user, amount, fee, note)
                VALUES ('ADD', NULL, ?, ?, 0, ?)
            `).run(userId, amount, "Money Added");

            // Get updated balance
            const updatedUser = db.prepare(`
                SELECT balance FROM users WHERE id = ?
            `).get(userId);

            return {
                transactionId: transaction.lastInsertRowid,
                amount,
                balance: updatedUser.balance
            };

        })();

        res.status(201).json({
            success: true,
            message: "Money added successfully",
            data: result
        });

    } catch (error) {

        console.error(error);

        res.status(error.status || 500).json({
            success: false,
            message: error.status
                ? error.message
                : "Failed to add money"
        });
    }
};


// =================================
// F4: STATEMENT AND FILTERS
// =================================

const getStatement = (req, res) => {

    try {

        const userId = req.user.id;

        const {
            type,
            fromDate,
            toDate
        } = req.query;

        const page = Number(req.query.page || 1);
        const limit = 10;

        if (!Number.isInteger(page) || page < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid page number"
            });
        }

        // Only user's own transactions
        let conditions = [
            `(
                (t.type = 'ADD' AND t.to_user = ?)
                OR
                (t.type = 'SEND' AND
                    (t.from_user = ? OR t.to_user = ?))
            )`
        ];

        let params = [userId, userId, userId];

        // Filter by transaction type
        if (type) {

            const selectedType = type.toLowerCase();

            if (selectedType === "added") {

                conditions.push(
                    "t.type = 'ADD' AND t.to_user = ?"
                );

                params.push(userId);

            } else if (selectedType === "sent") {

                conditions.push(
                    "t.type = 'SEND' AND t.from_user = ?"
                );

                params.push(userId);

            } else if (selectedType === "received") {

                conditions.push(
                    "t.type = 'SEND' AND t.to_user = ?"
                );

                params.push(userId);

            } else {

                return res.status(400).json({
                    success: false,
                    message: "Invalid transaction type"
                });
            }
        }

        // Validate date format
        const validDate = (value) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                return false;
            }

            const date = new Date(value + "T00:00:00Z");

            return !Number.isNaN(date.getTime()) &&
                date.toISOString().slice(0, 10) === value;
        };

        if (fromDate) {

            if (!validDate(fromDate)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid fromDate"
                });
            }

            conditions.push("date(t.created_at) >= date(?)");
            params.push(fromDate);
        }

        if (toDate) {

            if (!validDate(toDate)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid toDate"
                });
            }

            conditions.push("date(t.created_at) <= date(?)");
            params.push(toDate);
        }

        if (
            fromDate &&
            toDate &&
            fromDate > toDate
        ) {
            return res.status(400).json({
                success: false,
                message: "From date cannot be after to date"
            });
        }

        const whereClause = conditions.join(" AND ");

        // Total transaction count
        const count = db.prepare(`
            SELECT COUNT(*) AS total
            FROM transactions t
            WHERE ${whereClause}
        `).get(...params);

        // Get transactions - newest first
        const transactions = db.prepare(`
            SELECT
                t.id,
                t.type,
                t.from_user,
                t.to_user,
                t.amount,
                t.fee,
                t.note,
                t.created_at,
                sender.name AS from_name,
                receiver.name AS to_name

            FROM transactions t

            LEFT JOIN users sender
                ON sender.id = t.from_user

            LEFT JOIN users receiver
                ON receiver.id = t.to_user

            WHERE ${whereClause}

            ORDER BY t.created_at DESC, t.id DESC

            LIMIT ? OFFSET ?
        `).all(
            ...params,
            limit,
            (page - 1) * limit
        );

        // Display transaction type
        const formattedTransactions = transactions.map(tx => ({
            ...tx,

            displayType:
                tx.type === "ADD"
                    ? "Added"
                    : tx.from_user === userId
                        ? "Sent"
                        : "Received"
        }));

        res.json({
            success: true,

            data: formattedTransactions,

            pagination: {
                currentPage: page,
                perPage: limit,
                totalRecords: count.total,
                totalPages: Math.ceil(count.total / limit)
            }
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to load statement"
        });
    }
};


module.exports = {
    addMoney,
    getStatement
};
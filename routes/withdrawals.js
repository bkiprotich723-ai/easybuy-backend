const express = require("express");
const db = require("../db");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();


// =========================
// REQUEST WITHDRAWAL (SECURE)
// =========================
router.post("/request", verifyToken, (req, res) => {

    const user_id = req.user.id;
    const { amount } = req.body;

    if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
    }

    // Check available balance from seller earnings
    db.get(
        "SELECT SUM(amount) as balance FROM seller_earnings WHERE seller_id = ?",
        [user_id],
        (err, row) => {

            if (err) return res.status(500).json(err);

            const balance = row.balance || 0;

            if (amount > balance) {
                return res.status(400).json({
                    message: "Insufficient balance"
                });
            }

            // Create withdrawal request
            db.run(
                `INSERT INTO withdrawals (user_id, amount, status)
                 VALUES (?, ?, 'pending')`,
                [user_id, amount],
                function (err) {

                    if (err) return res.status(500).json(err);

                    res.json({
                        message: "Withdrawal request submitted",
                        withdrawal_id: this.lastID
                    });
                }
            );
        }
    );
});


// =========================
// GET MY WITHDRAWALS (SECURE)
// =========================
router.get("/my", verifyToken, (req, res) => {

    db.all(
        "SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC",
        [req.user.id],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// =========================
// ADMIN VIEW ALL WITHDRAWALS
// =========================
router.get("/admin", verifyToken, isAdmin, (req, res) => {

    db.all(
        "SELECT * FROM withdrawals ORDER BY created_at DESC",
        [],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// =========================
// ADMIN APPROVE WITHDRAWAL
// =========================
router.post("/admin/:id/approve", verifyToken, isAdmin, (req, res) => {

    const withdrawalId = req.params.id;

    db.get(
        "SELECT * FROM withdrawals WHERE id = ?",
        [withdrawalId],
        (err, withdrawal) => {

            if (err) return res.status(500).json(err);

            if (!withdrawal) {
                return res.status(404).json({ message: "Withdrawal not found" });
            }

            if (withdrawal.status === "approved") {
                return res.json({ message: "Already approved" });
            }

            // Mark as approved
            db.run(
                "UPDATE withdrawals SET status = 'approved' WHERE id = ?",
                [withdrawalId]
            );

            // Deduct from seller earnings (simple MVP approach)
            db.run(
                "INSERT INTO seller_earnings (seller_id, order_id, amount) VALUES (?, ?, ?)",
                [withdrawal.user_id, 0, -withdrawal.amount]
            );

            // Record transaction
            db.run(
                `INSERT INTO wallet_transactions (user_id, type, amount, description)
                 VALUES (?, ?, ?, ?)`,
                [
                    withdrawal.user_id,
                    "withdrawal",
                    -withdrawal.amount,
                    "Withdrawal approved"
                ]
            );

            res.json({
                message: "Withdrawal approved successfully"
            });
        }
    );
});

module.exports = router;s
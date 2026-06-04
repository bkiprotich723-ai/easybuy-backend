const express = require("express");
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// TOTAL USERS
router.get("/users", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.get(
        "SELECT COUNT(*) as total_users FROM users",
        [],
        (err, row) => {
            if (err) return res.status(500).json(err);
            res.json(row);
        }
    );
});

// TOTAL PRODUCTS
router.get("/products", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.get(
        "SELECT COUNT(*) as total_products FROM products",
        [],
        (err, row) => {
            if (err) return res.status(500).json(err);
            res.json(row);
        }
    );
});

// TOTAL ORDERS
router.get("/orders", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.get(
        "SELECT COUNT(*) as total_orders FROM orders",
        [],
        (err, row) => {
            if (err) return res.status(500).json(err);
            res.json(row);
        }
    );
});

// TOTAL COMMISSIONS
router.get("/commissions", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.get(
        "SELECT SUM(amount) as total_commissions FROM commissions",
        [],
        (err, row) => {
            if (err) return res.status(500).json(err);
            res.json(row);
        }
    );
});

// VIEW ALL WITHDRAWALS
router.get("/withdrawals", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.all(
        "SELECT * FROM withdrawals ORDER BY created_at DESC",
        [],
        (err, rows) => {
            if (err) return res.status(500).json(err);
            res.json(rows);
        }
    );
});

// APPROVE WITHDRAWAL
router.post(
    "/withdrawals/:id/approve",
    verifyToken,
    authorizeRoles("admin"),
    (req, res) => {

        const withdrawalId = req.params.id;

        db.get(
            "SELECT * FROM withdrawals WHERE id = ?",
            [withdrawalId],
            (err, withdrawal) => {

                if (err) return res.status(500).json(err);

                if (!withdrawal) {
                    return res.status(404).json({
                        message: "Withdrawal not found"
                    });
                }

                if (withdrawal.status === "approved") {
                    return res.json({
                        message: "Already approved"
                    });
                }

                db.get(
                    "SELECT * FROM wallets WHERE user_id = ?",
                    [withdrawal.user_id],
                    (err, wallet) => {

                        if (err) return res.status(500).json(err);

                        if (!wallet) {
                            return res.status(400).json({
                                message: "Wallet not found"
                            });
                        }

                        if (wallet.balance < withdrawal.amount) {
                            return res.status(400).json({
                                message: "Insufficient balance"
                            });
                        }

                        db.run(
                            "UPDATE wallets SET balance = balance - ? WHERE user_id = ?",
                            [withdrawal.amount, withdrawal.user_id]
                        );

                        db.run(
                            `INSERT INTO wallet_transactions
                            (user_id, type, amount, description)
                            VALUES (?, ?, ?, ?)`,
                            [
                                withdrawal.user_id,
                                "withdrawal",
                                -withdrawal.amount,
                                "Withdrawal approved"
                            ]
                        );

                        db.run(
                            "UPDATE withdrawals SET status = 'approved' WHERE id = ?",
                            [withdrawalId]
                        );

                        res.json({
                            message: "Withdrawal approved and processed safely"
                        });
                    }
                );
            }
        );
    }
);

module.exports = router;
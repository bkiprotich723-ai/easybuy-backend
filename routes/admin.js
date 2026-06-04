const express = require("express");
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * 📊 DASHBOARD STATS
 */
router.get("/stats", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const users = db.prepare("SELECT COUNT(*) as total FROM users").get();
        const products = db.prepare("SELECT COUNT(*) as total FROM products").get();
        const orders = db.prepare("SELECT COUNT(*) as total FROM orders").get();
        const revenue = db.prepare("SELECT SUM(amount) as total FROM orders").get();
        const commissions = db.prepare("SELECT SUM(amount) as total FROM wallet_transactions WHERE type = 'commission'").get();

        res.json({
            total_users: users.total,
            total_products: products.total,
            total_orders: orders.total,
            total_revenue: revenue.total || 0,
            total_commissions: commissions.total || 0
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 📦 ALL PRODUCTS (ADMIN VIEW)
 */
router.get("/products", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const products = db.prepare("SELECT * FROM products ORDER BY created_at DESC").all();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 👥 ALL USERS
 */
router.get("/users", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const users = db.prepare("SELECT id, name, email, role, created_at FROM users").all();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 💰 ALL ORDERS
 */
router.get("/orders", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const orders = db.prepare(`
            SELECT o.*, p.name as product_name
            FROM orders o
            JOIN products p ON o.product_id = p.id
            ORDER BY o.created_at DESC
        `).all();

        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * 💸 ALL WITHDRAWALS
 */
router.get("/withdrawals", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const withdrawals = db.prepare(`
            SELECT * FROM withdrawals
            ORDER BY created_at DESC
        `).all();

        res.json(withdrawals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * ✅ APPROVE WITHDRAWAL
 */
router.post("/withdrawals/:id/approve", verifyToken, authorizeRoles("admin"), (req, res) => {
    try {
        const id = req.params.id;

        const withdrawal = db.prepare(
            "SELECT * FROM withdrawals WHERE id = ?"
        ).get(id);

        if (!withdrawal) {
            return res.status(404).json({ message: "Withdrawal not found" });
        }

        if (withdrawal.status === "approved") {
            return res.json({ message: "Already approved" });
        }

        const wallet = db.prepare(
            "SELECT * FROM wallets WHERE user_id = ?"
        ).get(withdrawal.user_id);

        if (!wallet || wallet.balance < withdrawal.amount) {
            return res.status(400).json({ message: "Insufficient balance" });
        }

        // deduct wallet
        db.prepare(
            "UPDATE wallets SET balance = balance - ? WHERE user_id = ?"
        ).run(withdrawal.amount, withdrawal.user_id);

        // log transaction
        db.prepare(`
            INSERT INTO wallet_transactions (user_id, type, amount, description)
            VALUES (?, ?, ?, ?)
        `).run(
            withdrawal.user_id,
            "withdrawal",
            -withdrawal.amount,
            "Withdrawal approved"
        );

        // update withdrawal status
        db.prepare(
            "UPDATE withdrawals SET status = 'approved' WHERE id = ?"
        ).run(id);

        res.json({ message: "Withdrawal approved successfully" });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
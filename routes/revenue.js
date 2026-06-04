const express = require("express");
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * 📊 ADMIN REVENUE DASHBOARD SUMMARY
 */
router.get("/summary", verifyToken, authorizeRoles("admin"), (req, res) => {

    const queries = {
        totalUsers: "SELECT COUNT(*) as total FROM users",
        totalProducts: "SELECT COUNT(*) as total FROM products",
        totalOrders: "SELECT COUNT(*) as total FROM orders",
        totalRevenue: "SELECT SUM(amount) as total FROM orders",
        totalWithdrawals: "SELECT SUM(amount) as total FROM withdrawals WHERE status = 'approved'"
    };

    const results = {};

    db.get(queries.totalUsers, [], (err, users) => {
        if (err) return res.status(500).json(err);
        results.totalUsers = users.total;

        db.get(queries.totalProducts, [], (err, products) => {
            if (err) return res.status(500).json(err);
            results.totalProducts = products.total;

            db.get(queries.totalOrders, [], (err, orders) => {
                if (err) return res.status(500).json(err);
                results.totalOrders = orders.total;

                db.get(queries.totalRevenue, [], (err, revenue) => {
                    if (err) return res.status(500).json(err);
                    results.totalRevenue = revenue.total || 0;

                    db.get(queries.totalWithdrawals, [], (err, withdrawals) => {
                        if (err) return res.status(500).json(err);
                        results.totalWithdrawals = withdrawals.total || 0;

                        res.json(results);
                    });
                });
            });
        });
    });
});

/**
 * 📈 TOP SELLING PRODUCTS
 */
router.get("/top-products", verifyToken, authorizeRoles("admin"), (req, res) => {

    db.all(
        `SELECT p.name, SUM(se.amount) as total_earned
         FROM seller_earnings se
         JOIN products p ON se.order_id = p.id
         GROUP BY p.name
         ORDER BY total_earned DESC
         LIMIT 5`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});

/**
 * 💰 DAILY REVENUE (OPTIONAL ANALYTICS)
 */
router.get("/daily", verifyToken, authorizeRoles("admin"), (req, res) => {

    db.all(
        `SELECT DATE(created_at) as date, SUM(amount) as revenue
         FROM orders
         GROUP BY DATE(created_at)
         ORDER BY date DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});

module.exports = router;
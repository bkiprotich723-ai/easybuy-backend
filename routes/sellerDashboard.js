const express = require("express");
const db = require("../db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();


// 📊 TOTAL EARNINGS
router.get("/total-earnings", verifyToken, (req, res) => {

    db.get(
        "SELECT SUM(amount) as total FROM seller_earnings WHERE seller_id = ?",
        [req.user.id],
        (err, row) => {

            if (err) return res.status(500).json(err);

            res.json({
                total_earnings: row.total || 0
            });
        }
    );
});


// 📦 TOTAL ORDERS (SELLER PRODUCTS SOLD)
router.get("/total-sales", verifyToken, (req, res) => {

    db.get(
        `SELECT COUNT(*) as total_sales
         FROM seller_earnings
         WHERE seller_id = ?`,
        [req.user.id],
        (err, row) => {

            if (err) return res.status(500).json(err);

            res.json({
                total_sales: row.total_sales || 0
            });
        }
    );
});


// 🏆 TOP PRODUCTS
router.get("/top-products", verifyToken, (req, res) => {

    db.all(
        `SELECT p.name, SUM(se.amount) as total_earned
         FROM seller_earnings se
         JOIN products p ON se.order_id = p.id
         WHERE se.seller_id = ?
         GROUP BY p.name
         ORDER BY total_earned DESC
         LIMIT 5`,
        [req.user.id],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// 📜 RECENT EARNINGS
router.get("/recent", verifyToken, (req, res) => {

    db.all(
        `SELECT *
         FROM seller_earnings
         WHERE seller_id = ?
         ORDER BY created_at DESC
         LIMIT 10`,
        [req.user.id],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});

module.exports = router;
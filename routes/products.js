const express = require("express");
const db = require("../db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();



// CREATE PRODUCT (SELLER ONLY)

router.post("/add", verifyToken, (req, res) => {

    const seller_id = req.user.id;

    const { name, description, price, image } = req.body;

    // Validation
    if (!name || !price) {
        return res.status(400).json({
            message: "Name and price are required"
        });
    }

    if (isNaN(price) || price <= 0) {
        return res.status(400).json({
            message: "Price must be a valid number greater than 0"
        });
    }

    db.run(
        `INSERT INTO products (seller_id, name, description, price, image)
         VALUES (?, ?, ?, ?, ?)`,
        [seller_id, name, description, price, image],
        function (err) {

            if (err) return res.status(500).json(err);

            res.json({
                message: "Product added successfully",
                product_id: this.lastID
            });
        }
    );
});



// GET SELLER PRODUCTS

router.get("/my-products", verifyToken, (req, res) => {

    db.all(
        "SELECT * FROM products WHERE seller_id = ?",
        [req.user.id],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// TOP PRODUCTS (SELLER ANALYTICS)

router.get("/top-products", verifyToken, (req, res) => {

    db.all(
        `SELECT 
            p.id,
            p.name,
            SUM(se.amount) as total_earned
         FROM seller_earnings se
         JOIN orders o ON se.order_id = o.id
         JOIN products p ON o.product_id = p.id
         WHERE se.seller_id = ?
         GROUP BY p.id
         ORDER BY total_earned DESC
         LIMIT 5`,
        [req.user.id],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// GET ALL PRODUCTS (PUBLIC)

router.get("/", (req, res) => {

    db.all(
        "SELECT * FROM products",
        [],
        (err, rows) => {

            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});


// GET SINGLE PRODUCT (PUBLIC)

router.get("/:id", (req, res) => {

    db.get(
        "SELECT * FROM products WHERE id = ?",
        [req.params.id],
        (err, row) => {

            if (err) return res.status(500).json(err);

            if (!row) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            res.json(row);
        }
    );
});


module.exports = router;
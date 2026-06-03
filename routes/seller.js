const express = require("express");
const db = require("../db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

// VIEW MY EARNINGS
router.get("/earnings", verifyToken, (req, res) => {

    db.all(
        `SELECT *
         FROM seller_earnings
         WHERE seller_id = ?
         ORDER BY created_at DESC`,
        [req.user.id],
        (err, rows) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json(rows);
        }
    );
});

module.exports = router;
const express = require("express");
const db = require("../db");
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// CREATE WITHDRAWAL REQUEST (USER ONLY)
router.post("/request", verifyToken, (req, res) => {
    const user_id = req.user.id;
    const { amount } = req.body;

    db.run(
        "INSERT INTO withdrawals (user_id, amount, status) VALUES (?, ?, ?)",
        [user_id, amount, "pending"],
        function (err) {
            if (err) return res.status(500).json(err);

            res.json({
                message: "Withdrawal request submitted",
                withdrawal_id: this.lastID
            });
        }
    );
});

// VIEW USER WITHDRAWALS
router.get("/my", verifyToken, (req, res) => {
    db.all(
        "SELECT * FROM withdrawals WHERE user_id = ?",
        [req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});

// VIEW ALL WITHDRAWALS (ADMIN)
router.get("/", verifyToken, authorizeRoles("admin"), (req, res) => {
    db.all(
        "SELECT * FROM withdrawals ORDER BY created_at DESC",
        [],
        (err, rows) => {
            if (err) return res.status(500).json(err);

            res.json(rows);
        }
    );
});

module.exports = router;
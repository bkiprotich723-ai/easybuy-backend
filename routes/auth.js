const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { createUser, findUserByEmail } = require("../models/userModel");

const router = express.Router();

const SECRET = "easybuy_secret_key";

// REGISTER
router.post("/register", async (req, res) => {
    const { name, email, password, role, referral_code } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const newReferralCode = "REF" + Date.now();

        createUser(
            name,
            email,
            hashedPassword,
            role || "buyer",
            newReferralCode,
            referral_code || null,
            (err, userId) => {

                if (err) return res.status(500).json(err);

                // AUTO WALLET CREATION
                db.run(
                    "INSERT INTO wallets (user_id, balance) VALUES (?, ?)",
                    [userId, 0]
                );

                // HANDLE REFERRAL
                if (referral_code) {
                    db.get(
                        "SELECT id FROM users WHERE referral_code = ?",
                        [referral_code],
                        (err, row) => {
                            if (row) {
                                db.run(
                                    "INSERT INTO referrals (referrer_id, referred_user_id) VALUES (?, ?)",
                                    [row.id, userId]
                                );
                            }
                        }
                    );
                }

                res.json({
                    message: "User registered successfully",
                    userId,
                    referral_code: newReferralCode
                });
            }
        );

    } catch (err) {
        res.status(500).json(err);
    }
});


// LOGIN
router.post("/login", (req, res) => {
    const { email, password } = req.body;

    findUserByEmail(email, async (err, user) => {

        if (err || !user) {
            return res.status(400).json({ message: "User not found" });
        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(400).json({ message: "Invalid password" });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role },
            SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token,
            user
        });
    });
});

module.exports = router;
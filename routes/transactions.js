const express = require("express");
const db = require("../db");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/buy", verifyToken, (req, res) => {

    const buyer_id = req.user.id;
    const { product_id } = req.body;

    db.get(
        "SELECT * FROM products WHERE id = ?",
        [product_id],
        (err, product) => {

            if (err) return res.status(500).json(err);

            if (!product) {
                return res.status(404).json({ message: "Product not found" });
            }

            const amount = product.price;

            db.run(
                "INSERT INTO orders (buyer_id, product_id, amount) VALUES (?, ?, ?)",
                [buyer_id, product_id, amount],
                function (err) {

                    if (err) return res.status(500).json(err);

                    const orderId = this.lastID;

                    // SELLER EARNINGS
                    const sellerAmount = amount * 0.90;

                    db.run(
                        `INSERT INTO seller_earnings (seller_id, order_id, amount)
                         VALUES (?, ?, ?)`,
                        [product.seller_id, orderId, sellerAmount]
                    );

                    // REFERRAL LOGIC
                    db.get(
                        "SELECT referred_by FROM users WHERE id = ?",
                        [buyer_id],
                        (err, user) => {

                            if (err) return res.status(500).json(err);

                            if (!user || !user.referred_by) {
                                return res.json({
                                    message: "Purchase successful (no referral)",
                                    order_id: orderId,
                                    amount
                                });
                            }

                            db.get(
                                "SELECT id FROM users WHERE referral_code = ?",
                                [user.referred_by],
                                (err, referrer) => {

                                    if (err) return res.status(500).json(err);

                                    if (!referrer) {
                                        return res.json({
                                            message: "Purchase successful (invalid referrer)",
                                            order_id: orderId,
                                            amount
                                        });
                                    }

                                    const commission = amount * 0.10;

                                    db.get(
                                        "SELECT * FROM wallets WHERE user_id = ?",
                                        [referrer.id],
                                        (err, wallet) => {

                                            if (!wallet) {
                                                db.run(
                                                    "INSERT INTO wallets (user_id, balance) VALUES (?, ?)",
                                                    [referrer.id, commission]
                                                );
                                            } else {
                                                db.run(
                                                    "UPDATE wallets SET balance = balance + ? WHERE user_id = ?",
                                                    [commission, referrer.id]
                                                );
                                            }

                                            db.run(
                                                `INSERT INTO wallet_transactions (user_id, type, amount, description)
                                                 VALUES (?, ?, ?, ?)`,
                                                [
                                                    referrer.id,
                                                    "commission",
                                                    commission,
                                                    `Earned from order #${orderId}`
                                                ]
                                            );

                                            return res.json({
                                                message: "Purchase successful with commission",
                                                order_id: orderId,
                                                amount,
                                                commission
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});

module.exports = router;
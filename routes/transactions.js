const express = require("express");
const db = require("../db");

const router = express.Router();

/**
 * 🛒 BUY PRODUCT (CORE TRANSACTION FLOW)
 */
router.post("/buy", (req, res) => {
    const { product_id } = req.body;
    const buyer_id = req.user?.id; // (IMPORTANT: assume auth middleware used)

    try {
        // 1. Get product
        const product = db.prepare(
            "SELECT * FROM products WHERE id = ?"
        ).get(product_id);

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        const amount = product.price;

        // 2. Create order
        const order = db.prepare(`
            INSERT INTO orders (buyer_id, product_id, amount)
            VALUES (?, ?, ?)
        `).run(buyer_id, product_id, amount);

        const orderId = order.lastInsertRowid;

        // 3. Seller earnings (90%)
        const sellerAmount = amount * 0.90;

        db.prepare(`
            INSERT INTO seller_earnings (seller_id, order_id, amount)
            VALUES (?, ?, ?)
        `).run(product.seller_id, orderId, sellerAmount);

        // 4. Referral commission (10%)
        const buyer = db.prepare(
            "SELECT referred_by FROM users WHERE id = ?"
        ).get(buyer_id);

        if (buyer && buyer.referred_by) {

            const referrer = db.prepare(
                "SELECT id FROM users WHERE referral_code = ?"
            ).get(buyer.referred_by);

            if (referrer) {

                const commission = amount * 0.10;

                // ensure wallet exists
                let wallet = db.prepare(
                    "SELECT * FROM wallets WHERE user_id = ?"
                ).get(referrer.id);

                if (!wallet) {
                    db.prepare(
                        "INSERT INTO wallets (user_id, balance) VALUES (?, 0)"
                    ).run(referrer.id);

                    wallet = { balance: 0 };
                }

                // update wallet
                db.prepare(
                    "UPDATE wallets SET balance = balance + ? WHERE user_id = ?"
                ).run(commission, referrer.id);

                // transaction log
                db.prepare(`
                    INSERT INTO wallet_transactions (user_id, type, amount, description)
                    VALUES (?, ?, ?, ?)
                `).run(
                    referrer.id,
                    "commission",
                    commission,
                    `Earned from order #${orderId}`
                );
            }
        }

        // 5. RESPONSE
        res.json({
            message: "Purchase successful",
            order_id: orderId,
            amount
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
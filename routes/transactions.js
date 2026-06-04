const express = require("express");
const db = require("../db");

const router = express.Router();

// 🛒 BUY PRODUCT (CORE TRANSACTION FLOW)
router.post("/buy", async (req, res) => {
    const { product_id } = req.body;
    const buyer_id = req.user?.id;

    const client = await db.connect();
    try {
        await client.query("BEGIN");

        // 1. Get product
        const productResult = await client.query(
            "SELECT * FROM products WHERE id = $1",
            [product_id]
        );
        const product = productResult.rows[0];

        if (!product) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Product not found" });
        }

        const amount = product.price;

        // 2. Create order
        const orderResult = await client.query(
            "INSERT INTO orders (buyer_id, product_id, amount) VALUES ($1, $2, $3) RETURNING id",
            [buyer_id, product_id, amount]
        );
        const orderId = orderResult.rows[0].id;

        // 3. Seller earnings (90%) — record + credit wallet + log
        const sellerAmount = amount * 0.90;

        await client.query(
            "INSERT INTO seller_earnings (seller_id, order_id, amount) VALUES ($1, $2, $3)",
            [product.seller_id, orderId, sellerAmount]
        );

        await client.query(
            "UPDATE wallets SET balance = balance + $1 WHERE user_id = $2",
            [sellerAmount, product.seller_id]
        );

        await client.query(
            `INSERT INTO wallet_transactions (user_id, type, amount, description)
             VALUES ($1, 'sale', $2, $3)`,
            [product.seller_id, sellerAmount, `Sale from order #${orderId}`]
        );

        // 4. Referral commission (10%)
        const buyerResult = await client.query(
            "SELECT referred_by FROM users WHERE id = $1",
            [buyer_id]
        );
        const buyer = buyerResult.rows[0];

        if (buyer?.referred_by) {
            const referrerResult = await client.query(
                "SELECT id FROM users WHERE referral_code = $1",
                [buyer.referred_by]
            );
            const referrer = referrerResult.rows[0];

            if (referrer) {
                const commission = amount * 0.10;

                // Ensure wallet exists for referrer
                const walletResult = await client.query(
                    "SELECT id FROM wallets WHERE user_id = $1",
                    [referrer.id]
                );

                if (!walletResult.rows[0]) {
                    await client.query(
                        "INSERT INTO wallets (user_id, balance) VALUES ($1, 0)",
                        [referrer.id]
                    );
                }

                // Credit commission
                await client.query(
                    "UPDATE wallets SET balance = balance + $1 WHERE user_id = $2",
                    [commission, referrer.id]
                );

                // Log commission
                await client.query(
                    `INSERT INTO wallet_transactions (user_id, type, amount, description)
                     VALUES ($1, 'commission', $2, $3)`,
                    [referrer.id, commission, `Referral commission from order #${orderId}`]
                );
            }
        }

        await client.query("COMMIT");

        res.json({
            message: "Purchase successful",
            order_id: orderId,
            amount
        });

    } catch (err) {
        await client.query("ROLLBACK");
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

module.exports = router;

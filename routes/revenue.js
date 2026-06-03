const express = require("express");
const db = require("../db");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();


// 💰 TOTAL SALES (GMV)
router.get("/sales", verifyToken, isAdmin, (req, res) => {

    db.get(
        "SELECT SUM(amount) as total_sales FROM orders",
        [],
        (err, row) => {

            if (err) return res.status(500).json(err);

            res.json({
                total_sales: row.total_sales || 0
            });
        }
    );
});


// 💸 TOTAL SELLER PAYOUTS
router.get("/seller-payouts", verifyToken, isAdmin, (req, res) => {

    db.get(
        "SELECT SUM(amount) as total_payouts FROM seller_earnings",
        [],
        (err, row) => {

            if (err) return res.status(500).json(err);

            res.json({
                total_seller_payouts: row.total_payouts || 0
            });
        }
    );
});


// 💰 PLATFORM COMMISSIONS
router.get("/commissions", verifyToken, isAdmin, (req, res) => {

    db.get(
        "SELECT SUM(amount) as total_commissions FROM wallet_transactions WHERE type = 'commission'",
        [],
        (err, row) => {

            if (err) return res.status(500).json(err);

            res.json({
                total_commissions: row.total_commissions || 0
            });
        }
    );
});


// 📊 NET PROFIT
router.get("/profit", verifyToken, isAdmin, (req, res) => {

    db.get(
        "SELECT SUM(amount) as sales FROM orders",
        [],
        (err, salesRow) => {

            if (err) return res.status(500).json(err);

            db.get(
                "SELECT SUM(amount) as payouts FROM seller_earnings",
                [],
                (err, payoutRow) => {

                    if (err) return res.status(500).json(err);

                    db.get(
                        "SELECT SUM(amount) as commissions FROM wallet_transactions WHERE type = 'commission'",
                        [],
                        (err, commissionRow) => {

                            if (err) return res.status(500).json(err);

                            const sales = salesRow.sales || 0;
                            const payouts = payoutRow.payouts || 0;
                            const commissions = commissionRow.commissions || 0;

                            const profit = sales - payouts - commissions;

                            res.json({
                                total_sales: sales,
                                total_payouts: payouts,
                                total_commissions: commissions,
                                net_profit: profit
                            });
                        }
                    );
                }
            );
        }
    );
});

module.exports = router;
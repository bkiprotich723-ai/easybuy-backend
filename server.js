const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const transactionRoutes = require("./routes/transactions");
const productRoutes = require("./routes/products");
const adminRoutes = require("./routes/admin");
const withdrawalRoutes = require("./routes/withdrawals");
const sellerRoutes = require("./routes/seller");
const revenueRoutes = require("./routes/revenue");
const sellerDashboardRoutes = require("./routes/sellerDashboard");
const { verifyToken, authorizeRoles } = require("./middleware/authMiddleware");


const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/products", productRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/withdrawals", withdrawalRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/revenue", revenueRoutes);
app.use("/api/seller", sellerDashboardRoutes);
app.use("/api/transactions", verifyToken, transactionRoutes);
app.get("/", (req, res) => {
    res.send("Easy Buy Backend Running 🚀");
});
app.get("/", (req, res) => {
    res.send("EasyBuy API is running 🚀");
});    

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
const Database = require("better-sqlite3");
const path = require("path");

// Database file (stored in project root)
const db = new Database(path.join(__dirname, "easybuy.db"), {
    verbose: console.log
});

// Enable foreign keys (important for relational data)
db.exec("PRAGMA foreign_keys = ON");

// ==========================
// USERS TABLE
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'buyer',
    referral_code TEXT,
    referred_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ==========================
// PRODUCTS TABLE
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    name TEXT,
    description TEXT,
    price REAL,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ==========================
// ORDERS TABLE
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer_id INTEGER,
    product_id INTEGER,
    amount REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ==========================
// WALLETS TABLE
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS wallets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE,
    balance REAL DEFAULT 0
);
`);

// ==========================
// WALLET TRANSACTIONS
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT,
    amount REAL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ==========================
// WITHDRAWALS
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    amount REAL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ==========================
// SELLER EARNINGS
// ==========================
db.exec(`
CREATE TABLE IF NOT EXISTS seller_earnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    order_id INTEGER,
    amount REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

console.log("Database connected (better-sqlite3)");

module.exports = db;
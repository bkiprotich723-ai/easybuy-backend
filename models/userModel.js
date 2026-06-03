const db = require("../db");

// CREATE USER
const createUser = (name, email, password, role, referral_code, referred_by, callback) => {
    const sql = `
        INSERT INTO users (name, email, password, role, referral_code, referred_by)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(sql, [name, email, password, role, referral_code, referred_by], function (err) {
        callback(err, this?.lastID);
    });
};

// FIND USER
const findUserByEmail = (email, callback) => {
    db.get(`SELECT * FROM users WHERE email = ?`, [email], callback);
};

module.exports = {
    createUser,
    findUserByEmail
};
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const ADMIN_TOKEN_SECRET =
  process.env.ADMIN_TOKEN_SECRET || "change-this-admin-token-secret";

const safeCompare = (left, right) => {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

// Admin login endpoint
router.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  const validUsername = safeCompare(username || "", ADMIN_USERNAME);
  const validPassword = safeCompare(password || "", ADMIN_PASSWORD);

  if (!validUsername || !validPassword) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid admin credentials." });
  }

  const token = jwt.sign({ username, role: "admin" }, ADMIN_TOKEN_SECRET, {
    expiresIn: "30d",
  });
  return res.json({ success: true, token, message: "Admin login successful." });
});

module.exports = router;

const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const createAdminToken = (username) => {
  const ADMIN_TOKEN_SECRET =
    process.env.ADMIN_TOKEN_SECRET || "change-this-admin-token-secret";

  const payload = JSON.stringify({
    username,
    ts: Date.now(),
    nonce: crypto.randomBytes(8).toString("hex"),
  });

  const encodedPayload = Buffer.from(payload).toString("base64url");
  const signature = crypto
    .createHmac("sha256", ADMIN_TOKEN_SECRET)
    .update(encodedPayload)
    .digest("hex");

  return `${encodedPayload}.${signature}`;
};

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

  const token = createAdminToken(username);
  return res.json({ success: true, token, message: "Admin login successful." });
});

module.exports = router;

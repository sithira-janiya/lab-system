const jwt = require("jsonwebtoken");
const crypto = require("crypto");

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

const createHttpError = (status, message) => ({ status, message });

const loginAdmin = ({ username, password } = {}) => {
  const validUsername = safeCompare(username || "", ADMIN_USERNAME);
  const validPassword = safeCompare(password || "", ADMIN_PASSWORD);

  if (!validUsername || !validPassword) {
    throw createHttpError(401, "Invalid admin credentials.");
  }

  const token = jwt.sign(
    { username: String(username), role: "admin" },
    ADMIN_TOKEN_SECRET,
    { expiresIn: "30d" },
  );

  return token;
};

module.exports = { loginAdmin };

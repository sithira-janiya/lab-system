const jwt = require("jsonwebtoken");

const ADMIN_TOKEN_SECRET =
  process.env.ADMIN_TOKEN_SECRET || "change-this-admin-token-secret";

const verifyAdminToken = (token = "") => {
  try {
    const decoded = jwt.verify(token, ADMIN_TOKEN_SECRET);

    if (!decoded || decoded.role !== "admin") {
      return null;
    }

    return decoded;
  } catch (error) {
    return null;
  }
};

const adminAuthMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  const decoded = token ? verifyAdminToken(token) : null;

  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Invalid or missing admin token.",
    });
  }

  req.adminToken = token;
  req.admin = decoded;
  next();
};

module.exports = { adminAuthMiddleware, verifyAdminToken };

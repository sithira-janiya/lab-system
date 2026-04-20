const crypto = require("crypto");

const ADMIN_TOKEN_SECRET =
  process.env.ADMIN_TOKEN_SECRET || "change-this-admin-token-secret";

const verifyAdminToken = (token = "") => {
  try {
    const [encodedPayload, signature] = token.split(".");

    if (!encodedPayload || !signature) {
      return false;
    }

    const expected = crypto
      .createHmac("sha256", ADMIN_TOKEN_SECRET)
      .update(encodedPayload)
      .digest("hex");

    const signatureBuffer = Buffer.from(signature, "utf8");
    const expectedBuffer = Buffer.from(expected, "utf8");

    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return (
      crypto.timingSafeEqual(signatureBuffer, expectedBuffer) &&
      Boolean(encodedPayload)
    );
  } catch (error) {
    return false;
  }
};

const adminAuthMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!token || !verifyAdminToken(token)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Invalid or missing admin token.",
    });
  }

  req.adminToken = token;
  next();
};

module.exports = { adminAuthMiddleware, verifyAdminToken };

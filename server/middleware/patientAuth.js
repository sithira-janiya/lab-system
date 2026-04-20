const jwt = require("jsonwebtoken");

const PATIENT_TOKEN_SECRET =
  process.env.PATIENT_TOKEN_SECRET || "change-this-patient-token-secret";

const generatePatientToken = (patientId) => {
  return jwt.sign({ patientId }, PATIENT_TOKEN_SECRET, { expiresIn: "30d" });
};

const verifyPatientToken = (token = "") => {
  try {
    const decoded = jwt.verify(token, PATIENT_TOKEN_SECRET);
    return decoded.patientId;
  } catch (error) {
    return null;
  }
};

const patientAuthMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Missing patient token.",
    });
  }

  const patientId = verifyPatientToken(token);

  if (!patientId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Invalid or expired patient token.",
    });
  }

  req.patientId = patientId;
  req.patientToken = token;
  next();
};

module.exports = {
  patientAuthMiddleware,
  generatePatientToken,
  verifyPatientToken,
};

const express = require("express");
const router = express.Router();
const { patientAuthMiddleware } = require("../middleware/patientAuth");
const {
  handlePatientRegister,
  handlePatientLogin,
  handleGetPatientProfile,
  handleUpdatePatientProfile,
} = require("../controllers/patientController");

router.post("/register", handlePatientRegister);
router.post("/login", handlePatientLogin);
router.get("/profile", patientAuthMiddleware, handleGetPatientProfile);
router.put("/profile", patientAuthMiddleware, handleUpdatePatientProfile);

module.exports = router;

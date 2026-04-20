const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const Patient = require("../models/Patient");
const {
  generatePatientToken,
  patientAuthMiddleware,
} = require("../middleware/patientAuth");

const PHONE_REGEX = /^\+?\d{10,12}$/;

const isValidPhone = (value = "") =>
  PHONE_REGEX.test((value || "").replace(/[\s-]/g, ""));

// Patient registration
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validation
    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters.",
      });
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Valid email is required.",
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message:
          "Phone number must contain 10 to 12 digits (optional + prefix).",
      });
    }

    // Check if email already exists
    const existingPatient = await Patient.findOne({
      email: email.toLowerCase(),
    });
    if (existingPatient) {
      return res.status(400).json({
        success: false,
        message: "Email already registered.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create patient
    const patient = await Patient.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone.replace(/[\s-]/g, ""),
    });

    // Generate token
    const token = generatePatientToken(patient._id.toString());

    return res.status(201).json({
      success: true,
      token,
      patient: {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
      },
      message: "Registration successful.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email already registered.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to register patient.",
    });
  }
});

// Patient login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find patient
    const patient = await Patient.findOne({ email: email.toLowerCase() });
    if (!patient) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Compare password
    const isValidPassword = await bcrypt.compare(password, patient.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Generate token
    const token = generatePatientToken(patient._id.toString());

    return res.json({
      success: true,
      token,
      patient: {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
      },
      message: "Login successful.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to login.",
    });
  }
});

// Get patient profile (protected)
router.get("/profile", patientAuthMiddleware, async (req, res) => {
  try {
    const patient = await Patient.findById(req.patientId).select("-password");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found.",
      });
    }

    return res.json({
      success: true,
      patient,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile.",
    });
  }
});

// Update patient profile (protected)
router.put("/profile", patientAuthMiddleware, async (req, res) => {
  try {
    const { name, phone, dateOfBirth, address, medicalHistory } = req.body;

    const updateData = {};

    if (name !== undefined) {
      if (name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must contain at least 2 characters.",
        });
      }
      updateData.name = name.trim();
    }

    if (phone !== undefined) {
      if (!isValidPhone(phone)) {
        return res.status(400).json({
          success: false,
          message:
            "Phone number must contain 10 to 12 digits (optional + prefix).",
        });
      }
      updateData.phone = phone.replace(/[\s-]/g, "");
    }

    if (dateOfBirth !== undefined) {
      updateData.dateOfBirth = dateOfBirth;
    }

    if (address !== undefined) {
      updateData.address = String(address || "").trim();
    }

    if (medicalHistory !== undefined) {
      updateData.medicalHistory = String(medicalHistory || "").trim();
    }

    const patient = await Patient.findByIdAndUpdate(req.patientId, updateData, {
      new: true,
    }).select("-password");

    return res.json({
      success: true,
      patient,
      message: "Profile updated successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
});

module.exports = router;

const bcrypt = require("bcryptjs");
const Patient = require("../models/Patient");
const { generatePatientToken } = require("../middleware/patientAuth");

const PHONE_REGEX = /^\+?\d{10,12}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizePhone = (value = "") => String(value).replace(/[\s-]/g, "");

const isValidPhone = (value = "") => PHONE_REGEX.test(normalizePhone(value));

const createHttpError = (status, message) => ({ status, message });

const registerPatient = async ({ name, email, password, phone }) => {
  if (!name || String(name).trim().length < 2) {
    throw createHttpError(400, "Name must contain at least 2 characters.");
  }

  if (!email || !EMAIL_REGEX.test(String(email))) {
    throw createHttpError(400, "Valid email is required.");
  }

  if (!password || String(password).length < 6) {
    throw createHttpError(400, "Password must be at least 6 characters.");
  }

  if (!isValidPhone(phone)) {
    throw createHttpError(
      400,
      "Phone number must contain 10 to 12 digits (optional + prefix).",
    );
  }

  const normalizedEmail = String(email).toLowerCase();
  const existingPatient = await Patient.findOne({ email: normalizedEmail });
  if (existingPatient) {
    throw createHttpError(400, "Email already registered.");
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const patient = await Patient.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: hashedPassword,
    phone: normalizePhone(phone),
  });

  return {
    token: generatePatientToken(patient._id.toString()),
    patient: {
      id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
    },
  };
};

const loginPatient = async ({ email, password }) => {
  if (!email || !password) {
    throw createHttpError(400, "Email and password are required.");
  }

  const patient = await Patient.findOne({ email: String(email).toLowerCase() });
  if (!patient) {
    throw createHttpError(401, "Invalid email or password.");
  }

  const isValidPassword = await bcrypt.compare(password, patient.password);
  if (!isValidPassword) {
    throw createHttpError(401, "Invalid email or password.");
  }

  return {
    token: generatePatientToken(patient._id.toString()),
    patient: {
      id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
    },
  };
};

const getPatientProfile = async (patientId) => {
  const patient = await Patient.findById(patientId).select("-password");
  if (!patient) {
    throw createHttpError(404, "Patient not found.");
  }
  return patient;
};

const updatePatientProfile = async (patientId, payload = {}) => {
  const { name, phone, dateOfBirth, address, medicalHistory } = payload;
  const updateData = {};

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw createHttpError(400, "Name must contain at least 2 characters.");
    }
    updateData.name = String(name).trim();
  }

  if (phone !== undefined) {
    if (!isValidPhone(phone)) {
      throw createHttpError(
        400,
        "Phone number must contain 10 to 12 digits (optional + prefix).",
      );
    }
    updateData.phone = normalizePhone(phone);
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

  const patient = await Patient.findByIdAndUpdate(patientId, updateData, {
    new: true,
  }).select("-password");

  return patient;
};

module.exports = {
  registerPatient,
  loginPatient,
  getPatientProfile,
  updatePatientProfile,
};

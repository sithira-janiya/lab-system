const {
  registerPatient,
  loginPatient,
  getPatientProfile,
  updatePatientProfile,
} = require("../services/patientService");

const getHttpError = (error) => ({
  status: error?.status || 500,
  message: error?.message || "Internal server error.",
});

const handlePatientRegister = async (req, res) => {
  try {
    const result = await registerPatient(req.body || {});
    return res.status(201).json({
      success: true,
      token: result.token,
      patient: result.patient,
      message: "Registration successful.",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email already registered.",
      });
    }

    const httpError = getHttpError(error);
    return res
      .status(httpError.status)
      .json({ success: false, message: httpError.message });
  }
};

const handlePatientLogin = async (req, res) => {
  try {
    const result = await loginPatient(req.body || {});
    return res.json({
      success: true,
      token: result.token,
      patient: result.patient,
      message: "Login successful.",
    });
  } catch (error) {
    const httpError = getHttpError(error);
    return res
      .status(httpError.status)
      .json({ success: false, message: httpError.message });
  }
};

const handleGetPatientProfile = async (req, res) => {
  try {
    const patient = await getPatientProfile(req.patientId);
    return res.json({ success: true, patient });
  } catch (error) {
    const httpError = getHttpError(error);
    return res
      .status(httpError.status)
      .json({ success: false, message: httpError.message });
  }
};

const handleUpdatePatientProfile = async (req, res) => {
  try {
    const patient = await updatePatientProfile(req.patientId, req.body || {});
    return res.json({
      success: true,
      patient,
      message: "Profile updated successfully.",
    });
  } catch (error) {
    const httpError = getHttpError(error);
    return res
      .status(httpError.status)
      .json({ success: false, message: httpError.message });
  }
};

module.exports = {
  handlePatientRegister,
  handlePatientLogin,
  handleGetPatientProfile,
  handleUpdatePatientProfile,
};

const { loginAdmin } = require("../services/adminService");

const handleAdminLogin = (req, res) => {
  try {
    const token = loginAdmin(req.body || {});
    return res.json({
      success: true,
      token,
      message: "Admin login successful.",
    });
  } catch (error) {
    return res.status(error?.status || 500).json({
      success: false,
      message: error?.message || "Failed to login.",
    });
  }
};

module.exports = { handleAdminLogin };

const express = require("express");
const router = express.Router();
const { handleAdminLogin } = require("../controllers/adminController");

router.post("/login", handleAdminLogin);

module.exports = router;

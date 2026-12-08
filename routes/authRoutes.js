const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/authController");
const requireAdmin = require("../middleware/requireAdmin");

router.get("/signup",  ctrl.signupForm);
router.post("/signup", ctrl.signup);
router.get("/login",   ctrl.loginForm);
router.post("/login",  ctrl.login);
router.get("/logout",  ctrl.logout);

// Admin users list
router.get("/admin/users", requireAdmin, ctrl.adminUsers);

module.exports = router;

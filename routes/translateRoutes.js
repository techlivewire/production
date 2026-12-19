const express = require("express");
const router = express.Router();
const requireTenant = require("../middleware/requireTenant");
const requireAdmin = require("../middleware/requireAdmin");
const translateController = require("../controllers/translateController");

router.post("/admin/translate", requireTenant, requireAdmin, translateController.translateHandler);

module.exports = router;

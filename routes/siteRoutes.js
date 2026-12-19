const express = require("express");
const router = express.Router();

const requireTenant = require("../middleware/requireTenant");
const gurukulController = require("../controllers/gurukulController");
const siteController = require("../controllers/siteController");

// Main landing page (/) now renders the Arya Gurukul Tihar Gram landing page
router.get("/", requireTenant, gurukulController.getLandingPage);

// Previous main landing page now lives at /elibrary
router.get("/elibrary", requireTenant, siteController.getHome);

module.exports = router;

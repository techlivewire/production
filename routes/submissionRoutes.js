const express = require("express");
const router = express.Router();
const submissions = require("../controllers/submissionController");
const requireTenant = require("../middleware/requireTenant");

router.post("/submitForm", requireTenant, submissions.submitContact);
router.post("/newsletter/subscribe", requireTenant, submissions.subscribeNewsletter);

module.exports = router;

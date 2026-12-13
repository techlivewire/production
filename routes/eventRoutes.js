const express = require("express");
const router = express.Router();

const requireTenant = require("../middleware/requireTenant");
const requireAdmin = require("../middleware/requireAdmin");
const eventController = require("../controllers/eventController");

router.get("/editEvent/:id", requireTenant, requireAdmin, eventController.getEditEvent);
router.post("/addEvent", requireTenant, requireAdmin, eventController.postAddEvent);
router.post("/updateEvent/:id", requireTenant, requireAdmin, eventController.postUpdateEvent);
router.post("/deleteEvent/:id", requireTenant, requireAdmin, eventController.postDeleteEvent);

module.exports = router;

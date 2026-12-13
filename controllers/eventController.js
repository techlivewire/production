const mongoose = require("mongoose");
const eventService = require("../services/eventService");

// GET /editEvent/:id
async function getEditEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid event ID");
    }
    const event = await eventService.getEventForEdit(req.tenantId, req.params.id);
    if (!event) return res.status(404).send("Event not found");
    res.render("edit", { event });
  } catch (err) {
    next(err);
  }
}

// POST /addEvent
async function postAddEvent(req, res, next) {
  try {
    await eventService.addEvent(req.tenantId, req.body);
    res.redirect("/admin");
  } catch (err) {
    if (err.status === 400) return res.status(400).send(err.message);
    next(err);
  }
}

// POST /updateEvent/:id
async function postUpdateEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid event ID");
    }
    await eventService.updateEvent(req.tenantId, req.params.id, req.body);
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
}

// POST /deleteEvent/:id
async function postDeleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid event ID");
    }
    await eventService.deleteEvent(req.tenantId, req.params.id);
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEditEvent,
  postAddEvent,
  postUpdateEvent,
  postDeleteEvent,
};

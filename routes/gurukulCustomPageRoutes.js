const express = require("express");
const upload = require("../config/multer");
const requireTenant = require("../middleware/requireTenant");
const requireAdmin = require("../middleware/requireAdmin");
const ctrl = require("../controllers/gurukulCustomPageController");

const customPageUploads = upload.fields([
  { name: "logoImageFile", maxCount: 1 },
  { name: "faviconFile", maxCount: 1 },
  { name: "ogImageFile", maxCount: 1 },
  { name: "heroImageFile", maxCount: 1 },
  { name: "parichayImageFile", maxCount: 1 },
  { name: "objectivesImageFile", maxCount: 1 },
  { name: "donateQrFile", maxCount: 1 },
  { name: "contactBannerFile", maxCount: 1 },
  { name: "impactBgImageFile", maxCount: 1 },
  { name: "showcaseImageFile1", maxCount: 1 },
  { name: "showcaseImageFile2", maxCount: 1 },
  { name: "showcaseImageFile3", maxCount: 1 },
]);

// Admin routes for managing replicated Gurukul pages
const adminRouter = express.Router();
adminRouter.get("/admin/gurukul/pages", requireTenant, requireAdmin, ctrl.adminList);
adminRouter.get("/admin/gurukul/pages/new", requireTenant, requireAdmin, ctrl.adminNew);
adminRouter.post("/admin/gurukul/pages", requireTenant, requireAdmin, customPageUploads, ctrl.adminSave);
adminRouter.get("/admin/gurukul/pages/:id/edit", requireTenant, requireAdmin, ctrl.adminEdit);
adminRouter.post("/admin/gurukul/pages/:id", requireTenant, requireAdmin, customPageUploads, ctrl.adminSave);
adminRouter.post("/admin/gurukul/pages/:id/duplicate", requireTenant, requireAdmin, ctrl.adminDuplicate);
adminRouter.post("/admin/gurukul/pages/:id/delete", requireTenant, requireAdmin, ctrl.adminDelete);

// Public custom-slug route (mounted LAST in server.js so /elibrary and all core routes take priority)
const publicRouter = express.Router();
publicRouter.get("/:slug", ctrl.publicBySlug);

module.exports = { adminRouter, publicRouter };

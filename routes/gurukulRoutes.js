const express = require("express");
const router = express.Router();
const upload = require("../config/multer");
const requireTenant = require("../middleware/requireTenant");
const requireAdmin = require("../middleware/requireAdmin");
const gurukulController = require("../controllers/gurukulController");

const gurukulUploads = upload.fields([
  { name: "logoImageFile", maxCount: 1 },
  { name: "faviconFile", maxCount: 1 },
  { name: "ogImageFile", maxCount: 1 },
  { name: "heroImageFile", maxCount: 1 },
  { name: "parichayImageFile", maxCount: 1 },
  { name: "objectivesImageFile", maxCount: 1 },
  { name: "donateQrFile", maxCount: 1 },
  { name: "contactBannerFile", maxCount: 1 },
]);

router.get("/admin/gurukul", requireTenant, requireAdmin, gurukulController.adminEditor);
router.post("/admin/gurukul", requireTenant, requireAdmin, gurukulUploads, gurukulController.adminSave);
router.post("/admin/gurukul/upload", requireTenant, requireAdmin, upload.single("image"), gurukulController.adminUploadImage);

module.exports = router;

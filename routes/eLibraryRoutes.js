const express = require('express');
const router = express.Router();
const upload = require('../config/multer');
const ctrl = require('../controllers/eLibraryController');
const pageCtrl = require('../controllers/eLibraryPageController');
const requireAdmin = require('../middleware/requireAdmin');
const requireTenant = require('../middleware/requireTenant');

const { eLibraryUpload, importUpload } = upload;

// Public catalogue, custom eLibrary pages, and item routes. Keep explicit paths before :id.
// Note: GET /elibrary is mounted in routes/siteRoutes.js (renders the moved SBU main landing page).
router.get('/elibrary/home', requireTenant, pageCtrl.publicHome);
router.get('/elibrary/search', ctrl.searchPage);
router.get('/elibrary/page/:slug', requireTenant, pageCtrl.publicBySlug);
router.get('/elibrary/:id/file', ctrl.serveFile);
router.get('/elibrary/:id/download', ctrl.downloadItem);
router.get('/elibrary/:id', ctrl.viewItem);

// Reusable landing-page administration.
router.get('/admin/elibrary/pages', requireTenant, requireAdmin, pageCtrl.adminList);
router.get('/admin/elibrary/pages/new', requireTenant, requireAdmin, pageCtrl.adminNew);
router.get('/admin/elibrary/pages/:id/edit', requireTenant, requireAdmin, pageCtrl.adminEdit);
router.post('/admin/elibrary/pages', requireTenant, requireAdmin, pageCtrl.adminSave);
router.post('/admin/elibrary/pages/:id', requireTenant, requireAdmin, pageCtrl.adminSave);
router.post('/admin/elibrary/pages/:id/duplicate', requireTenant, requireAdmin, pageCtrl.adminDuplicate);
router.post('/admin/elibrary/pages/:id/delete', requireTenant, requireAdmin, pageCtrl.adminDelete);

// Catalogue administration.
router.get('/admin/elibrary', requireAdmin, ctrl.adminList);
router.get('/admin/elibrary/import', requireAdmin, ctrl.adminImportForm);
router.get('/admin/elibrary/api/all', requireAdmin, ctrl.adminGetAll);
router.post('/admin/elibrary/mass-delete', requireAdmin, express.json(), ctrl.adminMassDelete);
router.post('/admin/elibrary/import', requireAdmin, importUpload.fields([
  { name: 'excel', maxCount: 1 },
  { name: 'zip', maxCount: 1 }
]), ctrl.adminImport);
router.get('/admin/elibrary/add', requireAdmin, ctrl.adminAddForm);
router.post('/admin/elibrary/add', requireAdmin, eLibraryUpload.single('file'), ctrl.adminAdd);
router.get('/admin/elibrary/edit/:id', requireAdmin, ctrl.adminEditForm);
router.post('/admin/elibrary/edit/:id', requireAdmin, eLibraryUpload.single('file'), ctrl.adminEdit);
router.post('/admin/elibrary/delete/:id', requireAdmin, ctrl.adminDelete);

module.exports = router;

const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const PUBLIC_UPLOAD_DIR = path.join(__dirname, "../public/uploads");
const PRIVATE_ELIBRARY_DIR = path.join(__dirname, "../storage/elibrary");
const TEMP_UPLOAD_DIR = path.join(__dirname, "../temp");

[PUBLIC_UPLOAD_DIR, PRIVATE_ELIBRARY_DIR, TEMP_UPLOAD_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico"]);
const IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

const DOC_EXTS = new Set([".pdf", ".epub", ".doc", ".docx"]);
const DOC_MIMES = new Set([
  "application/pdf",
  "application/epub+zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);

const IMPORT_EXTS = new Set([".xlsx", ".xls", ".zip"]);

function uniqueFilename(originalname) {
  const ext = path.extname(originalname || "").toLowerCase();
  const suffix = crypto.randomBytes(6).toString("hex");
  return `${Date.now()}-${suffix}${ext}`;
}

// Default upload middleware for public CMS images (logo, favicon, hero, colCard, about)
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PUBLIC_UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, uniqueFilename(file.originalname)),
});

const upload = multer({
  storage: imageStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!IMAGE_EXTS.has(ext) || !IMAGE_MIMES.has((file.mimetype || "").toLowerCase())) {
      const err = new Error("Only JPEG, PNG, WebP, GIF, and ICO images are allowed.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

// Private storage for eLibrary documents (outside public/ so restricted/non-downloadable files cannot be bypassed)
const eLibraryStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PRIVATE_ELIBRARY_DIR),
  filename: (req, file, cb) => cb(null, uniqueFilename(file.originalname)),
});

const eLibraryUpload = multer({
  storage: eLibraryStorage,
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!DOC_EXTS.has(ext) || !DOC_MIMES.has((file.mimetype || "").toLowerCase())) {
      const err = new Error("Only PDF, EPUB, DOC, and DOCX files are allowed.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

// Temp storage for bulk Excel + ZIP imports
const importUpload = multer({
  dest: TEMP_UPLOAD_DIR,
  limits: { fileSize: 100 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!IMPORT_EXTS.has(ext)) {
      const err = new Error("Only .xlsx, .xls, and .zip files are allowed for bulk import.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

upload.eLibraryUpload = eLibraryUpload;
upload.importUpload = importUpload;
upload.PUBLIC_UPLOAD_DIR = PUBLIC_UPLOAD_DIR;
upload.PRIVATE_ELIBRARY_DIR = PRIVATE_ELIBRARY_DIR;
upload.DOC_EXTS = DOC_EXTS;

module.exports = upload;
const mongoose = require("mongoose");
const ELibraryItem = require("../models/eLibraryModel");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const XLSX = require("xlsx");
const AdmZip = require("adm-zip");
const {
  PUBLIC_UPLOAD_DIR,
  PRIVATE_ELIBRARY_DIR,
  DOC_EXTS,
} = require("../config/multer");

const ITEMS_PER_PAGE = 12;
const ADMIN_PER_PAGE = 15;
const MAX_ZIP_ENTRIES = 500;
const MAX_ZIP_UNCOMPRESSED_BYTES = 500 * 1024 * 1024; // 500 MB

const MIME_BY_EXT = {
  ".pdf": "application/pdf",
  ".epub": "application/epub+zip",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// ─── Safe helpers ─────────────────────────────────────────────────────────────

function str(val, maxLen = 500) {
  if (typeof val === "number" || typeof val === "boolean") {
    return String(val).trim().slice(0, maxLen);
  }
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function regexFilter(val, maxLen = 120) {
  const cleaned = str(val, maxLen);
  if (!cleaned) return null;
  return { $regex: escapeRegex(cleaned), $options: "i" };
}

function bool(val) {
  const s = str(val, 20).toUpperCase();
  return s === "TRUE" || s === "YES" || s === "1" || s === "ON";
}

function toArray(val) {
  const s = str(val, 1000);
  if (!s) return [];
  return s.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 50);
}

function matchEnum(val, allowed) {
  const s = str(val, 100);
  if (!s) return "";
  const found = allowed.find((a) => a.toLowerCase() === s.toLowerCase());
  return found || "";
}

function safeDownloadFilename(filePath) {
  const base = path.basename(filePath).replace(/["\r\n\\]/g, "_");
  return base || "document.pdf";
}

/**
 * Strictly resolves a stored fileUrl to an absolute path inside either:
 * - PRIVATE_ELIBRARY_DIR (for "private:<filename>")
 * - PUBLIC_UPLOAD_DIR    (for legacy "/uploads/<filename>")
 * Returns null for any path traversal attempt or unrecognized prefix.
 */
function resolveLibraryFilePath(fileUrl) {
  if (typeof fileUrl !== "string" || !fileUrl.trim()) return null;
  const trimmed = fileUrl.trim();

  let baseDir;
  let relName;
  if (trimmed.startsWith("private:")) {
    baseDir = path.resolve(PRIVATE_ELIBRARY_DIR);
    relName = trimmed.slice("private:".length);
  } else if (trimmed.startsWith("/uploads/")) {
    baseDir = path.resolve(PUBLIC_UPLOAD_DIR);
    relName = trimmed.slice("/uploads/".length);
  } else {
    return null;
  }

  // Must be a single flat filename without directory separators
  if (!relName || relName.includes("/") || relName.includes("\\") || relName.includes("..")) {
    return null;
  }

  const resolved = path.resolve(baseDir, relName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

// ─── Query builder ────────────────────────────────────────────────────────────

function buildQuery(q = {}) {
  const filter = {};
  const libType = matchEnum(q.libraryType, ["spiritual", "basic"]);
  if (libType) filter.libraryType = libType;

  const titleRe = regexFilter(q.title);
  if (titleRe) filter.title = titleRe;

  const authorRe = regexFilter(q.author);
  if (authorRe) filter.author = authorRe;

  const language = str(q.language, 80);
  if (language) filter.language = language;

  const fileFormat = matchEnum(q.fileFormat, ["PDF", "EPUB", "DOC"]);
  if (fileFormat) filter.fileFormat = fileFormat;

  const availability = matchEnum(q.availability, ["full", "preview", "restricted"]);
  if (availability) filter.availability = availability;

  const readingLevel = matchEnum(q.readingLevel, ["beginner", "intermediate", "advanced"]);
  if (readingLevel) filter.readingLevel = readingLevel;

  if (q.isFeatured) filter.isFeatured = true;
  if (q.isDownloadable) filter.isDownloadable = true;

  if (q.tags) {
    const tagList = toArray(q.tags);
    if (tagList.length) filter.tags = { $in: tagList };
  }

  const categoryRe = regexFilter(q.category);
  if (categoryRe) filter["basic.category"] = categoryRe;

  const docType = matchEnum(q.documentType, ["book", "journal", "thesis", "report", "article"]);
  if (docType) filter["basic.documentType"] = docType;

  const publisherRe = regexFilter(q.publisher);
  if (publisherRe) filter["basic.publisher"] = publisherRe;

  const institutionRe = regexFilter(q.institution);
  if (institutionRe) filter["basic.institution"] = institutionRe;

  if (q.isPeerReviewed) filter["basic.isPeerReviewed"] = true;

  const courseRe = regexFilter(q.course);
  if (courseRe) filter["basic.course"] = courseRe;

  if (q.keywords) {
    const kList = toArray(q.keywords);
    if (kList.length) filter["basic.keywords"] = { $in: kList };
  }

  const scriptureRe = regexFilter(q.scriptureName);
  if (scriptureRe) filter["spiritual.scriptureName"] = scriptureRe;

  const sectionRe = regexFilter(q.section);
  if (sectionRe) filter["spiritual.section"] = sectionRe;

  const shlokaRe = regexFilter(q.shloka);
  if (shlokaRe) filter["spiritual.shloka"] = shlokaRe;

  const darshana = matchEnum(q.darshana, ["Vedanta", "Samkhya", "Yoga", "Nyaya", "Vaisheshika", "Mimamsa"]);
  if (darshana) filter["spiritual.darshana"] = darshana;

  const sampradaya = matchEnum(q.sampradaya, ["Vaishnav", "Shaiva", "Shakta", "Smarta"]);
  if (sampradaya) filter["spiritual.sampradaya"] = sampradaya;

  const commentaryRe = regexFilter(q.commentaryBy);
  if (commentaryRe) filter["spiritual.commentaryBy"] = commentaryRe;

  const practiceType = matchEnum(q.practiceType, ["Meditation", "Yoga", "Bhakti", "Karma", "Mantra", "Ritual"]);
  if (practiceType) filter["spiritual.practiceType"] = practiceType;

  const deityRe = regexFilter(q.deity);
  if (deityRe) filter["spiritual.deity"] = deityRe;

  const concept = matchEnum(q.spiritualConcept, ["Dharma", "Karma", "Moksha", "Atman", "Brahman", "Maya"]);
  if (concept) filter["spiritual.spiritualConcept"] = concept;

  const yuga = matchEnum(q.yuga, ["Satya", "Treta", "Dvapara", "Kali"]);
  if (yuga) filter["spiritual.yuga"] = yuga;

  const period = matchEnum(q.historicalPeriod, ["Vedic", "Epic", "Puranic", "Medieval", "Modern"]);
  if (period) filter["spiritual.historicalPeriod"] = period;

  const audience = matchEnum(q.audience, ["Beginner/Seeker", "Practitioner", "Advanced", "Children/Youth", "Scholars"]);
  if (audience) filter["spiritual.audience"] = audience;

  const lifestyle = matchEnum(q.lifestyle, ["Ayurveda", "Dinacharya", "Ethics"]);
  if (lifestyle) filter["spiritual.lifestyle"] = lifestyle;

  const translationType = matchEnum(q.translationType, ["Original Sanskrit", "Translation", "Commentary", "Simplified", "Scholarly"]);
  if (translationType) filter["spiritual.translationType"] = translationType;

  return filter;
}

function buildSort(sort) {
  switch (str(sort, 40)) {
    case "mostViewed":     return { views: -1 };
    case "mostDownloaded": return { downloads: -1 };
    case "oldest":         return { createdAt: 1 };
    case "az":             return { title: 1 };
    case "featured":       return { isFeatured: -1, createdAt: -1 };
    default:               return { createdAt: -1 };
  }
}

// ─── Import helpers ───────────────────────────────────────────────────────────

function parseRow(row, extractedFiles) {
  const type = matchEnum(str(row.libraryType), ["spiritual", "basic"]);
  if (!str(row.title)) return { doc: null, reason: "Missing title" };
  if (!type) return { doc: null, reason: "libraryType must be 'spiritual' or 'basic'" };

  let fileUrl = "";
  let fileWarning = null;
  const fileName = str(row.fileName);
  if (fileName) {
    const storedName = extractedFiles[fileName.toLowerCase()];
    if (storedName) {
      fileUrl = "private:" + storedName;
    } else {
      fileWarning = `fileName "${fileName}" not found in ZIP (or unsupported format)`;
    }
  }

  const parsedYear = row.publicationYear ? parseInt(row.publicationYear, 10) : NaN;
  const doc = {
    libraryType:     type,
    title:           str(row.title, 300),
    author:          str(row.author, 200),
    description:     str(row.description, 4000),
    language:        str(row.language, 80) || "English",
    publicationYear: Number.isFinite(parsedYear) ? parsedYear : undefined,
    tags:            toArray(row.tags),
    fileUrl,
    fileFormat:      matchEnum(str(row.fileFormat), ["PDF", "EPUB", "DOC"]),
    availability:    matchEnum(str(row.availability), ["full", "preview", "restricted"]) || "full",
    isDownloadable:  bool(row.isDownloadable),
    isFeatured:      bool(row.isFeatured),
    readingLevel:    matchEnum(str(row.readingLevel), ["beginner", "intermediate", "advanced"]),
  };

  if (type === "basic") {
    doc.basic = {
      category:       str(row.category, 120),
      documentType:   matchEnum(str(row.documentType), ["book", "journal", "thesis", "report", "article"]),
      keywords:       toArray(row.keywords),
      publisher:      str(row.publisher, 200),
      institution:    str(row.institution, 200),
      isPeerReviewed: bool(row.isPeerReviewed),
      course:         str(row.course, 200),
    };
    doc.spiritual = {};
  }

  if (type === "spiritual") {
    doc.spiritual = {
      scriptureName:    str(row.scriptureName, 200),
      section:          str(row.section, 120),
      shloka:           str(row.shloka, 120),
      darshana:         matchEnum(str(row.darshana), ["Vedanta", "Samkhya", "Yoga", "Nyaya", "Vaisheshika", "Mimamsa"]),
      sampradaya:       matchEnum(str(row.sampradaya), ["Vaishnav", "Shaiva", "Shakta", "Smarta"]),
      commentaryBy:     str(row.commentaryBy, 200),
      practiceType:     matchEnum(str(row.practiceType), ["Meditation", "Yoga", "Bhakti", "Karma", "Mantra", "Ritual"]),
      deity:            str(row.deity, 120),
      spiritualConcept: matchEnum(str(row.spiritualConcept), ["Dharma", "Karma", "Moksha", "Atman", "Brahman", "Maya"]),
      yuga:             matchEnum(str(row.yuga), ["Satya", "Treta", "Dvapara", "Kali"]),
      historicalPeriod: matchEnum(str(row.historicalPeriod), ["Vedic", "Epic", "Puranic", "Medieval", "Modern"]),
      translationType:  matchEnum(str(row.translationType), ["Original Sanskrit", "Translation", "Commentary", "Simplified", "Scholarly"]),
      audience:         matchEnum(str(row.audience), ["Beginner/Seeker", "Practitioner", "Advanced", "Children/Youth", "Scholars"]),
      lifestyle:        matchEnum(str(row.lifestyle), ["Ayurveda", "Dinacharya", "Ethics"]),
    };
    doc.basic = {};
  }

  return { doc, fileWarning };
}

// ─── Public routes ────────────────────────────────────────────────────────────

exports.searchPage = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const filter = buildQuery(req.query);
    const sort = buildSort(req.query.sort);
    const hasSearch = true;

    const [items, total] = await Promise.all([
      ELibraryItem.find(filter).sort(sort).skip((page - 1) * ITEMS_PER_PAGE).limit(ITEMS_PER_PAGE).lean(),
      ELibraryItem.countDocuments(filter),
    ]);

    const [languages, categories, scriptureNames, deities] = await Promise.all([
      ELibraryItem.distinct("language"),
      ELibraryItem.distinct("basic.category"),
      ELibraryItem.distinct("spiritual.scriptureName"),
      ELibraryItem.distinct("spiritual.deity"),
    ]);

    res.render("elibrary/search", {
      items,
      total,
      page,
      totalPages: Math.ceil(total / ITEMS_PER_PAGE),
      query: req.query,
      hasSearch,
      languages: languages.filter(Boolean).sort(),
      categories: categories.filter(Boolean).sort(),
      scriptureNames: scriptureNames.filter(Boolean).sort(),
      deities: deities.filter(Boolean).sort(),
    });
  } catch (err) {
    console.error("eLibrary search error:", err);
    res.status(500).send("Failed to load eLibrary");
  }
};

exports.viewItem = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    const item = await ELibraryItem.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).lean();
    if (!item) return res.status(404).send("Item not found");

    const related = await ELibraryItem.find({
      libraryType: item.libraryType,
      _id: { $ne: item._id },
      ...(item.libraryType === "spiritual"
        ? { "spiritual.scriptureName": item.spiritual?.scriptureName || "" }
        : { "basic.category": item.basic?.category || "" }),
    }).limit(4).lean();

    res.render("elibrary/item", { item, related });
  } catch (err) {
    console.error("eLibrary viewItem error:", err);
    res.status(500).send("Failed to load item");
  }
};

exports.serveFile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    const item = await ELibraryItem.findById(req.params.id).lean();
    if (!item) return res.status(404).send("Not found");
    if (item.availability === "restricted") return res.status(403).send("Restricted");
    if (!item.fileUrl) return res.status(404).send("No file attached");

    const filePath = resolveLibraryFilePath(item.fileUrl);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).send("File not found on server");
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || "application/octet-stream";

    res.setHeader("Content-Disposition", `inline; filename="${safeDownloadFilename(filePath)}"`);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error("serveFile error:", err);
    res.status(500).send("Failed to serve file");
  }
};

exports.downloadItem = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    const item = await ELibraryItem.findById(req.params.id).lean();
    if (!item) return res.status(404).send("Not found");
    if (item.availability === "restricted") return res.status(403).send("Restricted");
    if (!item.isDownloadable) return res.status(403).send("Download not permitted");
    if (!item.fileUrl) return res.status(404).send("No file attached");

    const filePath = resolveLibraryFilePath(item.fileUrl);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).send("File not found on server");
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || "application/octet-stream";

    await ELibraryItem.findByIdAndUpdate(req.params.id, { $inc: { downloads: 1 } });
    res.setHeader("Content-Disposition", `attachment; filename="${safeDownloadFilename(filePath)}"`);
    res.setHeader("Content-Type", contentType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error("Download error:", err);
    res.status(500).send("Failed to process download");
  }
};

// ─── Admin: list ──────────────────────────────────────────────────────────────

exports.adminList = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const type = matchEnum(req.query.type, ["spiritual", "basic"]);
    const typeFilter = type ? { libraryType: type } : {};

    const [items, total] = await Promise.all([
      ELibraryItem.find(typeFilter).sort({ createdAt: -1 }).skip((page - 1) * ADMIN_PER_PAGE).limit(ADMIN_PER_PAGE).lean(),
      ELibraryItem.countDocuments(typeFilter),
    ]);

    res.render("elibrary/admin/index", {
      items,
      total,
      page,
      totalPages: Math.ceil(total / ADMIN_PER_PAGE),
      typeFilter: type,
    });
  } catch (err) {
    console.error("Admin eLibrary list error:", err);
    res.status(500).send("Failed to load admin eLibrary");
  }
};

// ─── Admin: import (browser-based) ───────────────────────────────────────────

exports.adminImportForm = (req, res) => {
  res.render("elibrary/admin/import", { result: null });
};

exports.adminImport = async (req, res) => {
  const tempFiles = [];

  try {
    if (!req.files || !req.files.excel || !req.files.excel[0]) {
      return res.render("elibrary/admin/import", {
        result: { success: false, error: "Excel file is required." },
      });
    }
    if (!req.files.zip || !req.files.zip[0]) {
      return res.render("elibrary/admin/import", {
        result: { success: false, error: "ZIP file is required." },
      });
    }

    const excelFile = req.files.excel[0];
    const zipFile = req.files.zip[0];
    tempFiles.push(excelFile.path, zipFile.path);

    if (!fs.existsSync(PRIVATE_ELIBRARY_DIR)) {
      fs.mkdirSync(PRIVATE_ELIBRARY_DIR, { recursive: true });
    }

    // Safely extract allowed document files from ZIP into private storage
    const zip = new AdmZip(zipFile.path);
    const zipEntries = zip.getEntries();
    if (zipEntries.length > MAX_ZIP_ENTRIES) {
      throw new Error(`ZIP archive exceeds maximum limit of ${MAX_ZIP_ENTRIES} entries.`);
    }

    const extractedFiles = {};
    let extractedCount = 0;
    let totalUncompressed = 0;

    for (const entry of zipEntries) {
      if (entry.isDirectory) continue;
      const origBase = path.basename(entry.entryName);
      const ext = path.extname(origBase).toLowerCase();
      if (!DOC_EXTS.has(ext)) continue;

      const entrySize = entry.header?.size || 0;
      totalUncompressed += entrySize;
      if (totalUncompressed > MAX_ZIP_UNCOMPRESSED_BYTES) {
        throw new Error("ZIP archive uncompressed size exceeds safety limit.");
      }

      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      const destPath = path.resolve(PRIVATE_ELIBRARY_DIR, uniqueName);
      if (!destPath.startsWith(path.resolve(PRIVATE_ELIBRARY_DIR) + path.sep)) {
        continue;
      }

      fs.writeFileSync(destPath, entry.getData());
      extractedFiles[origBase.toLowerCase()] = uniqueName;
      extractedCount++;
    }

    const workbook = XLSX.readFile(excelFile.path);
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });

    let inserted = 0;
    let skipped = 0;
    let errors = 0;
    const log = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        const { doc, fileWarning, reason } = parseRow(row, extractedFiles);
        if (!doc) {
          skipped++;
          log.push({ type: "skip", row: rowNum, title: str(row.title) || "(empty)", msg: reason });
          continue;
        }
        if (fileWarning) {
          log.push({ type: "warn", row: rowNum, title: doc.title, msg: fileWarning });
        }

        await ELibraryItem.create(doc);
        inserted++;
        log.push({ type: "ok", row: rowNum, title: doc.title, msg: `Imported as ${doc.libraryType}` });
      } catch (err) {
        errors++;
        console.error(`Bulk import row ${rowNum} failed:`, err.message);
        log.push({
          type: "error",
          row: rowNum,
          title: str(row.title),
          msg: err.message,
        });
      }
    }

    tempFiles.forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} });

    return res.render("elibrary/admin/import", {
      result: {
        success: true,
        total: rows.length,
        inserted,
        skipped,
        errors,
        extracted: extractedCount,
        log,
      },
    });
  } catch (err) {
    console.error("Bulk import error:", err);
    tempFiles.forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} });
    return res.render("elibrary/admin/import", {
      result: { success: false, error: err.message },
    });
  }
};

// ─── Admin: add / edit / delete ───────────────────────────────────────────────

exports.adminAddForm = (req, res) => {
  res.render("elibrary/admin/add", { error: null, values: {} });
};

exports.adminAdd = async (req, res) => {
  try {
    const b = req.body;
    if (!b.title || !str(b.title)) {
      return res.render("elibrary/admin/add", { error: "Title is required", values: b });
    }
    if (!matchEnum(b.libraryType, ["spiritual", "basic"])) {
      return res.render("elibrary/admin/add", { error: "Library type is required", values: b });
    }

    const fileUrl = req.file ? "private:" + req.file.filename : "";
    const doc = buildDocFromBody(b, fileUrl);
    await ELibraryItem.create(doc);
    res.redirect("/admin/elibrary");
  } catch (err) {
    console.error("Admin eLibrary add error:", err);
    res.render("elibrary/admin/add", { error: err.message || "Failed to add item", values: req.body });
  }
};

exports.adminEditForm = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    const item = await ELibraryItem.findById(req.params.id).lean();
    if (!item) return res.status(404).send("Item not found");
    res.render("elibrary/admin/edit", { item, error: null });
  } catch (err) {
    console.error("Admin eLibrary edit form error:", err);
    res.status(500).send("Failed to load edit form");
  }
};

exports.adminEdit = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    const existing = await ELibraryItem.findById(req.params.id).lean();
    if (!existing) return res.status(404).send("Item not found");

    const b = req.body;
    if (!b.title || !str(b.title)) {
      return res.render("elibrary/admin/edit", { item: existing, error: "Title is required" });
    }

    // Preserve DB fileUrl unless a new file was actually uploaded (never trust req.body.existingFileUrl)
    const fileUrl = req.file ? "private:" + req.file.filename : existing.fileUrl || "";
    const update = buildDocFromBody(b, fileUrl);
    await ELibraryItem.findByIdAndUpdate(req.params.id, update, { runValidators: true });
    res.redirect("/admin/elibrary");
  } catch (err) {
    console.error("Admin eLibrary edit error:", err);
    const item = await ELibraryItem.findById(req.params.id).lean().catch(() => null);
    res.render("elibrary/admin/edit", { item: item || {}, error: err.message || "Failed to update item" });
  }
};

exports.adminDelete = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).send("Invalid item ID");
    }
    await ELibraryItem.findByIdAndDelete(req.params.id);
    res.redirect("/admin/elibrary");
  } catch (err) {
    console.error("Admin eLibrary delete error:", err);
    res.status(500).send("Failed to delete item");
  }
};

// ─── Shared body parser ───────────────────────────────────────────────────────

function buildDocFromBody(b, fileUrl) {
  const type = matchEnum(b.libraryType, ["spiritual", "basic"]);
  const parsedYear = b.publicationYear ? parseInt(b.publicationYear, 10) : NaN;

  const doc = {
    libraryType:     type,
    title:           str(b.title, 300),
    author:          str(b.author, 200),
    description:     str(b.description, 4000),
    language:        str(b.language, 80) || "English",
    publicationYear: Number.isFinite(parsedYear) ? parsedYear : undefined,
    tags:            toArray(b.tags),
    fileUrl,
    fileFormat:      matchEnum(b.fileFormat, ["PDF", "EPUB", "DOC"]),
    availability:    matchEnum(b.availability, ["full", "preview", "restricted"]) || "full",
    isDownloadable:  bool(b.isDownloadable),
    isFeatured:      bool(b.isFeatured),
    readingLevel:    matchEnum(b.readingLevel, ["beginner", "intermediate", "advanced"]),
  };

  if (type === "basic") {
    doc.basic = {
      category:       str(b.category, 120),
      documentType:   matchEnum(b.documentType, ["book", "journal", "thesis", "report", "article"]),
      keywords:       toArray(b.keywords),
      publisher:      str(b.publisher, 200),
      institution:    str(b.institution, 200),
      isPeerReviewed: bool(b.isPeerReviewed),
      course:         str(b.course, 200),
    };
    doc.spiritual = {};
  }

  if (type === "spiritual") {
    doc.spiritual = {
      scriptureName:    str(b.scriptureName, 200),
      section:          str(b.section, 120),
      shloka:           str(b.shloka, 120),
      darshana:         matchEnum(b.darshana, ["Vedanta", "Samkhya", "Yoga", "Nyaya", "Vaisheshika", "Mimamsa"]),
      sampradaya:       matchEnum(b.sampradaya, ["Vaishnav", "Shaiva", "Shakta", "Smarta"]),
      commentaryBy:     str(b.commentaryBy, 200),
      practiceType:     matchEnum(b.practiceType, ["Meditation", "Yoga", "Bhakti", "Karma", "Mantra", "Ritual"]),
      deity:            str(b.deity, 120),
      spiritualConcept: matchEnum(b.spiritualConcept, ["Dharma", "Karma", "Moksha", "Atman", "Brahman", "Maya"]),
      yuga:             matchEnum(b.yuga, ["Satya", "Treta", "Dvapara", "Kali"]),
      historicalPeriod: matchEnum(b.historicalPeriod, ["Vedic", "Epic", "Puranic", "Medieval", "Modern"]),
      translationType:  matchEnum(b.translationType, ["Original Sanskrit", "Translation", "Commentary", "Simplified", "Scholarly"]),
      audience:         matchEnum(b.audience, ["Beginner/Seeker", "Practitioner", "Advanced", "Children/Youth", "Scholars"]),
      lifestyle:        matchEnum(b.lifestyle, ["Ayurveda", "Dinacharya", "Ethics"]),
    };
    doc.basic = {};
  }

  return doc;
}

// ─── Admin: mass import / delete APIs ─────────────────────────────────────────

exports.adminGetAll = async (req, res) => {
  try {
    const items = await ELibraryItem.find()
      .select("title libraryType author availability createdAt")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ items });
  } catch (err) {
    console.error("adminGetAll error:", err);
    res.status(500).json({ items: [], error: "Failed to fetch items" });
  }
};

exports.adminMassDelete = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, error: "No IDs provided" });
    }
    const validIds = ids.filter((id) => typeof id === "string" && mongoose.isValidObjectId(id));
    if (validIds.length === 0) {
      return res.status(400).json({ success: false, error: "No valid IDs provided" });
    }
    const result = await ELibraryItem.deleteMany({ _id: { $in: validIds } });
    res.json({ success: true, deleted: result.deletedCount });
  } catch (err) {
    console.error("adminMassDelete error:", err);
    res.status(500).json({ success: false, error: "Failed to delete items" });
  }
};

exports._internal = { resolveLibraryFilePath, escapeRegex, buildQuery };

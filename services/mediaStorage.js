const fs = require("fs");
const mongoose = require("mongoose");
const UploadedMedia = require("../models/UploadedMedia");

/**
 * Persists a Multer-uploaded image file permanently into MongoDB
 * so it NEVER vanishes on cloud redeploys or container restarts.
 * Returns the permanent public URL: /media/<objectId>
 */
async function saveUploadedImage(file, tenantId) {
  if (!file) return null;

  let buffer = file.buffer;
  if (!buffer && file.path) {
    buffer = await fs.promises.readFile(file.path);
  }
  if (!buffer || !buffer.length) {
    throw new Error("Uploaded image is empty.");
  }

  const doc = await UploadedMedia.create({
    tenantId: tenantId || undefined,
    originalName: (file.originalname || "image").slice(0, 200),
    contentType: file.mimetype || "application/octet-stream",
    size: buffer.length,
    data: buffer,
  });

  // Best-effort cleanup if multer used a temp disk file
  if (file.path) {
    fs.promises.unlink(file.path).catch(() => {});
  }

  return `/media/${doc._id}`;
}

/**
 * Express route handler: GET /media/:id
 * Serves persisted images from MongoDB with strong ETag & immutable caching.
 */
async function serveMedia(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).send("Media not found");
    }

    const doc = await UploadedMedia.findById(id)
      .select("contentType data size updatedAt")
      .lean();

    if (!doc || !doc.data) {
      return res.status(404).send("Media not found");
    }

    const etag = `"media-${id}"`;
    if (req.headers["if-none-match"] === etag) {
      return res.status(304).end();
    }

    const buf = Buffer.isBuffer(doc.data)
      ? doc.data
      : Buffer.from(doc.data.buffer || doc.data);

    res.setHeader("Content-Type", doc.contentType || "image/png");
    res.setHeader("Content-Length", buf.length);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("ETag", etag);
    return res.send(buf);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  saveUploadedImage,
  serveMedia,
};

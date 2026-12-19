const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

// Stub mongoose if node_modules is absent in offline test environment
const origLoad = Module._load;
let hasMongoose = true;
try {
  require.resolve("mongoose");
} catch {
  hasMongoose = false;
}

const storedDocs = new Map();
if (!hasMongoose) {
  const fakeSchema = function Schema(def, opts) {
    this.def = def;
    this.opts = opts;
    this.index = () => {};
  };
  fakeSchema.Types = { ObjectId: String, Buffer };
  const fakeModel = {
    create: async (doc) => {
      const id = "65f1a2b3c4d5e6f7a8b9c0d1";
      const saved = { _id: id, ...doc };
      storedDocs.set(id, saved);
      return saved;
    },
    findById: (id) => ({
      select: () => ({
        lean: async () => storedDocs.get(id) || null,
      }),
    }),
  };
  Module._load = function (request, parent, isMain) {
    if (request === "mongoose") {
      return {
        Schema: fakeSchema,
        models: {},
        model: () => fakeModel,
        isValidObjectId: (v) => /^[a-f0-9]{24}$/i.test(String(v || "")),
      };
    }
    return origLoad.apply(this, arguments);
  };
}

const UploadedMedia = require("../models/UploadedMedia");
const { saveUploadedImage, serveMedia } = require("../services/mediaStorage");

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    ended: false,
    status(c) {
      this.statusCode = c;
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
    send(b) {
      this.body = b;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

test("saveUploadedImage persists binary buffer to MongoDB and returns /media/:id", async () => {
  const origCreate = UploadedMedia.create;
  try {
    UploadedMedia.create = async (doc) => {
      const id = "65f1a2b3c4d5e6f7a8b9c0d1";
      storedDocs.set(id, { _id: id, ...doc });
      return { _id: id, ...doc };
    };

    const url = await saveUploadedImage(
      {
        originalname: "hero.png",
        mimetype: "image/png",
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      },
      "tenant-1"
    );

    assert.equal(url, "/media/65f1a2b3c4d5e6f7a8b9c0d1");
  } finally {
    UploadedMedia.create = origCreate;
  }
});

test("serveMedia streams image with immutable cache headers, handles 304 ETag and 404 invalid ID", async () => {
  const origFindById = UploadedMedia.findById;
  try {
    UploadedMedia.findById = (id) => ({
      select: () => ({
        lean: async () => storedDocs.get(id) || null,
      }),
    });

    // 1. Valid ID -> 200 + immutable Cache-Control + ETag
    const res200 = createRes();
    await serveMedia({ params: { id: "65f1a2b3c4d5e6f7a8b9c0d1" }, headers: {} }, res200, (e) => {
      throw e;
    });
    assert.equal(res200.statusCode, 200);
    assert.equal(res200.headers["Content-Type"], "image/png");
    assert.ok(res200.headers["Cache-Control"].includes("immutable"));
    assert.equal(res200.headers["ETag"], '"media-65f1a2b3c4d5e6f7a8b9c0d1"');
    assert.ok(Buffer.isBuffer(res200.body));

    // 2. Matching ETag -> 304 Not Modified
    const res304 = createRes();
    await serveMedia(
      {
        params: { id: "65f1a2b3c4d5e6f7a8b9c0d1" },
        headers: { "if-none-match": '"media-65f1a2b3c4d5e6f7a8b9c0d1"' },
      },
      res304,
      (e) => {
        throw e;
      }
    );
    assert.equal(res304.statusCode, 304);
    assert.equal(res304.ended, true);

    // 3. Invalid ObjectId -> 404
    const res404 = createRes();
    await serveMedia({ params: { id: "not-an-objectid" }, headers: {} }, res404, (e) => {
      throw e;
    });
    assert.equal(res404.statusCode, 404);
  } finally {
    UploadedMedia.findById = origFindById;
  }
});

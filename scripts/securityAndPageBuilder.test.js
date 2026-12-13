const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

// Stub mongoose models before loading controllers
const pageCalls = { create: [], findOneAndUpdate: [], updateMany: [] };
let stubExistingPage = null;
let stubSaveError = null;

const eLibraryPageStub = {
  findOne(query) {
    return {
      select() { return { async lean() { return stubExistingPage; } }; },
      async lean() { return stubExistingPage; },
    };
  },
  async create(doc) {
    if (stubSaveError) throw stubSaveError;
    pageCalls.create.push(doc);
    return { _id: "507f1f77bcf86cd799439011", ...doc };
  },
  async findOneAndUpdate(filter, update) {
    if (stubSaveError) throw stubSaveError;
    pageCalls.findOneAndUpdate.push({ filter, update });
    return { _id: filter._id, ...update.$set };
  },
  async updateMany(filter, update) {
    pageCalls.updateMany.push({ filter, update });
    return { modifiedCount: 1 };
  },
};

const eLibraryItemStub = {
  find() {
    return {
      sort() { return { limit() { return { async lean() { return []; } }; } }; },
    };
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "../models/ELibraryPage") return eLibraryPageStub;
  if (request === "../models/eLibraryModel") return eLibraryItemStub;
  if (request === "xlsx") return {};
  if (request === "adm-zip") return function () {};
  if (request === "mongoose") {
    return {
      isValidObjectId: (id) => typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id),
    };
  }
  if (request === "../config/multer") {
    return {
      PUBLIC_UPLOAD_DIR: path.resolve(__dirname, "../public/uploads"),
      PRIVATE_ELIBRARY_DIR: path.resolve(__dirname, "../storage/elibrary"),
      DOC_EXTS: new Set([".pdf", ".epub", ".doc", ".docx"]),
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const pageCtrl = require("../controllers/eLibraryPageController");
const libCtrl = require("../controllers/eLibraryController");
Module._load = originalLoad;

const { securityHeaders, sameOriginGuard } = require("../middleware/security");
const requireAdmin = require("../middleware/requireAdmin");

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    rendered: null,
    sent: null,
    redirectedTo: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    render(view, data) { this.rendered = { view, data }; return this; },
    send(body) { this.sent = body; return this; },
    redirect(url) { this.redirectedTo = url; return this; },
  };
}

test.beforeEach(() => {
  pageCalls.create.length = 0;
  pageCalls.findOneAndUpdate.length = 0;
  pageCalls.updateMany.length = 0;
  stubExistingPage = null;
  stubSaveError = null;
});

// ── Page Builder URL & Section Sanitization ──────────────────────────────────

test("safeUrl accepts valid http(s), relative, bare uploads, and parenthesis URLs", () => {
  const { safeUrl } = pageCtrl._internal;
  assert.equal(safeUrl("https://example.com/img/photo%20(1).jpg"), "https://example.com/img/photo%20(1).jpg");
  assert.equal(safeUrl("/uploads/banner (1).png"), "/uploads/banner%20(1).png");
  assert.equal(safeUrl("uploads/banner.png"), "/uploads/banner.png");
  assert.equal(safeUrl("#explore"), "#explore");
});

test("safeUrl blocks XSS schemes, protocol-relative URLs, and CSS quote injection", () => {
  const { safeUrl } = pageCtrl._internal;
  assert.equal(safeUrl("javascript:alert(1)", ""), "");
  assert.equal(safeUrl("data:text/html,<script>alert(1)</script>", ""), "");
  assert.equal(safeUrl("//evil.com/phish", ""), "");
  assert.equal(safeUrl("https://example.com/a'b", ""), "");
  assert.equal(safeUrl('https://example.com/a"b', ""), "");
});

test("sanitizeSections allowlists fields, strips unexpected keys, and rejects malformed items", () => {
  const { sanitizeSections } = pageCtrl._internal;
  assert.equal(sanitizeSections([null]), null);
  assert.equal(sanitizeSections("not-an-array"), null);

  const result = sanitizeSections([
    {
      type: "intro",
      heading: "  Hello  ",
      evilField: "should-be-dropped",
      cards: [{ title: "Card 1", link: "javascript:alert(1)", extra: "drop" }],
    },
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0].heading, "Hello");
  assert.equal("evilField" in result[0], false);
  assert.equal(result[0].cards[0].link, "/elibrary/search");
  assert.equal("extra" in result[0].cards[0], false);
});

test("adminNew renders blank slug and isHome=false to avoid 409 home collision", () => {
  const req = { tenantId: "507f1f77bcf86cd799439099" };
  const res = makeRes();
  pageCtrl.adminNew(req, res);
  assert.equal(res.rendered.view, "elibrary/admin/page-editor");
  assert.equal(res.rendered.data.isNew, true);
  assert.equal(res.rendered.data.page.slug, "");
  assert.equal(res.rendered.data.page.isHome, false);
});

test("adminSave preserves unsaved form values and re-renders editor on validation error", async () => {
  const req = {
    tenantId: "507f1f77bcf86cd799439099",
    params: {},
    body: {
      title: "My Page",
      slug: "my-page",
      status: "draft",
      isHome: "on", // invalid: home must be published
      heroTitle: "Hero Heading",
      sectionsJson: JSON.stringify([{ type: "custom", heading: "S1", cards: [{ title: "C1" }] }]),
    },
  };
  const res = makeRes();
  await pageCtrl.adminSave(req, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.rendered.view, "elibrary/admin/page-editor");
  assert.equal(res.rendered.data.page.title, "My Page");
  assert.equal(res.rendered.data.page.sections[0].cards[0].title, "C1");
  assert.ok(res.rendered.data.error);
});

test("adminSave saves added cards cleanly and redirects to pages list", async () => {
  const req = {
    tenantId: "507f1f77bcf86cd799439099",
    params: { id: "507f1f77bcf86cd799439011" },
    body: {
      title: "Home",
      slug: "home",
      status: "published",
      isHome: "on",
      heroTitle: "Welcome",
      sectionsJson: JSON.stringify([
        {
          type: "categories",
          heading: "Topics",
          cards: [
            { title: "New Card", description: "Desc", image: "/uploads/c.jpg", link: "/elibrary/search", label: "New" },
          ],
        },
      ]),
    },
  };
  stubExistingPage = { isHome: true };
  const res = makeRes();
  await pageCtrl.adminSave(req, res, () => {});
  assert.equal(res.redirectedTo, "/admin/elibrary/pages");
  assert.equal(pageCalls.findOneAndUpdate.length, 1);
  assert.equal(pageCalls.findOneAndUpdate[0].update.$set.sections[0].cards[0].title, "New Card");
});

// ── eLibrary Path Traversal & Regex Escaping ─────────────────────────────────

test("resolveLibraryFilePath allows private & legacy uploads and blocks path traversal", () => {
  const { resolveLibraryFilePath } = libCtrl._internal;
  assert.ok(resolveLibraryFilePath("private:book-123.pdf").endsWith(path.join("storage", "elibrary", "book-123.pdf")));
  assert.ok(resolveLibraryFilePath("/uploads/legacy.pdf").endsWith(path.join("public", "uploads", "legacy.pdf")));
  assert.equal(resolveLibraryFilePath("/uploads/../../.env"), null);
  assert.equal(resolveLibraryFilePath("private:../../.env"), null);
  assert.equal(resolveLibraryFilePath("../../server.js"), null);
  assert.equal(resolveLibraryFilePath("https://evil.com/x.pdf"), null);
});

test("buildQuery escapes regex metacharacters and survives array query params", () => {
  const { buildQuery } = libCtrl._internal;
  const q = buildQuery({ title: "a+b(c)?.*", author: ["array", "attack"] });
  assert.equal(q.title.$regex, "a\\+b\\(c\\)\\?\\.\\*");
  assert.equal(q.author, undefined);
});

// ── Security Middleware & Tenant-Scoped requireAdmin ─────────────────────────

test("sameOriginGuard allows same-origin POST and blocks cross-site POST", () => {
  const makeReq = (method, headers) => ({
    method,
    get: (name) => headers[name.toLowerCase()],
  });

  let nextCalled = false;
  sameOriginGuard(makeReq("POST", { host: "example.com", origin: "https://example.com" }), makeRes(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);

  const resBlocked = makeRes();
  sameOriginGuard(makeReq("POST", { host: "example.com", origin: "https://attacker.com" }), resBlocked, () => {});
  assert.equal(resBlocked.statusCode, 403);

  const resCrossSite = makeRes();
  sameOriginGuard(makeReq("POST", { host: "example.com", "sec-fetch-site": "cross-site" }), resCrossSite, () => {});
  assert.equal(resCrossSite.statusCode, 403);
});

test("requireAdmin blocks cross-tenant admin session and allows matching tenant", () => {
  const resMismatch = makeRes();
  requireAdmin(
    { session: { userId: "u1", userRole: "admin", tenantId: "tenant-A" }, tenantId: "tenant-B" },
    resMismatch,
    () => {}
  );
  assert.equal(resMismatch.statusCode, 403);

  let allowed = false;
  requireAdmin(
    { session: { userId: "u1", userRole: "admin", tenantId: "tenant-A" }, tenantId: "tenant-A" },
    makeRes(),
    () => { allowed = true; }
  );
  assert.equal(allowed, true);
});

test("securityHeaders sets defensive HTTP response headers", () => {
  const res = makeRes();
  let nextCalled = false;
  securityHeaders({}, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(res.headers["X-Content-Type-Options"], "nosniff");
  assert.equal(res.headers["X-Frame-Options"], "SAMEORIGIN");
});

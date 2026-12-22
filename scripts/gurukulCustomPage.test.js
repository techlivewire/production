const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

// Stub mongoose if node_modules is not installed in the test environment
function ensureMongooseStub() {
  try {
    require.resolve("mongoose");
  } catch {
    const origLoad = Module._load;
    const fakeSchema = function Schema(def, opts) {
      this.def = def;
      this.opts = opts;
      this.indexes = [];
    };
    fakeSchema.prototype.index = function (spec, opts) {
      this.indexes.push({ spec, opts });
    };
    fakeSchema.Types = { ObjectId: String, Mixed: Object };
    const fakeMongoose = {
      Schema: fakeSchema,
      models: {},
      model(name, schema) {
        if (!this.models[name]) {
          this.models[name] = {
            modelName: name,
            schema,
            find: () => ({ sort: () => ({ lean: async () => [] }) }),
            findOne: () => ({ lean: async () => null, select: () => ({ lean: async () => null }) }),
            findOneAndUpdate: async () => null,
            create: async (doc) => ({ _id: "507f1f77bcf86cd799439011", ...doc }),
            deleteOne: async () => ({ deletedCount: 1 }),
          };
        }
        return this.models[name];
      },
      isValidObjectId: (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id),
    };
    Module._load = function (request, parent, isMain) {
      if (request === "mongoose") return fakeMongoose;
      return origLoad.apply(this, arguments);
    };
  }
}

ensureMongooseStub();

const ctrl = require("../controllers/gurukulCustomPageController");
const GurukulCustomPage = require("../models/GurukulCustomPage");
const GurukulLanding = require("../models/GurukulLanding");
const { resolveElibraryLogo } = require("../services/siteService");

test("RESERVED_SLUGS strictly blocks elibrary and all core system routes", () => {
  const { isReservedSlug, safeSlug } = ctrl._internal;
  assert.equal(isReservedSlug("elibrary"), true);
  assert.equal(isReservedSlug("ELIBRARY"), true);
  assert.equal(isReservedSlug("admin"), true);
  assert.equal(isReservedSlug("media"), true);
  assert.equal(isReservedSlug("contact"), true);
  assert.equal(isReservedSlug("login"), true);
  assert.equal(isReservedSlug(""), true);

  assert.equal(isReservedSlug("children-education"), false);
  assert.equal(isReservedSlug("vedic-studies-2026"), false);
  assert.equal(safeSlug("  Children's Education!! "), "children-s-education");
});

test("adminNew clones live / GurukulLanding data 1-to-1 and attaches Impact + Sakshya defaults", async () => {
  const origFindOne = GurukulLanding.findOne;
  GurukulLanding.findOne = () => ({
    lean: async () => ({
      branding: { brandNameEn: "Live Gurukul", brandNameHi: "लाइव गुरुकुल", logoImage: "/media/logo1" },
      hero: { titleHi: "लाइव हीरो", titleEn: "Live Hero", image: "/media/hero1" },
      parichay: { headingHi: "लाइव परिचय", bodyHi: "इतिहास" },
      donate: { enabled: true, accountNumber: "1234567890" },
    }),
  });

  try {
    let renderedView = null;
    let renderedCtx = null;
    await ctrl.adminNew(
      { tenant: { _id: "507f1f77bcf86cd799439099" } },
      { render(v, ctx) { renderedView = v; renderedCtx = ctx; } },
      (err) => { throw err; }
    );
    assert.equal(renderedView, "admin/gurukul-page-editor");
    assert.equal(renderedCtx.isNew, true);
    assert.equal(renderedCtx.page.branding.brandNameEn, "Live Gurukul");
    assert.equal(renderedCtx.page.hero.titleHi, "लाइव हीरो");
    assert.equal(renderedCtx.page.donate.accountNumber, "1234567890");
    assert.equal(renderedCtx.page.impact.headingHi, "प्रभाव की जानकारी");
    assert.equal(renderedCtx.page.impact.metrics.length, 4);
    assert.equal(renderedCtx.page.impact.highlights.length, 4);
    assert.equal(renderedCtx.page.showcase.headingHi, "साक्ष्य");
    assert.equal(renderedCtx.page.showcase.items.length, 3);
  } finally {
    GurukulLanding.findOne = origFindOne;
  }
});

test("adminSave blocks creating a page with slug 'elibrary' and returns 400", async () => {
  let statusCode = 200;
  let renderedView = null;
  let renderedData = null;

  const req = {
    tenant: { _id: "507f1f77bcf86cd799439099" },
    params: {},
    files: {},
    body: { title: "Fake eLibrary", slug: "elibrary", status: "published" },
  };
  const res = {
    status(code) { statusCode = code; return this; },
    render(view, data) { renderedView = view; renderedData = data; },
    redirect() { throw new Error("Should not redirect on reserved slug"); },
  };

  await ctrl.adminSave(req, res, (err) => { throw err; });

  assert.equal(statusCode, 400);
  assert.equal(renderedView, "admin/gurukul-page-editor");
  assert.match(renderedData.error, /reserved/i);
});

test("adminSave persists replicated / data + Impact Overview + 3 Images with Text", async () => {
  let createdPayload = null;
  let redirectedTo = null;

  const origCreate = GurukulCustomPage.create;
  GurukulCustomPage.create = async (doc) => {
    createdPayload = doc;
    return { _id: "507f1f77bcf86cd799439012", ...doc };
  };

  try {
    const req = {
      tenant: { _id: "507f1f77bcf86cd799439099" },
      params: {},
      files: {},
      body: {
        title: "Children's Education",
        slug: "children-education",
        status: "published",
        impactEnabled: "on",
        impactGaugePercent: "70",
        showcaseEnabled: "on",
        showcaseHeadingHi: "साक्ष्य",
        showcaseHeadingEn: "Testimonials",
        showcaseNameEn1: "Parker G.",
        showcaseNameHi1: "Parker G.",
        showcaseQuoteEn1: "Great Gurukul!",
        showcaseQuoteHi1: "उत्कृष्ट गुरुकुल!",
        showcaseImage1: "/images/gurukul/pages/testimonial-1.jpg",
        showcaseNameEn2: "Charlie M.",
        showcaseNameHi2: "Charlie M.",
        showcaseQuoteEn2: "Wonderful teachers!",
        showcaseQuoteHi2: "अद्भुत शिक्षक!",
        showcaseImage2: "/images/gurukul/pages/testimonial-2.jpg",
        showcaseNameEn3: "Lauren A.",
        showcaseNameHi3: "Lauren A.",
        showcaseQuoteEn3: "Strong values!",
        showcaseQuoteHi3: "मजबूत संस्कार!",
        showcaseImage3: "/images/gurukul/pages/testimonial-3.jpg",
      },
    };
    const res = {
      redirect(url) { redirectedTo = url; },
      status() { return this; },
      render() { throw new Error("Should not render error"); },
    };

    await ctrl.adminSave(req, res, (err) => { throw err; });

    assert.ok(createdPayload);
    assert.equal(createdPayload.slug, "children-education");
    assert.equal(createdPayload.impact.gaugePercent, 70);
    assert.equal(createdPayload.showcase.items.length, 3);
    assert.equal(createdPayload.showcase.items[0].nameEn, "Parker G.");
    assert.equal(redirectedTo, "/admin/gurukul/pages/507f1f77bcf86cd799439012/edit?saved=1");
  } finally {
    GurukulCustomPage.create = origCreate;
  }
});

test("publicBySlug skips /elibrary and renders published custom slug via gurukul/landing with isReplicatedPage=true", async () => {
  let nextCalled = false;
  await ctrl.publicBySlug(
    { params: { slug: "elibrary" }, tenant: { _id: "507f1f77bcf86cd799439099" } },
    { render() { throw new Error("Must not intercept /elibrary"); } },
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, true);

  const origPageFindOne = GurukulCustomPage.findOne;
  const origLandingFindOne = GurukulLanding.findOne;

  GurukulCustomPage.findOne = () => ({
    lean: async () => ({
      slug: "children-education",
      status: "published",
      title: "Children's Education",
      hero: { titleHi: "जहाँ ज्ञान, प्रज्ञा से मिलता है" },
      impact: { enabled: true, headingHi: "प्रभाव की जानकारी" },
      showcase: { enabled: true, headingHi: "साक्ष्य", items: [] },
    }),
  });
  GurukulLanding.findOne = () => ({
    lean: async () => ({
      branding: { brandNameEn: "Arya Gurukul Tihar Gram", brandNameHi: "आर्य गुरुकुल तिहाड़ ग्राम" },
    }),
  });

  try {
    let renderedView = null;
    let renderedCtx = null;
    await ctrl.publicBySlug(
      { params: { slug: "children-education" }, tenant: { _id: "507f1f77bcf86cd799439099" } },
      { render(v, ctx) { renderedView = v; renderedCtx = ctx; } },
      (err) => { throw err || new Error("Unexpected next()"); }
    );
    assert.equal(renderedView, "gurukul/landing");
    assert.equal(renderedCtx.isReplicatedPage, true);
    assert.equal(renderedCtx.gurukul.branding.brandNameEn, "Arya Gurukul Tihar Gram");
    assert.equal(renderedCtx.customPage.impact.headingHi, "प्रभाव की जानकारी");
    assert.equal(renderedCtx.customPage.showcase.headingHi, "साक्ष्य");
  } finally {
    GurukulCustomPage.findOne = origPageFindOne;
    GurukulLanding.findOne = origLandingFindOne;
  }
});

test("resolveElibraryLogo syncs with / Gurukul branding by default and allows /admin override", () => {
  const gurukulBranding = {
    brandNameEn: "Arya Gurukul Tihar Gram",
    brandNameHi: "आर्य गुरुकुल तिहाड़ ग्राम",
    logoImage: "/media/507f1f77bcf86cd799439055",
  };

  const synced1 = resolveElibraryLogo(null, gurukulBranding);
  assert.equal(synced1.logoTextTop, "Arya Gurukul Tihar Gram");
  assert.equal(synced1.logoTextTopHi, "आर्य गुरुकुल तिहाड़ ग्राम");
  assert.equal(synced1.image, "/media/507f1f77bcf86cd799439055");

  const synced2 = resolveElibraryLogo({ logoTextTop: "Green", logoTextBottom: "Technology" }, gurukulBranding);
  assert.equal(synced2.logoTextTop, "Arya Gurukul Tihar Gram");
  assert.equal(synced2.logoTextBottom, "");

  const custom = resolveElibraryLogo(
    { logoTextTop: "Gurukul Digital", logoTextTopHi: "गुरुकुल डिजिटल", logoTextBottom: "eLibrary", image: "/media/custom1" },
    gurukulBranding
  );
  assert.equal(custom.logoTextTop, "Gurukul Digital");
  assert.equal(custom.logoTextBottom, "eLibrary");
});

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");

// Stub mongoose so controller/model can be tested in environments without node_modules
const Module = require("node:module");
const origLoad = Module._load;
let mongooseAvailable = true;
try {
  require.resolve("mongoose");
} catch {
  mongooseAvailable = false;
}

if (!mongooseAvailable) {
  const fakeSchema = function Schema(def, opts) {
    this.def = def;
    this.opts = opts;
    this.index = () => {};
    this.pre = () => {};
  };
  fakeSchema.Types = { ObjectId: String, Mixed: Object };
  const fakeModel = {
    findOne: () => ({ lean: async () => null }),
    create: async (doc) => ({ _id: "65f1a2b3c4d5e6f7a8b9c0d2", ...doc }),
    findOneAndUpdate: async (f, u) => u,
  };
  Module._load = function (request, parent, isMain) {
    if (request === "mongoose") {
      return {
        Schema: fakeSchema,
        models: {},
        model: () => fakeModel,
      };
    }
    return origLoad.apply(this, arguments);
  };
}

const GurukulLanding = require("../models/GurukulLanding");
const gurukulController = require("../controllers/gurukulController");

function createRes() {
  return {
    statusCode: 200,
    rendered: null,
    redirected: null,
    jsonBody: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    render(view, data) {
      this.rendered = { view, data };
      return this;
    },
    redirect(url) {
      this.redirected = url;
      return this;
    },
    json(body) {
      this.jsonBody = body;
      return this;
    },
  };
}

test("Default Gurukul landing data matches PDF sections and ICICI Bank details", () => {
  const data = gurukulController.getDefaultGurukulData("tenant-test-1");
  assert.equal(data.hero.eyebrowHi, "आर्य गुरुकुल तिहाड़ ग्राम");
  assert.equal(data.parivar.cards.length, 3);
  assert.equal(data.facilities.cards.length, 8);
  assert.equal(data.vision.cards.length, 4);
  assert.equal(data.objectives.items.length, 6);

  // ICICI Bank details from Icici Bank Bank Ac.docx
  assert.equal(data.donate.accountName, "ARYA GURUKUL TIHAR GRAM");
  assert.equal(data.donate.bankName, "ICICI Bank");
  assert.equal(data.donate.accountNumber, "336101002236");
  assert.equal(data.donate.ifscCode, "ICIC0003361");
  assert.equal(data.donate.branch, "AJAY ENCLAVE SUBHASH NAGAR");
  assert.equal(data.donate.qrImage, "/images/gurukul/donate-qr.png");

  // Contact details from PDF
  assert.equal(data.contact.phone, "+91-9818287125");
  assert.equal(data.contact.email, "aryagurukultihargram@gmail.com");
  assert.equal(data.contact.addressEn, "Arya Gurukul Tihar Gram, New Delhi-18");

  // Verify every default image asset actually exists in public/
  const imagePaths = [
    data.hero.image,
    data.parichay.image,
    ...data.parivar.cards.map((c) => c.image),
    ...data.facilities.cards.map((c) => c.image),
    ...data.vision.cards.map((c) => c.image),
    data.objectives.image,
    data.donate.qrImage,
    data.contact.bannerImage,
  ];
  for (const imgPath of imagePaths) {
    const abs = path.join(__dirname, "..", "public", imgPath.replace(/^\//, ""));
    assert.ok(fs.existsSync(abs), `Missing asset on disk: ${imgPath}`);
  }
});

test("gurukulController._internal.safeUrl blocks javascript: and data: URIs while preserving safe paths", () => {
  assert.equal(gurukulController._internal.safeUrl("javascript:alert(1)", "#safe"), "#safe");
  assert.equal(gurukulController._internal.safeUrl("data:text/html,<h1>x</h1>", "#safe"), "#safe");
  assert.equal(gurukulController._internal.safeUrl("/images/gurukul/hero-library.jpg"), "/images/gurukul/hero-library.jpg");
  assert.equal(gurukulController._internal.safeUrl("#donate"), "#donate");
  assert.equal(gurukulController._internal.safeUrl("https://www.aryagurukultg.com/"), "https://www.aryagurukultg.com/");
});

test("gurukulController.getLandingPage renders gurukul/landing with tenant data", async () => {
  const origFindOne = GurukulLanding.findOne;
  try {
    const mockDoc = gurukulController.getDefaultGurukulData("t1");
    GurukulLanding.findOne = () => ({ lean: async () => mockDoc });

    const req = { tenant: { _id: "t1" } };
    const res = createRes();
    await gurukulController.getLandingPage(req, res, (err) => {
      throw err;
    });

    assert.equal(res.rendered.view, "gurukul/landing");
    assert.equal(res.rendered.data.gurukul.donate.accountNumber, "336101002236");
  } finally {
    GurukulLanding.findOne = origFindOne;
  }
});

test("gurukulController.adminSave persists updated bank details, QR upload, and dynamic cards", async () => {
  const origFindOne = GurukulLanding.findOne;
  const origFindOneAndUpdate = GurukulLanding.findOneAndUpdate;
  let capturedUpdate = null;

  try {
    const mockDoc = gurukulController.getDefaultGurukulData("t2");
    GurukulLanding.findOne = () => ({ lean: async () => mockDoc });
    GurukulLanding.findOneAndUpdate = async (filter, update) => {
      capturedUpdate = { filter, update };
      return update;
    };

    const req = {
      tenant: { _id: "t2" },
      body: {
        heroEyebrowHi: "आर्य गुरुकुल तिहाड़ ग्राम",
        heroTitleHi: "आर्य गुरुकुल में आपका स्वागत है!",
        heroButtonUrl: "javascript:alert(1)",
        donateEnabled: "on",
        donateAccountName: "ARYA GURUKUL UPDATED",
        donateBankName: "ICICI Bank",
        donateAccountNumber: "999988887777",
        donateIfscCode: "ICIC0003361",
        donateBranch: "SUBHASH NAGAR",
        donateUpiId: "aryagurukul@icici",
        familyCardsJson: JSON.stringify([
          {
            titleHi: "विद्यार्थी",
            titleEn: "Students",
            bodyHi: "विवरण",
            bodyEn: "Desc",
            image: "/images/gurukul/parivar-vidyarthi.png",
          },
        ]),
        facilityCardsJson: JSON.stringify([
          {
            titleHi: "योग कक्षा",
            titleEn: "Yoga Class",
            image: "/images/gurukul/card-placeholder.jpg",
          },
        ]),
        visionCardsJson: JSON.stringify([
          { textHi: "दृष्टि 1", textEn: "Vision 1", image: "/images/gurukul/card-placeholder.jpg" },
        ]),
        objectivesJson: JSON.stringify([{ textHi: "उद्देश्य 1", textEn: "Objective 1" }]),
      },
      files: {
        donateQrFile: [{ originalname: "new-qr-123.png", mimetype: "image/png", buffer: Buffer.from([1, 2, 3]) }],
      },
    };
    const res = createRes();
    await gurukulController.adminSave(req, res, (err) => {
      throw err;
    });

    assert.equal(res.redirected, "/admin/gurukul?saved=1");
    assert.equal(capturedUpdate.filter.tenantId, "t2");
    assert.equal(capturedUpdate.update.$set.hero.buttonUrl, "#parichay");
    assert.equal(capturedUpdate.update.$set.donate.accountName, "ARYA GURUKUL UPDATED");
    assert.equal(capturedUpdate.update.$set.donate.accountNumber, "999988887777");
    assert.equal(capturedUpdate.update.$set.donate.upiId, "aryagurukul@icici");
    assert.equal(capturedUpdate.update.$set.donate.qrImage, "/media/65f1a2b3c4d5e6f7a8b9c0d2");
    assert.equal(capturedUpdate.update.$set.parivar.cards.length, 1);
    assert.equal(capturedUpdate.update.$set.facilities.cards.length, 1);
    assert.equal(capturedUpdate.update.$set.objectives.items.length, 1);
  } finally {
    GurukulLanding.findOne = origFindOne;
    GurukulLanding.findOneAndUpdate = origFindOneAndUpdate;
  }
});

test("gurukulController.adminUploadImage returns permanent /media/:id URL and rejects missing file", async () => {
  const res1 = createRes();
  await gurukulController.adminUploadImage({ file: null }, res1);
  assert.equal(res1.statusCode, 400);

  const res2 = createRes();
  await gurukulController.adminUploadImage(
    { tenant: { _id: "t1" }, file: { originalname: "card-img-99.png", mimetype: "image/png", buffer: Buffer.from([1, 2, 3]) } },
    res2
  );
  assert.equal(res2.statusCode, 200);
  assert.equal(res2.jsonBody.url, "/media/65f1a2b3c4d5e6f7a8b9c0d2");
});

test("EJS templates (gurukul/landing, admin/gurukul-editor, index) have valid markup & inline scripts", () => {
  const landingSrc = fs.readFileSync(path.join(__dirname, "..", "views/gurukul/landing.ejs"), "utf8");
  assert.ok(landingSrc.includes("data-hi") && landingSrc.includes("data-en"));
  assert.ok(landingSrc.includes('href="/elibrary"'));
  assert.ok(landingSrc.includes("donateModal"));

  const editorSrc = fs.readFileSync(path.join(__dirname, "..", "views/admin/gurukul-editor.ejs"), "utf8");
  assert.ok(editorSrc.includes("donateAccountNumber"));
  assert.ok(editorSrc.includes("donateQrFile"));
  assert.ok(editorSrc.includes("familyCardsJson"));

  const indexSrc = fs.readFileSync(path.join(__dirname, "..", "views/index.ejs"), "utf8");
  assert.ok(indexSrc.includes("background-image: linear-gradient"));
  assert.ok(indexSrc.includes("hero-content"));
  assert.ok(!indexSrc.includes("hero-card-inner"));

  // Validate inline JS syntax in gurukul/landing.ejs and admin/gurukul-editor.ejs
  for (const rel of ["views/gurukul/landing.ejs", "views/admin/gurukul-editor.ejs"]) {
    const src = fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
    const openCount = (src.match(/<%/g) || []).length;
    const closeCount = (src.match(/%>/g) || []).length;
    assert.equal(openCount, closeCount, `Unbalanced EJS tags in ${rel}`);

    const scripts = [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.ok(scripts.length >= 1, `Expected inline script in ${rel}`);
    scripts.forEach((m, i) => {
      // Replace EJS interpolation tags inside JS with valid dummy JSON literals for syntax validation
      const sanitized = m[1].replace(/<%-[\s\S]*?%>/g, "[]").replace(/<%=[\s\S]*?%>/g, '""');
      new vm.Script(sanitized, { filename: `${rel}#script${i}` });
    });
  }
});

test("gurukulController.adminSave preserves all existing images when only text is updated", async () => {
  const origFindOne = GurukulLanding.findOne;
  const origFindOneAndUpdate = GurukulLanding.findOneAndUpdate;
  let captured = null;

  try {
    const existingDoc = gurukulController.getDefaultGurukulData("t-preserve");
    GurukulLanding.findOne = () => ({ lean: async () => existingDoc });
    GurukulLanding.findOneAndUpdate = async (filter, update) => {
      captured = update.$set;
      return update;
    };

    const req = {
      tenant: { _id: "t-preserve" },
      body: {
        heroTitleHi: "नया शीर्षक",
        heroImage: "   ",
        parichayImage: "",
        objectivesImage: "",
        donateQrImage: "",
        contactBannerImage: "",
        familyCardsJson: JSON.stringify([{ titleHi: "नया विद्यार्थी", titleEn: "Updated Student", image: "" }]),
      },
      files: {},
    };
    const res = createRes();
    await gurukulController.adminSave(req, res, (err) => {
      throw err;
    });

    assert.equal(res.redirected, "/admin/gurukul?saved=1");
    assert.equal(captured.hero.image, existingDoc.hero.image);
    assert.equal(captured.parichay.image, existingDoc.parichay.image);
    assert.equal(captured.objectives.image, existingDoc.objectives.image);
    assert.equal(captured.donate.qrImage, existingDoc.donate.qrImage);
    assert.equal(captured.contact.bannerImage, existingDoc.contact.bannerImage);
    assert.equal(captured.parivar.cards[0].image, existingDoc.parivar.cards[0].image);
  } finally {
    GurukulLanding.findOne = origFindOne;
    GurukulLanding.findOneAndUpdate = origFindOneAndUpdate;
  }
});

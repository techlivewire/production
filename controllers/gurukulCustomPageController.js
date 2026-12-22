const mongoose = require("mongoose");
const GurukulCustomPage = require("../models/GurukulCustomPage");
const GurukulLanding = require("../models/GurukulLanding");
const gurukulController = require("./gurukulController");
const { saveUploadedImage } = require("../services/mediaStorage");

// Reserved slugs that must NEVER be overridden by a custom replicated page
const RESERVED_SLUGS = new Set([
  "elibrary",
  "admin",
  "login",
  "signup",
  "logout",
  "contact",
  "privacy",
  "terms",
  "media",
  "health",
  "api",
  "uploads",
  "images",
  "css",
  "js",
  "newsletter",
  "addevent",
  "editevent",
  "deleteevent",
  "updatesitemeta",
  "updatepage",
  "updatepagestructured",
  "updatelogo",
  "updatecolcard",
  "updatecolor",
  "updatetitle",
  "updatevideo",
  "updateabout",
  "updatedeal",
  "updatetopics",
  "updatenewsletter",
  "updatecontact",
  "favicon.ico",
  "favicon.png",
  "robots.txt",
  "sitemap.xml",
]);

function cleanStr(val, maxLen = 500) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function safeSlug(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function isReservedSlug(slug) {
  return !slug || RESERVED_SLUGS.has(slug.toLowerCase());
}

function safeUrl(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  let v = value.trim();
  if (!v || v.length > 1000) return fallback;
  if (/[\u0000-\u001F\u007F"'<>\\]/.test(v)) return fallback;
  if (/^#[a-z0-9_-]+$/i.test(v)) return v;

  if (!/^https?:\/\//i.test(v) && !v.startsWith("/") && !/^[a-z][a-z0-9+.-]*:/i.test(v)) {
    v = "/" + v;
  }

  if (v.startsWith("/")) {
    if (v.startsWith("//")) return fallback;
    try {
      const normalized = new URL(v, "https://example.invalid");
      return normalized.pathname + normalized.search + normalized.hash;
    } catch {
      return fallback;
    }
  }

  try {
    const parsed = new URL(v);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fallback;
    return parsed.href;
  } catch {
    return fallback;
  }
}

function getDefaultExtraComponents() {
  return {
    impact: {
      enabled: true,
      headingHi: "प्रभाव की जानकारी",
      headingEn: "Impact Overview",
      subtitleHi: "गुरुकुल शिक्षा प्रणाली अपने कार्यों, अनुशासन, संस्कृत ज्ञान, योग, यज्ञ के चलते वर्षों से दुनिया को प्रेरित कर रही है।",
      subtitleEn: "Through discipline, Sanskrit wisdom, yoga, and yajna, the Gurukul system has inspired the world for generations.",
      goalAmountHi: "5,45,000 रुपये",
      goalAmountEn: "₹5,45,000",
      goalLabelHi: "दान का लक्ष्य",
      goalLabelEn: "Donation Goal",
      gaugePercent: 65,
      bgImage: "/images/gurukul/pages/impact-bg.jpg",
      metricsTitleHi: "आपका योगदान फ़र्क लाएगा।",
      metricsTitleEn: "Your contribution will make a difference.",
      metrics: [
        { value: "$125,000", labelHi: "Scholarship fund", labelEn: "Scholarship fund" },
        { value: "$85,000", labelHi: "After-school tutoring", labelEn: "After-school tutoring" },
        { value: "$125,000", labelHi: "School construction", labelEn: "School construction" },
        { value: "$10,000", labelHi: "School supplies", labelEn: "School supplies" },
      ],
      highlightsIntroHi: "निम्न बिंदु गुरुकुल शिक्षा प्रणाली के लिए बहुत ही महत्व प्रदान करते हैं।",
      highlightsIntroEn: "The following pillars highlight the core strength of the Gurukul education system.",
      highlights: [
        {
          textHi: "गुरुकुल शिक्षा प्रणाली संस्कृति और धर्म से प्रभावित है जो प्राचीन भारतीय समाज के लिए बहुत ही अहम तत्व है।",
          textEn: "The Gurukul system is rooted in Indian culture and dharma, a cornerstone of classical society.",
        },
        {
          textHi: "प्रोफेशनल, सोशल, धार्मिक और आध्यात्मिक शिक्षा पर फोकस करते हुए इसमें समग्र शिक्षा पर जोर दिया जाता है।",
          textEn: "Emphasizes holistic education spanning academic, social, ethical, and spiritual development.",
        },
        {
          textHi: "गुरुकुल में चुने जाने का आधार बच्चों का एटिट्यूड यानी व्यवहार और मॉरल स्ट्रेंथ यानी नैतिक मजबूती हैं जो छात्रों के आचरण में नजर आती हैं। शिक्षा पर फोकस करते हुए इसमें समग्र शिक्षा पर जोर दिया जाता है।",
          textEn: "Selection and growth center on strong character, positive attitude, and moral integrity reflected in student conduct.",
        },
        {
          textHi: "कला, साहित्य, शास्त्र और दर्शन की जानकारी के साथ छात्रों को व्यावहारिक ज्ञान भी सिखाए जाते हैं और उन्हें अलग-अलग कार्यों के लिए तैयार किया जाता है।",
          textEn: "Alongside arts, literature, scriptures, and philosophy, students gain practical life skills for diverse callings.",
        },
      ],
    },
    showcase: {
      enabled: true,
      headingHi: "साक्ष्य",
      headingEn: "Testimonials",
      items: [
        {
          quoteHi:
            '"गुरुकुल में पढ़ाई शुरू करने के बाद हमारे बच्चे में आत्मविश्वास, जिज्ञासा और दूसरों के प्रति संवेदनशीलता बढ़ी है। पढ़ना-लिखना सीखने के साथ-साथ वह अपने विचार रखना, दूसरों का सम्मान करना और जिम्मेदारी निभाना भी सीख रहा है। शिक्षकों के स्नेह और मार्गदर्शन के लिए हम आभारी हैं।"',
          quoteEn:
            '"Since joining the Gurukul, our child has grown in confidence, curiosity, and empathy. Alongside academics, he is learning to express himself, respect others, and take responsibility. We are deeply grateful for the teachers\' care and guidance."',
          image: "/images/gurukul/pages/testimonial-1.jpg",
          nameHi: "Parker G.",
          nameEn: "Parker G.",
        },
        {
          quoteHi:
            '"गुरुकुल में पढ़ाई शुरू करने के बाद हमारे बच्चे में आत्मविश्वास, जिज्ञासा और दूसरों के प्रति संवेदनशीलता बढ़ी है। पढ़ना-लिखना सीखने के साथ-साथ वह अपने विचार रखना, दूसरों का सम्मान करना और जिम्मेदारी निभाना भी सीख रहा है। शिक्षकों के स्नेह और मार्गदर्शन के लिए हम आभारी हैं।"',
          quoteEn:
            '"The disciplined yet loving atmosphere at the Gurukul has nurtured curiosity, respect, and responsibility in our child. We truly appreciate the dedication of every Acharya."',
          image: "/images/gurukul/pages/testimonial-2.jpg",
          nameHi: "Charlie M.",
          nameEn: "Charlie M.",
        },
        {
          quoteHi:
            '"गुरुकुल में पढ़ाई शुरू करने के बाद हमारे बच्चे में आत्मविश्वास, जिज्ञासा और दूसरों के प्रति संवेदनशीलता बढ़ी है। पढ़ना-लिखना सीखने के साथ-साथ वह अपने विचार रखना, दूसरों का सम्मान करना और जिम्मेदारी निभाना भी सीख रहा है। शिक्षकों के स्नेह और मार्गदर्शन के लिए हम आभारी हैं।"',
          quoteEn:
            '"From Vedic values to modern subjects, the Gurukul provides an extraordinary foundation for students to grow with confidence and purpose."',
          image: "/images/gurukul/pages/testimonial-3.jpg",
          nameHi: "Lauren A.",
          nameEn: "Lauren A.",
        },
      ],
    },
  };
}

function buildReplicatedDefaults(tenantId, liveHome) {
  const baseHome = liveHome || gurukulController.getDefaultGurukulData(tenantId);
  const extras = getDefaultExtraComponents();
  return {
    tenantId,
    title: "",
    slug: "",
    status: "published",
    showOnHome: false,
    branding: baseHome.branding || {},
    meta: baseHome.meta || {},
    hero: baseHome.hero || {},
    parichay: baseHome.parichay || {},
    parivar: baseHome.parivar || { cards: [] },
    facilities: baseHome.facilities || { cards: [] },
    vision: baseHome.vision || { cards: [] },
    objectives: baseHome.objectives || { items: [] },
    donate: baseHome.donate || { enabled: true },
    contact: baseHome.contact || {},
    impact: extras.impact,
    showcase: extras.showcase,
  };
}

function sanitizeFamilyCards(arr, existing = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 12).filter((c) => c && typeof c === "object").map((c, idx) => ({
    titleHi: cleanStr(c.titleHi, 120),
    titleEn: cleanStr(c.titleEn, 120),
    image: safeUrl(c.image, existing[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
    link: safeUrl(c.link, "#facilities"),
  }));
}

function sanitizeFacilityCards(arr, existing = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 24).filter((c) => c && typeof c === "object").map((c, idx) => ({
    titleHi: cleanStr(c.titleHi, 140),
    titleEn: cleanStr(c.titleEn, 140),
    descriptionHi: cleanStr(c.descriptionHi, 600),
    descriptionEn: cleanStr(c.descriptionEn, 600),
    image: safeUrl(c.image, existing[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
  }));
}

function sanitizeVisionCards(arr, existing = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 12).filter((c) => c && typeof c === "object").map((c, idx) => ({
    textHi: cleanStr(c.textHi, 500),
    textEn: cleanStr(c.textEn, 500),
    image: safeUrl(c.image, existing[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
  }));
}

function sanitizeObjectives(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 20).filter((c) => c && typeof c === "object").map((c) => ({
    textHi: cleanStr(c.textHi, 300),
    textEn: cleanStr(c.textEn, 300),
  })).filter((c) => c.textHi || c.textEn);
}

function sanitizeMetrics(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 8).filter((m) => m && typeof m === "object").map((m) => ({
    value: cleanStr(m.value, 60),
    labelHi: cleanStr(m.labelHi, 140),
    labelEn: cleanStr(m.labelEn, 140),
  }));
}

function sanitizeHighlights(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 8).filter((h) => h && typeof h === "object").map((h) => ({
    textHi: cleanStr(h.textHi, 400),
    textEn: cleanStr(h.textEn, 400),
  }));
}

async function getLiveHome(tenantId) {
  const doc = await GurukulLanding.findOne({ tenantId }).lean();
  return doc || gurukulController.getDefaultGurukulData(tenantId);
}

// ── Admin: List all replicated Gurukul pages ──────────────────────────────────

exports.adminList = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    const pages = await GurukulCustomPage.find({ tenantId: tid })
      .sort({ updatedAt: -1 })
      .lean();
    res.render("admin/gurukul-pages", {
      pages,
      saved: req.query.saved === "1",
      error: null,
    });
  } catch (err) {
    next(err);
  }
};

// ── Admin: New replicated Gurukul page (pre-cloned from live /) ───────────────

exports.adminNew = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    const liveHome = await getLiveHome(tid);
    const page = buildReplicatedDefaults(tid, liveHome);
    res.render("admin/gurukul-page-editor", {
      page,
      isNew: true,
      error: null,
      saved: false,
    });
  } catch (err) {
    next(err);
  }
};

// ── Admin: Edit existing replicated Gurukul page ──────────────────────────────

exports.adminEdit = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send("Invalid page ID");

    const [page, liveHome] = await Promise.all([
      GurukulCustomPage.findOne({ _id: req.params.id, tenantId: tid }).lean(),
      getLiveHome(tid),
    ]);
    if (!page) return res.status(404).send("Page not found");

    const defaults = buildReplicatedDefaults(tid, liveHome);
    const items = Array.isArray(page.showcase?.items) ? [...page.showcase.items] : [];
    while (items.length < 3) {
      items.push(defaults.showcase.items[items.length] || { quoteHi: "", quoteEn: "", image: "", nameHi: "", nameEn: "" });
    }
    page.showcase = {
      enabled: page.showcase?.enabled !== false,
      headingHi: page.showcase?.headingHi || defaults.showcase.headingHi,
      headingEn: page.showcase?.headingEn || defaults.showcase.headingEn,
      items: items.slice(0, 3),
    };
    if (!page.impact || !page.impact.headingHi) {
      page.impact = { ...defaults.impact, ...(page.impact || {}) };
    }
    // Backfill any missing / sections from liveHome for older docs
    ["branding", "meta", "hero", "parichay", "parivar", "facilities", "vision", "objectives", "donate", "contact"].forEach((k) => {
      if (!page[k] || Object.keys(page[k]).length === 0) page[k] = defaults[k];
    });

    res.render("admin/gurukul-page-editor", {
      page,
      isNew: false,
      error: null,
      saved: req.query.saved === "1",
    });
  } catch (err) {
    next(err);
  }
};

// ── Admin: Create or Update replicated Gurukul page ───────────────────────────

exports.adminSave = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");

    const id = req.params.id;
    if (id && !mongoose.isValidObjectId(id)) return res.status(400).send("Invalid page ID");

    const [liveHome, existing] = await Promise.all([
      getLiveHome(tid),
      id ? GurukulCustomPage.findOne({ _id: id, tenantId: tid }).lean() : Promise.resolve(null),
    ]);
    if (id && !existing) return res.status(404).send("Page not found");

    const defaults = buildReplicatedDefaults(tid, liveHome);
    const base = existing || defaults;
    const b = req.body || {};
    const files = req.files || {};

    const uploadedUrl = async (fieldName, submittedUrl, existingUrl) => {
      if (files[fieldName] && files[fieldName][0]) {
        return await saveUploadedImage(files[fieldName][0], tid);
      }
      const trimmed = typeof submittedUrl === "string" ? submittedUrl.trim() : "";
      return safeUrl(trimmed, existingUrl || "");
    };

    const title = cleanStr(b.title, 140);
    const slug = safeSlug(b.slug || title);

    // 3 Images with Text (साक्ष्य)
    const existingShowcase = base.showcase?.items || defaults.showcase.items;
    const showcaseItems = [];
    for (let i = 0; i < 3; i++) {
      const idx = i + 1;
      const img = await uploadedUrl(
        `showcaseImageFile${idx}`,
        b[`showcaseImage${idx}`],
        existingShowcase[i]?.image || defaults.showcase.items[i]?.image || ""
      );
      showcaseItems.push({
        quoteHi: cleanStr(b[`showcaseQuoteHi${idx}`], 800),
        quoteEn: cleanStr(b[`showcaseQuoteEn${idx}`], 800),
        image: img,
        nameHi: cleanStr(b[`showcaseNameHi${idx}`], 120),
        nameEn: cleanStr(b[`showcaseNameEn${idx}`], 120),
      });
    }

    let familyCards = base.parivar?.cards || defaults.parivar.cards;
    let facilityCards = base.facilities?.cards || defaults.facilities.cards;
    let visionCards = base.vision?.cards || defaults.vision.cards;
    let objectiveItems = base.objectives?.items || defaults.objectives.items;
    let metrics = base.impact?.metrics || defaults.impact.metrics;
    let highlights = base.impact?.highlights || defaults.impact.highlights;

    try {
      if (b.familyCardsJson) familyCards = sanitizeFamilyCards(JSON.parse(b.familyCardsJson), base.parivar?.cards);
      if (b.facilityCardsJson) facilityCards = sanitizeFacilityCards(JSON.parse(b.facilityCardsJson), base.facilities?.cards);
      if (b.visionCardsJson) visionCards = sanitizeVisionCards(JSON.parse(b.visionCardsJson), base.vision?.cards);
      if (b.objectivesJson) objectiveItems = sanitizeObjectives(JSON.parse(b.objectivesJson));
      if (b.metricsJson) metrics = sanitizeMetrics(JSON.parse(b.metricsJson));
      if (b.highlightsJson) highlights = sanitizeHighlights(JSON.parse(b.highlightsJson));
    } catch {
      return res.status(400).render("admin/gurukul-page-editor", {
        page: { ...base, _id: id, title, slug },
        isNew: !id,
        saved: false,
        error: "Invalid card JSON data. Please check your entries and try again.",
      });
    }

    const parsedGauge = Number(b.impactGaugePercent);
    const gaugePercent = Number.isFinite(parsedGauge) ? Math.max(0, Math.min(100, parsedGauge)) : (base.impact?.gaugePercent ?? 65);

    const payload = {
      tenantId: tid,
      title,
      slug,
      status: b.status === "draft" ? "draft" : "published",
      showOnHome: b.showOnHome === "on",

      branding: {
        logoImage: await uploadedUrl("logoImageFile", b.logoImage, base.branding?.logoImage || ""),
        brandNameHi: cleanStr(b.brandNameHi, 160) || base.branding?.brandNameHi || "आर्य गुरुकुल तिहाड़ ग्राम",
        brandNameEn: cleanStr(b.brandNameEn, 160) || base.branding?.brandNameEn || "Arya Gurukul Tihar Gram",
      },

      meta: {
        titleHi: cleanStr(b.metaTitleHi, 160) || base.meta?.titleHi || title,
        titleEn: cleanStr(b.metaTitleEn, 160) || base.meta?.titleEn || title,
        descriptionHi: cleanStr(b.metaDescriptionHi, 320),
        descriptionEn: cleanStr(b.metaDescriptionEn, 320),
        keywords: cleanStr(b.metaKeywords, 400),
        favicon: await uploadedUrl("faviconFile", b.metaFavicon, base.meta?.favicon || "/favicon.png"),
        ogImage: await uploadedUrl("ogImageFile", b.metaOgImage, base.meta?.ogImage || ""),
      },

      hero: {
        eyebrowHi: cleanStr(b.heroEyebrowHi, 160) || base.hero?.eyebrowHi || "",
        eyebrowEn: cleanStr(b.heroEyebrowEn, 160) || base.hero?.eyebrowEn || "",
        titleHi: cleanStr(b.heroTitleHi, 220) || base.hero?.titleHi || "",
        titleEn: cleanStr(b.heroTitleEn, 220) || base.hero?.titleEn || "",
        buttonTextHi: cleanStr(b.heroButtonTextHi, 80) || base.hero?.buttonTextHi || "और जानें",
        buttonTextEn: cleanStr(b.heroButtonTextEn, 80) || base.hero?.buttonTextEn || "Learn More",
        buttonUrl: safeUrl(b.heroButtonUrl, base.hero?.buttonUrl || "#parichay"),
        image: await uploadedUrl("heroImageFile", b.heroImage, base.hero?.image || "/images/gurukul/hero-library.jpg"),
      },

      parichay: {
        eyebrowHi: cleanStr(b.parichayEyebrowHi, 120) || base.parichay?.eyebrowHi || "परिचय",
        eyebrowEn: cleanStr(b.parichayEyebrowEn, 120) || base.parichay?.eyebrowEn || "Introduction",
        headingHi: cleanStr(b.parichayHeadingHi, 200) || base.parichay?.headingHi || "",
        headingEn: cleanStr(b.parichayHeadingEn, 200) || base.parichay?.headingEn || "",
        bodyHi: cleanStr(b.parichayBodyHi, 4000) || base.parichay?.bodyHi || "",
        bodyEn: cleanStr(b.parichayBodyEn, 4000) || base.parichay?.bodyEn || "",
        linkTextHi: cleanStr(b.parichayLinkTextHi, 80) || base.parichay?.linkTextHi || "और जानें",
        linkTextEn: cleanStr(b.parichayLinkTextEn, 80) || base.parichay?.linkTextEn || "Learn More",
        linkUrl: safeUrl(b.parichayLinkUrl, base.parichay?.linkUrl || "#parivar"),
        image: await uploadedUrl("parichayImageFile", b.parichayImage, base.parichay?.image || "/images/gurukul/parichay-group.png"),
      },

      parivar: {
        headingHi: cleanStr(b.parivarHeadingHi, 160) || base.parivar?.headingHi || "गुरुकुल परिवार",
        headingEn: cleanStr(b.parivarHeadingEn, 160) || base.parivar?.headingEn || "Gurukul Family",
        subtitleHi: cleanStr(b.parivarSubtitleHi, 400) || base.parivar?.subtitleHi || "",
        subtitleEn: cleanStr(b.parivarSubtitleEn, 400) || base.parivar?.subtitleEn || "",
        cards: familyCards,
      },

      facilities: {
        headingHi: cleanStr(b.facilitiesHeadingHi, 160) || base.facilities?.headingHi || "प्रशिक्षण और सुविधाएं",
        headingEn: cleanStr(b.facilitiesHeadingEn, 160) || base.facilities?.headingEn || "Training & Facilities",
        cards: facilityCards,
      },

      vision: {
        headingHi: cleanStr(b.visionHeadingHi, 160) || base.vision?.headingHi || "दृष्टि और लक्ष्य",
        headingEn: cleanStr(b.visionHeadingEn, 160) || base.vision?.headingEn || "Vision & Mission",
        subtitleHi: cleanStr(b.visionSubtitleHi, 400) || base.vision?.subtitleHi || "",
        subtitleEn: cleanStr(b.visionSubtitleEn, 400) || base.vision?.subtitleEn || "",
        cards: visionCards,
      },

      objectives: {
        headingHi: cleanStr(b.objectivesHeadingHi, 240) || base.objectives?.headingHi || "",
        headingEn: cleanStr(b.objectivesHeadingEn, 240) || base.objectives?.headingEn || "",
        items: objectiveItems,
        linkTextHi: cleanStr(b.objectivesLinkTextHi, 80) || base.objectives?.linkTextHi || "और जानें",
        linkTextEn: cleanStr(b.objectivesLinkTextEn, 80) || base.objectives?.linkTextEn || "Learn More",
        linkUrl: safeUrl(b.objectivesLinkUrl, base.objectives?.linkUrl || "#donate"),
        image: await uploadedUrl("objectivesImageFile", b.objectivesImage, base.objectives?.image || "/images/gurukul/objectives-dining.jpg"),
      },

      donate: {
        enabled: b.donateEnabled !== undefined ? b.donateEnabled === "on" : (base.donate?.enabled !== false),
        headingHi: cleanStr(b.donateHeadingHi, 160) || base.donate?.headingHi || "दान करें",
        headingEn: cleanStr(b.donateHeadingEn, 160) || base.donate?.headingEn || "Donate (Dan Kare)",
        subtitleHi: cleanStr(b.donateSubtitleHi, 400) || base.donate?.subtitleHi || "",
        subtitleEn: cleanStr(b.donateSubtitleEn, 400) || base.donate?.subtitleEn || "",
        accountName: cleanStr(b.donateAccountName, 200) || base.donate?.accountName || "",
        bankName: cleanStr(b.donateBankName, 160) || base.donate?.bankName || "",
        accountNumber: cleanStr(b.donateAccountNumber, 80) || base.donate?.accountNumber || "",
        ifscCode: cleanStr(b.donateIfscCode, 40) || base.donate?.ifscCode || "",
        branch: cleanStr(b.donateBranch, 200) || base.donate?.branch || "",
        upiId: cleanStr(b.donateUpiId, 120) || base.donate?.upiId || "",
        noteHi: cleanStr(b.donateNoteHi, 500) || base.donate?.noteHi || "",
        noteEn: cleanStr(b.donateNoteEn, 500) || base.donate?.noteEn || "",
        qrImage: await uploadedUrl("donateQrFile", b.donateQrImage, base.donate?.qrImage || ""),
      },

      contact: {
        headingHi: cleanStr(b.contactHeadingHi, 140) || base.contact?.headingHi || "संपर्क जानकारी",
        headingEn: cleanStr(b.contactHeadingEn, 140) || base.contact?.headingEn || "Contact Information",
        subtitleHi: cleanStr(b.contactSubtitleHi, 200) || base.contact?.subtitleHi || "",
        subtitleEn: cleanStr(b.contactSubtitleEn, 200) || base.contact?.subtitleEn || "",
        phone: cleanStr(b.contactPhone, 60) || base.contact?.phone || "",
        email: cleanStr(b.contactEmail, 200) || base.contact?.email || "",
        addressHi: cleanStr(b.contactAddressHi, 300) || base.contact?.addressHi || "",
        addressEn: cleanStr(b.contactAddressEn, 300) || base.contact?.addressEn || "",
        bannerImage: await uploadedUrl("contactBannerFile", b.contactBannerImage, base.contact?.bannerImage || "/images/gurukul/footer-bookshelf.jpg"),
      },

      // Component 1 below Donate: प्रभाव की जानकारी
      impact: {
        enabled: b.impactEnabled !== undefined ? b.impactEnabled === "on" : true,
        headingHi: cleanStr(b.impactHeadingHi, 160) || defaults.impact.headingHi,
        headingEn: cleanStr(b.impactHeadingEn, 160) || defaults.impact.headingEn,
        subtitleHi: cleanStr(b.impactSubtitleHi, 400),
        subtitleEn: cleanStr(b.impactSubtitleEn, 400),
        goalAmountHi: cleanStr(b.impactGoalAmountHi, 80),
        goalAmountEn: cleanStr(b.impactGoalAmountEn, 80),
        goalLabelHi: cleanStr(b.impactGoalLabelHi, 100),
        goalLabelEn: cleanStr(b.impactGoalLabelEn, 100),
        gaugePercent,
        bgImage: await uploadedUrl("impactBgImageFile", b.impactBgImage, base.impact?.bgImage || defaults.impact.bgImage),
        metricsTitleHi: cleanStr(b.impactMetricsTitleHi, 180),
        metricsTitleEn: cleanStr(b.impactMetricsTitleEn, 180),
        metrics,
        highlightsIntroHi: cleanStr(b.impactHighlightsIntroHi, 300),
        highlightsIntroEn: cleanStr(b.impactHighlightsIntroEn, 300),
        highlights,
      },

      // Component 2 below Donate: साक्ष्य (3 Images with Text)
      showcase: {
        enabled: b.showcaseEnabled !== undefined ? b.showcaseEnabled === "on" : true,
        headingHi: cleanStr(b.showcaseHeadingHi, 160) || "साक्ष्य",
        headingEn: cleanStr(b.showcaseHeadingEn, 160) || "Testimonials",
        items: showcaseItems,
      },
    };

    if (!title || !slug) {
      return res.status(400).render("admin/gurukul-page-editor", {
        page: { ...payload, _id: id },
        isNew: !id,
        saved: false,
        error: "Page Title and a valid URL slug (lowercase letters, numbers, hyphens) are required.",
      });
    }

    if (isReservedSlug(slug)) {
      return res.status(400).render("admin/gurukul-page-editor", {
        page: { ...payload, _id: id },
        isNew: !id,
        saved: false,
        error: `The URL slug "/${slug}" is reserved (e.g. elibrary, admin, contact, media). Please choose a different custom URL slug.`,
      });
    }

    try {
      let savedDoc;
      if (id) {
        savedDoc = await GurukulCustomPage.findOneAndUpdate(
          { _id: id, tenantId: tid },
          { $set: payload },
          { new: true, runValidators: true }
        );
      } else {
        savedDoc = await GurukulCustomPage.create(payload);
      }
      return res.redirect(`/admin/gurukul/pages/${savedDoc._id}/edit?saved=1`);
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).render("admin/gurukul-page-editor", {
          page: { ...payload, _id: id },
          isNew: !id,
          saved: false,
          error: `The URL slug "/${slug}" is already in use. Please pick another slug.`,
        });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
};

// ── Admin: Duplicate an existing replicated page ──────────────────────────────

exports.adminDuplicate = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send("Invalid page ID");

    const source = await GurukulCustomPage.findOne({ _id: req.params.id, tenantId: tid }).lean();
    if (!source) return res.status(404).send("Page not found");

    const suffix = `-copy-${Date.now().toString(36)}`;
    const baseSlug = safeSlug(source.slug).slice(0, Math.max(1, 80 - suffix.length));
    const { _id, createdAt, updatedAt, __v, ...rest } = source;

    await GurukulCustomPage.create({
      ...rest,
      tenantId: tid,
      title: cleanStr(`${source.title} – Copy`, 140),
      slug: `${baseSlug}${suffix}`,
      status: "draft",
    });

    res.redirect("/admin/gurukul/pages?saved=1");
  } catch (err) {
    next(err);
  }
};

// ── Admin: Delete a replicated page ───────────────────────────────────────────

exports.adminDelete = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send("Invalid page ID");

    await GurukulCustomPage.deleteOne({ _id: req.params.id, tenantId: tid });
    res.redirect("/admin/gurukul/pages");
  } catch (err) {
    next(err);
  }
};

// ── Public: Render replicated Gurukul page at /:slug using EXACT landing.ejs ──

exports.publicBySlug = async (req, res, next) => {
  try {
    const rawSlug = (req.params.slug || "").toLowerCase();
    if (!rawSlug || isReservedSlug(rawSlug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) {
      return next();
    }

    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return next();

    const page = await GurukulCustomPage.findOne({
      tenantId: tid,
      slug: rawSlug,
      status: "published",
    }).lean();

    if (!page) return next();

    // Merge any missing / sections from liveHome so older records also render 100% completely
    const liveHome = await getLiveHome(tid);
    const mergedGurukul = {
      ...liveHome,
      ...page,
      branding: { ...(liveHome.branding || {}), ...(page.branding || {}) },
      meta: { ...(liveHome.meta || {}), ...(page.meta || {}) },
      hero: { ...(liveHome.hero || {}), ...(page.hero || {}) },
      parichay: { ...(liveHome.parichay || {}), ...(page.parichay || {}) },
      parivar: (page.parivar && page.parivar.cards && page.parivar.cards.length) ? page.parivar : (liveHome.parivar || { cards: [] }),
      facilities: (page.facilities && page.facilities.cards && page.facilities.cards.length) ? page.facilities : (liveHome.facilities || { cards: [] }),
      vision: (page.vision && page.vision.cards && page.vision.cards.length) ? page.vision : (liveHome.vision || { cards: [] }),
      objectives: (page.objectives && page.objectives.items && page.objectives.items.length) ? page.objectives : (liveHome.objectives || { items: [] }),
      donate: { ...(liveHome.donate || {}), ...(page.donate || {}) },
      contact: { ...(liveHome.contact || {}), ...(page.contact || {}) },
    };

    const extras = getDefaultExtraComponents();
    const customPage = {
      ...page,
      impact: { ...extras.impact, ...(page.impact || {}) },
      showcase: { ...extras.showcase, ...(page.showcase || {}) },
    };

    // Render using the EXACT SAME views/gurukul/landing.ejs template & CSS as /
    res.render("gurukul/landing", {
      gurukul: mergedGurukul,
      customPage,
      isReplicatedPage: true,
      customPages: [],
    });
  } catch (err) {
    next(err);
  }
};

exports.buildReplicatedDefaults = buildReplicatedDefaults;
exports.getDefaultExtraComponents = getDefaultExtraComponents;
exports._internal = {
  RESERVED_SLUGS,
  safeSlug,
  isReservedSlug,
  safeUrl,
  sanitizeMetrics,
  sanitizeHighlights,
  sanitizeFamilyCards,
  sanitizeFacilityCards,
  sanitizeVisionCards,
  sanitizeObjectives,
};

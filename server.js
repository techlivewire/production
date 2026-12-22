process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err);
});

require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const tenantResolver = require("./middleware/tenantResolver");
const requireTenant = require("./middleware/requireTenant");
const requireAdmin = require("./middleware/requireAdmin");
const { securityHeaders, sameOriginGuard } = require("./middleware/security");

const app = express();

// ── Models ────────────────────────────────────────────────────────────────────
const Event = require("./models/Event");
const colorRepo = require("./models/color");
const titleRepo = require("./models/title");
const logoRepo = require("./models/logo");
const colCardRepo = require("./models/colCard");
const videoRepo = require("./models/video");
const aboutRepo = require("./models/about");
const Page = require("./models/Page");
const SiteContent = require("./models/SiteContent");
const ContactSubmission = require("./models/ContactSubmission");
const NewsletterSubscriber = require("./models/NewsletterSubscriber");
const siteMetaRepo = require("./models/siteMeta");
const GurukulLanding = require("./models/GurukulLanding");

// ── Config ────────────────────────────────────────────────────────────────────
const upload = require("./config/multer");
const { saveUploadedImage, serveMedia } = require("./services/mediaStorage");
const connectDb = require("./DB/DbConnect");
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

// ── Routes ────────────────────────────────────────────────────────────────────
const eLibraryRoutes = require("./routes/eLibraryRoutes");
const gurukulRoutes = require("./routes/gurukulRoutes");
const gurukulCustomPageRoutes = require("./routes/gurukulCustomPageRoutes");
const translateRoutes = require("./routes/translateRoutes");
const authRoutes = require("./routes/authRoutes");
const submissionRoutes = require("./routes/submissionRoutes");

// ── Validation helpers ────────────────────────────────────────────────────────
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
function safeHex(val, fallback) {
  return typeof val === "string" && HEX_COLOR_RE.test(val.trim()) ? val.trim() : fallback;
}
function safeHttpUrl(val, fallback = "") {
  if (typeof val !== "string" || !val.trim()) return fallback;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

// ── App settings ──────────────────────────────────────────────────────────────
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ── Security headers & body parsing ──────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));
app.use(securityHeaders);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.get("/media/:id", serveMedia);
app.use("/uploads/gurukul", express.static(path.join(__dirname, "public/images/gurukul")));
app.use(express.static("public"));

// ── Sessions ──────────────────────────────────────────────────────────────────
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGO_URI,
    collectionName: "sessions",
  }),
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  },
}));

// ── CSRF Same-Origin guard for state-changing requests ───────────────────────
app.use(sameOriginGuard);

// ── Global locals (must run before any view-rendering routes) ──────────────────
app.use((req, res, next) => {
  res.locals.currentUser = req.session.userId || null;
  res.locals.currentUserName = req.session.userName || null;
  res.locals.userRole = req.session.userRole || null;
  next();
});

// ── Tenant resolution (must run before any tenant-aware routes) ────────────────
app.use(tenantResolver);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.status(200).send("OK"));

// ── Mount routes ──────────────────────────────────────────────────────────────
app.use("/", require("./routes/siteRoutes"));
app.use(gurukulRoutes);
app.use(gurukulCustomPageRoutes.adminRouter);
app.use(translateRoutes);
app.use(require("./routes/eventRoutes"));
app.use(eLibraryRoutes);
app.use(authRoutes);
app.use(submissionRoutes);

// ── Admin Dashboard & CMS routes ─────────────────────────────────────────────

app.get("/admin", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { resolveElibraryLogo } = require("./services/siteService");
    const [events, colors, titles, rawLogo, colCard, video, about, siteContent, siteMeta, gurukulDoc] = await Promise.all([
      Event.find({ tenantId }).sort({ date: 1 }),
      colorRepo.findOne({ tenantId }),
      titleRepo.findOne({ tenantId }),
      logoRepo.findOne({ tenantId }),
      colCardRepo.findOne({ tenantId }),
      videoRepo.findOne({ tenantId }),
      aboutRepo.findOne({ tenantId }),
      SiteContent.findOne({ tenantId }),
      siteMetaRepo.findOne({ tenantId }),
      GurukulLanding.findOne({ tenantId }).select("branding").lean(),
    ]);

    const logo = resolveElibraryLogo(rawLogo, gurukulDoc?.branding || {});
    res.render("admin", { events, colors, titles, logo, colCard, video, about, siteContent, siteMeta });
  } catch (err) {
    next(err);
  }
});

app.get("/admin/submissions", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const [contactSubmissions, newsletterSubscribers] = await Promise.all([
      ContactSubmission.find({ tenantId: req.tenantId }).sort({ createdAt: -1 }).limit(100).lean(),
      NewsletterSubscriber.find({ tenantId: req.tenantId, active: true }).sort({ subscribedAt: -1 }).limit(100).lean(),
    ]);
    res.render("admin/submissions", { contactSubmissions, newsletterSubscribers });
  } catch (err) {
    next(err);
  }
});

app.get("/admin/pages", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const [privacy, terms] = await Promise.all([
      Page.findOne({ name: "privacy", tenantId }),
      Page.findOne({ name: "terms", tenantId }),
    ]);

    const pagesData = {
      privacy: privacy?.structuredContent || {},
      terms: terms?.structuredContent || {},
    };

    res.render("admin/page-editor", { pagesData });
  } catch (err) {
    next(err);
  }
});

app.get("/privacy", requireTenant, async (req, res, next) => {
  try {
    const page = await Page.findOne({ name: "privacy", tenantId: req.tenant._id });
    res.render("privacy", { pageData: page?.structuredContent || null });
  } catch (err) {
    next(err);
  }
});

app.get("/terms", requireTenant, async (req, res, next) => {
  try {
    const page = await Page.findOne({ name: "terms", tenantId: req.tenant._id });
    res.render("terms", { pageData: page?.structuredContent || null });
  } catch (err) {
    next(err);
  }
});

app.get("/contact", requireTenant, (req, res) => {
  res.render("contact", { status: req.query.status || null });
});

app.post("/updateSiteMeta", requireTenant, requireAdmin, upload.single("favicon"), async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { pageTitle } = req.body;
    const updateData = { tenantId, pageTitle };

    if (req.file) {
      updateData.favicon = await saveUploadedImage(req.file, tenantId);
    }

    await siteMetaRepo.findOneAndUpdate({ tenantId }, { $set: updateData }, { upsert: true, new: true });
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

app.post("/updatePage", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { name, content } = req.body;
    await Page.findOneAndUpdate({ name, tenantId }, { name, content, tenantId }, { upsert: true });
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

app.post("/updatePageStructured", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { name, pageTitle, lastUpdated, sections } = req.body;

    const parsedSections = [];
    if (sections && typeof sections === "object") {
      Object.values(sections).forEach((sec) => {
        if (!sec || !sec.heading) return;
        parsedSections.push({
          heading: sec.heading,
          points: Array.isArray(sec.points) ? sec.points.filter(Boolean) : [sec.points].filter(Boolean),
        });
      });
    }

    const structuredContent = { pageTitle, lastUpdated, sections: parsedSections };
    await Page.findOneAndUpdate(
      { name, tenantId },
      { name, tenantId, structuredContent },
      { upsert: true, new: true }
    );

    res.redirect("/admin/pages");
  } catch (err) {
    next(err);
  }
});

app.post("/updateLogo", requireTenant, requireAdmin, upload.single("image"), async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { logoTextTop, logoTextTopHi, logoTextBottom, logoTextBottomHi } = req.body;
    const updateData = { tenantId, logoTextTop, logoTextTopHi, logoTextBottom, logoTextBottomHi };

    if (req.file) {
      updateData.image = await saveUploadedImage(req.file, tenantId);
    }

    await logoRepo.findOneAndUpdate({ tenantId }, { $set: updateData }, { upsert: true, new: true });
    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateColCard", requireTenant, requireAdmin, upload.array("images", 20), async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { label, labelHi, heading, headingHi, description, descriptionHi } = req.body;
    const updateData = { tenantId, label, labelHi, heading, headingHi, description, descriptionHi };

    if (req.files && req.files.length > 0) {
      updateData.images = await Promise.all(req.files.map((file) => saveUploadedImage(file, tenantId)));
    }

    await colCardRepo.findOneAndUpdate({ tenantId }, { $set: updateData }, { upsert: true, new: true });
    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateColor", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const primary = safeHex(req.body.primary, "#009344");
    const secondary = safeHex(req.body.secondary, "#006635");
    const other = safeHex(req.body.other, "#f6a623");

    await colorRepo.findOneAndUpdate(
      { tenantId },
      { tenantId, primary, secondary, other },
      { upsert: true, new: true }
    );

    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateTitle", requireTenant, requireAdmin, upload.single("image"), async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { title, titleHi, subTitle, subTitleHi, heroEyebrow, heroEyebrowHi, heroUrl, heroUrlText, heroUrlTextHi } = req.body;
    const updateData = { tenantId, title, titleHi, subTitle, subTitleHi, heroEyebrow, heroEyebrowHi, heroUrl, heroUrlText, heroUrlTextHi };

    if (req.file) {
      updateData.heroImage = await saveUploadedImage(req.file, tenantId);
    }

    await titleRepo.findOneAndUpdate({ tenantId }, { $set: updateData }, { upsert: true, new: true });
    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateVideo", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const videoUrl = safeHttpUrl(req.body.videoUrl, "");
    if (!videoUrl) {
      return res.status(400).send("Invalid video URL. Only http(s) URLs are allowed.");
    }

    await videoRepo.findOneAndUpdate(
      { tenantId },
      { tenantId, videoUrl },
      { upsert: true, new: true }
    );

    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateAbout", requireTenant, requireAdmin, upload.array("images", 10), async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { title, titleHi, description, descriptionHi } = req.body;
    const updateData = { tenantId, title, titleHi, description, descriptionHi };

    if (req.files && req.files.length > 0) {
      updateData.images = await Promise.all(req.files.map((file) => saveUploadedImage(file, tenantId)));
    }

    await aboutRepo.findOneAndUpdate({ tenantId }, { $set: updateData }, { upsert: true, new: true });
    res.redirect("/elibrary");
  } catch (err) {
    next(err);
  }
});

app.post("/updateDeal", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const {
      label, labelHi, pill1, pill1Hi, pill2, pill2Hi, title, titleHi, buttonText, buttonTextHi,
      card1Heading, card1HeadingHi, card1Text, card1TextHi,
      card2Heading, card2HeadingHi, card2Text, card2TextHi,
      card3Heading, card3HeadingHi, card3Text, card3TextHi,
      card4Heading, card4HeadingHi, card4Text, card4TextHi,
    } = req.body;

    await SiteContent.findOneAndUpdate(
      { tenantId },
      {
        $set: {
          tenantId,
          "deal.label": label, "deal.labelHi": labelHi,
          "deal.pill1": pill1, "deal.pill1Hi": pill1Hi,
          "deal.pill2": pill2, "deal.pill2Hi": pill2Hi,
          "deal.title": title, "deal.titleHi": titleHi,
          "deal.buttonText": buttonText, "deal.buttonTextHi": buttonTextHi,
          "deal.card1Heading": card1Heading, "deal.card1HeadingHi": card1HeadingHi,
          "deal.card1Text": card1Text, "deal.card1TextHi": card1TextHi,
          "deal.card2Heading": card2Heading, "deal.card2HeadingHi": card2HeadingHi,
          "deal.card2Text": card2Text, "deal.card2TextHi": card2TextHi,
          "deal.card3Heading": card3Heading, "deal.card3HeadingHi": card3HeadingHi,
          "deal.card3Text": card3Text, "deal.card3TextHi": card3TextHi,
          "deal.card4Heading": card4Heading, "deal.card4HeadingHi": card4HeadingHi,
          "deal.card4Text": card4Text, "deal.card4TextHi": card4TextHi,
        },
      },
      { upsert: true, new: true }
    );
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

app.post("/updateTopics", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const {
      label, labelHi, heading, headingHi,
      topic1Heading, topic1HeadingHi, topic1Text, topic1TextHi,
      topic2Heading, topic2HeadingHi, topic2Text, topic2TextHi,
      topic3Heading, topic3HeadingHi, topic3Text, topic3TextHi,
      whyHeading, whyHeadingHi, whyText, whyTextHi, whyButton, whyButtonHi,
    } = req.body;

    await SiteContent.findOneAndUpdate(
      { tenantId },
      {
        $set: {
          tenantId,
          "topics.label": label, "topics.labelHi": labelHi,
          "topics.heading": heading, "topics.headingHi": headingHi,
          "topics.topic1Heading": topic1Heading, "topics.topic1HeadingHi": topic1HeadingHi,
          "topics.topic1Text": topic1Text, "topics.topic1TextHi": topic1TextHi,
          "topics.topic2Heading": topic2Heading, "topics.topic2HeadingHi": topic2HeadingHi,
          "topics.topic2Text": topic2Text, "topics.topic2TextHi": topic2TextHi,
          "topics.topic3Heading": topic3Heading, "topics.topic3HeadingHi": topic3HeadingHi,
          "topics.topic3Text": topic3Text, "topics.topic3TextHi": topic3TextHi,
          "topics.whyHeading": whyHeading, "topics.whyHeadingHi": whyHeadingHi,
          "topics.whyText": whyText, "topics.whyTextHi": whyTextHi,
          "topics.whyButton": whyButton, "topics.whyButtonHi": whyButtonHi,
        },
      },
      { upsert: true, new: true }
    );
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

app.post("/updateNewsletter", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { heading, headingHi, description, descriptionHi, checkboxLabel, checkboxLabelHi } = req.body;

    await SiteContent.findOneAndUpdate(
      { tenantId },
      {
        $set: {
          tenantId,
          "newsletter.heading": heading,
          "newsletter.headingHi": headingHi,
          "newsletter.description": description,
          "newsletter.descriptionHi": descriptionHi,
          "newsletter.checkboxLabel": checkboxLabel,
          "newsletter.checkboxLabelHi": checkboxLabelHi,
        },
      },
      { upsert: true, new: true }
    );
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

app.post("/updateContact", requireTenant, requireAdmin, async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;
    const { email, address, addressHi, phone } = req.body;

    await SiteContent.findOneAndUpdate(
      { tenantId },
      {
        $set: {
          tenantId,
          "contact.email": email,
          "contact.address": address,
          "contact.addressHi": addressHi,
          "contact.phone": phone,
        },
      },
      { upsert: true, new: true }
    );
    res.redirect("/admin");
  } catch (err) {
    next(err);
  }
});

// ── Global error handler ─────────────────────────────────────────────────────
// Replicated Gurukul custom-slug pages (mounted last so /elibrary and all system routes always take precedence)
app.use(gurukulCustomPageRoutes.publicRouter);

app.use((err, req, res, next) => {
  console.error("Unhandled request error:", err);
  if (err && err.name === "MulterError") {
    return res.status(400).send(`Upload error: ${err.message}`);
  }
  const status = err && Number.isInteger(err.status) ? err.status : 500;
  const message = status < 500 ? err.message : "Internal server error";
  res.status(status).send(message);
});

// Start only after MongoDB is connected. Tenant resolution and session storage
// both depend on MongoDB, so accepting requests before the connection is ready
// can produce intermittent first-request failures.
async function startServer() {
  const port = Number(process.env.PORT) || 8080;
  const sessionSecret = process.env.SESSION_SECRET;

  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must be configured with at least 32 characters.");
  }

  await connectDb();
  await NewsletterSubscriber.createIndexes();
  console.log("MongoDB connected; submission indexes verified");

  return app.listen(port, "0.0.0.0", () => {
    console.log(`Server running on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Application startup failed:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };

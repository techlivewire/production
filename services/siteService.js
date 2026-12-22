const {
  colorRepo,
  titleRepo,
  logoRepo,
  colCardRepo,
  videoRepo,
  aboutRepo,
  siteContentRepo,
  eventRepo,
  siteMetaRepo,
} = require("../repositories/siteRepository");
const GurukulLanding = require("../models/GurukulLanding");

// Centralized fallback content - previously scattered inline in server.js
const DEFAULTS = {
  colors: { primary: "#009344", secondary: "#006635", other: "#f6a623" },
  titles: {
    title: "Green Technology",
    subTitle: "",
    heroEyebrow: "INNOVATION",
    heroUrl: "#",
  },
  logo: {
    logoMark: "ॐ",
    logoTextTop: "Arya Gurukul Tihar Gram",
    logoTextTopHi: "आर्य गुरुकुल तिहाड़ ग्राम",
    logoTextBottom: "",
    logoTextBottomHi: "",
    image: "",
  },
  colCard: {
    label: "ANNOUNCEMENT",
    heading: "Upcoming Events",
    description: "Stay updated",
    images: [],
  },
  video: { videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ" },
  about: {
    title: "ABOUT US",
    description: "We are committed to innovation.",
    images: [],
  },
  siteMeta: {
    pageTitle: "Arya Gurukul Tihar Gram – eLibrary",
    favicon: "/favicon.png",
  },
};

function resolveElibraryLogo(logoDoc, gurukulBranding) {
  const gBrandEn = (gurukulBranding?.brandNameEn || "").trim() || DEFAULTS.logo.logoTextTop;
  const gBrandHi = (gurukulBranding?.brandNameHi || "").trim() || DEFAULTS.logo.logoTextTopHi;
  const gLogoImg = (gurukulBranding?.logoImage || "").trim();

  const rawTop = (logoDoc?.logoTextTop || "").trim();
  const rawTopHi = (logoDoc?.logoTextTopHi || "").trim();
  const rawBottom = (logoDoc?.logoTextBottom || "").trim();
  const rawBottomHi = (logoDoc?.logoTextBottomHi || "").trim();
  const rawImage = (logoDoc?.image || "").trim();

  // Treat unset or legacy placeholder ("Green" / "Technology") as synced to / Gurukul branding
  const isLegacyPlaceholder =
    (!rawTop && !rawBottom) ||
    (rawTop.toLowerCase() === "green" && rawBottom.toLowerCase() === "technology");

  return {
    ...(logoDoc && typeof logoDoc.toObject === "function" ? logoDoc.toObject() : logoDoc || {}),
    logoMark: logoDoc?.logoMark || "ॐ",
    image: rawImage || gLogoImg || "",
    logoTextTop: isLegacyPlaceholder ? gBrandEn : rawTop,
    logoTextTopHi: isLegacyPlaceholder ? gBrandHi : (rawTopHi || rawTop || gBrandHi),
    logoTextBottom: isLegacyPlaceholder ? "" : rawBottom,
    logoTextBottomHi: isLegacyPlaceholder ? "" : (rawBottomHi || rawBottom),
  };
}

/**
 * Assembles all data required to render the tenant's /elibrary home page.
 * Top-left logo syncs automatically with / (GurukulLanding.branding) while
 * remaining independently editable from /admin.
 */
async function getHomePageData(tenantId) {
  const [colors, titles, events, logo, colCard, video, about, siteContent, siteMeta, gurukulDoc] =
    await Promise.all([
      colorRepo.findOne(tenantId),
      titleRepo.findOne(tenantId),
      eventRepo.findAll(tenantId),
      logoRepo.findOne(tenantId),
      colCardRepo.findOne(tenantId),
      videoRepo.findOne(tenantId),
      aboutRepo.findOne(tenantId),
      siteContentRepo.findOne(tenantId),
      siteMetaRepo.findOne(tenantId),
      GurukulLanding.findOne({ tenantId }).select("branding").lean(),
    ]);

  const gurukulBranding = gurukulDoc?.branding || {};

  return {
    colors: colors || DEFAULTS.colors,
    titles: titles || DEFAULTS.titles,
    events: events || [],
    logo: resolveElibraryLogo(logo, gurukulBranding),
    gurukulBranding,
    colCard: colCard || DEFAULTS.colCard,
    video: video || DEFAULTS.video,
    about: about || DEFAULTS.about,
    siteContent: siteContent || {},
    siteMeta: siteMeta || DEFAULTS.siteMeta,
  };
}

module.exports = { getHomePageData, resolveElibraryLogo };

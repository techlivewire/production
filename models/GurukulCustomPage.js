const mongoose = require("mongoose");

const familyCardSchema = new mongoose.Schema({
  titleHi: { type: String, trim: true, default: "", maxlength: 120 },
  titleEn: { type: String, trim: true, default: "", maxlength: 120 },
  image:   { type: String, trim: true, default: "", maxlength: 1000 },
  link:    { type: String, trim: true, default: "", maxlength: 1000 },
}, { _id: true });

const facilityCardSchema = new mongoose.Schema({
  titleHi:       { type: String, trim: true, default: "", maxlength: 140 },
  titleEn:       { type: String, trim: true, default: "", maxlength: 140 },
  descriptionHi: { type: String, trim: true, default: "", maxlength: 600 },
  descriptionEn: { type: String, trim: true, default: "", maxlength: 600 },
  image:         { type: String, trim: true, default: "", maxlength: 1000 },
}, { _id: true });

const visionCardSchema = new mongoose.Schema({
  textHi: { type: String, trim: true, default: "", maxlength: 500 },
  textEn: { type: String, trim: true, default: "", maxlength: 500 },
  image:  { type: String, trim: true, default: "", maxlength: 1000 },
}, { _id: true });

const objectiveItemSchema = new mongoose.Schema({
  textHi: { type: String, trim: true, default: "", maxlength: 300 },
  textEn: { type: String, trim: true, default: "", maxlength: 300 },
}, { _id: true });

const impactMetricSchema = new mongoose.Schema({
  value:   { type: String, trim: true, default: "", maxlength: 60 },
  labelHi: { type: String, trim: true, default: "", maxlength: 140 },
  labelEn: { type: String, trim: true, default: "", maxlength: 140 },
}, { _id: true });

const impactHighlightSchema = new mongoose.Schema({
  textHi: { type: String, trim: true, default: "", maxlength: 400 },
  textEn: { type: String, trim: true, default: "", maxlength: 400 },
}, { _id: true });

// 3 Images with Text (साक्ष्य) — shown below Donate on replicated pages
const showcaseItemSchema = new mongoose.Schema({
  quoteHi: { type: String, trim: true, default: "", maxlength: 800 },
  quoteEn: { type: String, trim: true, default: "", maxlength: 800 },
  image:   { type: String, trim: true, default: "", maxlength: 1000 },
  nameHi:  { type: String, trim: true, default: "", maxlength: 120 },
  nameEn:  { type: String, trim: true, default: "", maxlength: 120 },
}, { _id: true });

const gurukulCustomPageSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 140,
  },
  slug: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 80,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  },
  status: {
    type: String,
    enum: ["draft", "published"],
    default: "published",
  },
  showOnHome: {
    type: Boolean,
    default: false,
  },

  // ── COMPLETE 1-TO-1 REPLICA OF / (GurukulLanding) ──────────────────────────
  branding: {
    logoImage:   { type: String, trim: true, default: "", maxlength: 1000 },
    brandNameHi: { type: String, trim: true, default: "आर्य गुरुकुल तिहाड़ ग्राम", maxlength: 160 },
    brandNameEn: { type: String, trim: true, default: "Arya Gurukul Tihar Gram", maxlength: 160 },
  },

  meta: {
    titleHi:       { type: String, trim: true, default: "आर्य गुरुकुल तिहाड़ ग्राम", maxlength: 160 },
    titleEn:       { type: String, trim: true, default: "Arya Gurukul Tihar Gram", maxlength: 160 },
    descriptionHi: { type: String, trim: true, default: "", maxlength: 320 },
    descriptionEn: { type: String, trim: true, default: "", maxlength: 320 },
    keywords:      { type: String, trim: true, default: "", maxlength: 400 },
    favicon:       { type: String, trim: true, default: "/favicon.png", maxlength: 1000 },
    ogImage:       { type: String, trim: true, default: "", maxlength: 1000 },
  },

  hero: {
    eyebrowHi:    { type: String, trim: true, default: "", maxlength: 160 },
    eyebrowEn:    { type: String, trim: true, default: "", maxlength: 160 },
    titleHi:      { type: String, trim: true, default: "", maxlength: 220 },
    titleEn:      { type: String, trim: true, default: "", maxlength: 220 },
    buttonTextHi: { type: String, trim: true, default: "", maxlength: 80 },
    buttonTextEn: { type: String, trim: true, default: "", maxlength: 80 },
    buttonUrl:    { type: String, trim: true, default: "#parichay", maxlength: 1000 },
    image:        { type: String, trim: true, default: "", maxlength: 1000 },
  },

  parichay: {
    eyebrowHi:    { type: String, trim: true, default: "", maxlength: 120 },
    eyebrowEn:    { type: String, trim: true, default: "", maxlength: 120 },
    headingHi:    { type: String, trim: true, default: "", maxlength: 200 },
    headingEn:    { type: String, trim: true, default: "", maxlength: 200 },
    bodyHi:       { type: String, trim: true, default: "", maxlength: 4000 },
    bodyEn:       { type: String, trim: true, default: "", maxlength: 4000 },
    linkTextHi:   { type: String, trim: true, default: "", maxlength: 80 },
    linkTextEn:   { type: String, trim: true, default: "", maxlength: 80 },
    linkUrl:      { type: String, trim: true, default: "#parivar", maxlength: 1000 },
    image:        { type: String, trim: true, default: "", maxlength: 1000 },
  },

  parivar: {
    headingHi:  { type: String, trim: true, default: "", maxlength: 160 },
    headingEn:  { type: String, trim: true, default: "", maxlength: 160 },
    subtitleHi: { type: String, trim: true, default: "", maxlength: 400 },
    subtitleEn: { type: String, trim: true, default: "", maxlength: 400 },
    cards:      { type: [familyCardSchema], default: [] },
  },

  facilities: {
    headingHi: { type: String, trim: true, default: "", maxlength: 160 },
    headingEn: { type: String, trim: true, default: "", maxlength: 160 },
    cards:     { type: [facilityCardSchema], default: [] },
  },

  vision: {
    headingHi:  { type: String, trim: true, default: "", maxlength: 160 },
    headingEn:  { type: String, trim: true, default: "", maxlength: 160 },
    subtitleHi: { type: String, trim: true, default: "", maxlength: 400 },
    subtitleEn: { type: String, trim: true, default: "", maxlength: 400 },
    cards:      { type: [visionCardSchema], default: [] },
  },

  objectives: {
    headingHi:  { type: String, trim: true, default: "", maxlength: 240 },
    headingEn:  { type: String, trim: true, default: "", maxlength: 240 },
    items:      { type: [objectiveItemSchema], default: [] },
    linkTextHi: { type: String, trim: true, default: "", maxlength: 80 },
    linkTextEn: { type: String, trim: true, default: "", maxlength: 80 },
    linkUrl:    { type: String, trim: true, default: "#donate", maxlength: 1000 },
    image:      { type: String, trim: true, default: "", maxlength: 1000 },
  },

  donate: {
    enabled:       { type: Boolean, default: true },
    headingHi:     { type: String, trim: true, default: "", maxlength: 160 },
    headingEn:     { type: String, trim: true, default: "", maxlength: 160 },
    subtitleHi:    { type: String, trim: true, default: "", maxlength: 400 },
    subtitleEn:    { type: String, trim: true, default: "", maxlength: 400 },
    accountName:   { type: String, trim: true, default: "", maxlength: 200 },
    bankName:      { type: String, trim: true, default: "", maxlength: 160 },
    accountNumber: { type: String, trim: true, default: "", maxlength: 80 },
    ifscCode:      { type: String, trim: true, default: "", maxlength: 40 },
    branch:        { type: String, trim: true, default: "", maxlength: 200 },
    upiId:         { type: String, trim: true, default: "", maxlength: 120 },
    noteHi:        { type: String, trim: true, default: "", maxlength: 500 },
    noteEn:        { type: String, trim: true, default: "", maxlength: 500 },
    qrImage:       { type: String, trim: true, default: "", maxlength: 1000 },
  },

  contact: {
    headingHi:    { type: String, trim: true, default: "", maxlength: 140 },
    headingEn:    { type: String, trim: true, default: "", maxlength: 140 },
    subtitleHi:   { type: String, trim: true, default: "", maxlength: 200 },
    subtitleEn:   { type: String, trim: true, default: "", maxlength: 200 },
    phone:        { type: String, trim: true, default: "", maxlength: 60 },
    email:        { type: String, trim: true, default: "", maxlength: 200 },
    addressHi:    { type: String, trim: true, default: "", maxlength: 300 },
    addressEn:    { type: String, trim: true, default: "", maxlength: 300 },
    bannerImage:  { type: String, trim: true, default: "", maxlength: 1000 },
  },

  // ── COMPONENT 1 BELOW DONATE: प्रभाव की जानकारी (Impact Overview) ──────────
  impact: {
    enabled:           { type: Boolean, default: true },
    headingHi:         { type: String, trim: true, default: "प्रभाव की जानकारी", maxlength: 160 },
    headingEn:         { type: String, trim: true, default: "Impact Overview", maxlength: 160 },
    subtitleHi:        { type: String, trim: true, default: "गुरुकुल शिक्षा प्रणाली अपने कार्यों, अनुशासन, संस्कृत ज्ञान, योग, यज्ञ के चलते वर्षों से दुनिया को प्रेरित कर रही है।", maxlength: 400 },
    subtitleEn:        { type: String, trim: true, default: "Through discipline, Sanskrit wisdom, yoga, and yajna, the Gurukul system has inspired the world for generations.", maxlength: 400 },
    goalAmountHi:      { type: String, trim: true, default: "5,45,000 रुपये", maxlength: 80 },
    goalAmountEn:      { type: String, trim: true, default: "₹5,45,000", maxlength: 80 },
    goalLabelHi:       { type: String, trim: true, default: "दान का लक्ष्य", maxlength: 100 },
    goalLabelEn:       { type: String, trim: true, default: "Donation Goal", maxlength: 100 },
    gaugePercent:      { type: Number, default: 65, min: 0, max: 100 },
    bgImage:           { type: String, trim: true, default: "/images/gurukul/pages/impact-bg.jpg", maxlength: 1000 },
    metricsTitleHi:    { type: String, trim: true, default: "आपका योगदान फ़र्क लाएगा।", maxlength: 180 },
    metricsTitleEn:    { type: String, trim: true, default: "Your contribution will make a difference.", maxlength: 180 },
    metrics:           { type: [impactMetricSchema], default: [] },
    highlightsIntroHi: { type: String, trim: true, default: "निम्न बिंदु गुरुकुल शिक्षा प्रणाली के लिए बहुत ही महत्व प्रदान करते हैं।", maxlength: 300 },
    highlightsIntroEn: { type: String, trim: true, default: "The following pillars highlight the core strength of the Gurukul education system.", maxlength: 300 },
    highlights:        { type: [impactHighlightSchema], default: [] },
  },

  // ── COMPONENT 2 BELOW DONATE: साक्ष्य (3 Images with Text) ──────────────────
  showcase: {
    enabled:   { type: Boolean, default: true },
    headingHi: { type: String, trim: true, default: "साक्ष्य", maxlength: 160 },
    headingEn: { type: String, trim: true, default: "Testimonials", maxlength: 160 },
    items:     { type: [showcaseItemSchema], default: [] },
  },
}, { timestamps: true });

gurukulCustomPageSchema.index({ tenantId: 1, slug: 1 }, { unique: true });

module.exports =
  mongoose.models.GurukulCustomPage ||
  mongoose.model("GurukulCustomPage", gurukulCustomPageSchema);

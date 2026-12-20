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

const gurukulLandingSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    unique: true,
    index: true,
  },

  branding: {
    logoImage:   { type: String, trim: true, default: "", maxlength: 1000 },
    brandNameHi: { type: String, trim: true, default: "आर्य गुरुकुल तिहाड़ ग्राम", maxlength: 160 },
    brandNameEn: { type: String, trim: true, default: "Arya Gurukul Tihar Gram", maxlength: 160 },
  },

  meta: {
    titleHi:       { type: String, trim: true, default: "आर्य गुरुकुल तिहाड़ ग्राम", maxlength: 160 },
    titleEn:       { type: String, trim: true, default: "Arya Gurukul Tihar Gram", maxlength: 160 },
    descriptionHi: { type: String, trim: true, default: "आर्य गुरुकुल तिहाड़ ग्राम - वैदिक एवं आधुनिक शिक्षा का केंद्र।", maxlength: 320 },
    descriptionEn: { type: String, trim: true, default: "Arya Gurukul Tihar Gram - Center for Vedic and modern education.", maxlength: 320 },
    keywords:      { type: String, trim: true, default: "Arya Gurukul, Tihar Gram, Vedic Education", maxlength: 400 },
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
}, { timestamps: true });

module.exports = mongoose.models.GurukulLanding || mongoose.model("GurukulLanding", gurukulLandingSchema);

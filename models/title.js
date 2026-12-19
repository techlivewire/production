const mongoose = require("mongoose");

const titleSchema = new mongoose.Schema({
  title: String,
  titleHi: String,
  subTitle: String,
  subTitleHi: String,
  heroEyebrow: String,
  heroEyebrowHi: String,
  heroUrl: String,
  heroUrlText: String,
  heroUrlTextHi: String,
  heroImage: String,

  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    index: true,
  },
});

module.exports = mongoose.models.Title || mongoose.model("Title", titleSchema);

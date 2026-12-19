const mongoose = require("mongoose");

const aboutSchema = new mongoose.Schema({
  title: String,
  titleHi: String,
  description: String,
  descriptionHi: String,
  images: [String],

  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    index: true,
  },
});

module.exports = mongoose.models.About || mongoose.model("About", aboutSchema);

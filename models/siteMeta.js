const mongoose = require("mongoose");

const siteMetaSchema = new mongoose.Schema({
  favicon: String,
  pageTitle: String,

  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true, index: true,
  },
});

module.exports = mongoose.model("SiteMeta", siteMetaSchema);
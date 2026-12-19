const mongoose = require("mongoose");

const logoSchema = new mongoose.Schema({
  image: String,
  logoTextTop: String,
  logoTextTopHi: String,
  logoTextBottom: String,
  logoTextBottomHi: String,

  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    index: true,
  },
});

module.exports = mongoose.models.Logo || mongoose.model("Logo", logoSchema);

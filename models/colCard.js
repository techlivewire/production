const mongoose = require("mongoose");

const colCardSchema = new mongoose.Schema({
  label: String,
  labelHi: String,
  heading: String,
  headingHi: String,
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

module.exports = mongoose.models.ColCard || mongoose.model("ColCard", colCardSchema);

const mongoose = require("mongoose");

const uploadedMediaSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      index: true,
    },
    originalName: { type: String, default: "" },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.UploadedMedia ||
  mongoose.model("UploadedMedia", uploadedMediaSchema);

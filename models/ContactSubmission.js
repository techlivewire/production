const mongoose = require("mongoose");

const contactSubmissionSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
    index: true,
  },
  enquiryType: { type: String, required: true, trim: true, maxlength: 80 },
  company: { type: String, required: true, trim: true, maxlength: 160 },
  website: { type: String, required: true, trim: true, maxlength: 500 },
  linkedin: { type: String, trim: true, maxlength: 500, default: "" },
  pitchSlot: { type: String, enum: ["Yes", "No"], default: "No" },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, trim: true, maxlength: 40 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
  preferredContactMethod: { type: String, enum: ["phone", "email"], required: true },
  consent: { type: Boolean, required: true, validate: value => value === true },
  status: { type: String, enum: ["new", "contacted", "closed"], default: "new" },
}, { timestamps: true });

module.exports = mongoose.models.ContactSubmission || mongoose.model("ContactSubmission", contactSubmissionSchema);

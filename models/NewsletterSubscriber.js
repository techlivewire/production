const mongoose = require("mongoose");

const newsletterSubscriberSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
  },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  consent: { type: Boolean, required: true, validate: value => value === true },
  active: { type: Boolean, default: true },
  subscribedAt: { type: Date, default: Date.now },
}, { timestamps: true });

newsletterSubscriberSchema.index({ tenantId: 1, email: 1 }, { unique: true });

module.exports = mongoose.models.NewsletterSubscriber || mongoose.model("NewsletterSubscriber", newsletterSubscriberSchema);

const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema({
  title: { type: String, trim: true, default: '', maxlength: 160 },
  description: { type: String, trim: true, default: '', maxlength: 600 },
  image: { type: String, trim: true, default: '', maxlength: 1000 },
  link: { type: String, trim: true, default: '/elibrary/search', maxlength: 1000 },
  label: { type: String, trim: true, default: '', maxlength: 80 }
}, { _id: true });

const sectionSchema = new mongoose.Schema({
  type: { type: String, enum: ['intro', 'categories', 'featured', 'custom', 'cta'], default: 'custom' },
  key: { type: String, trim: true, default: '', maxlength: 80 },
  eyebrow: { type: String, trim: true, default: '', maxlength: 120 },
  heading: { type: String, trim: true, default: '', maxlength: 200 },
  description: { type: String, trim: true, default: '', maxlength: 1200 },
  image: { type: String, trim: true, default: '', maxlength: 1000 },
  buttonText: { type: String, trim: true, default: '', maxlength: 100 },
  buttonUrl: { type: String, trim: true, default: '', maxlength: 1000 },
  cards: { type: [cardSchema], default: [] },
  visible: { type: Boolean, default: true }
}, { _id: true });

const eLibraryPageSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
  isHome: { type: Boolean, default: false },
  hero: {
    eyebrow: { type: String, trim: true, default: '', maxlength: 120 },
    title: { type: String, trim: true, default: '', maxlength: 200 },
    subtitle: { type: String, trim: true, default: '', maxlength: 600 },
    image: { type: String, trim: true, default: '', maxlength: 1000 },
    buttonText: { type: String, trim: true, default: 'पुस्तकें खोजें', maxlength: 100 },
    buttonUrl: { type: String, trim: true, default: '/elibrary/search', maxlength: 1000 }
  },
  sections: { type: [sectionSchema], default: [] },
  seo: {
    title: { type: String, trim: true, default: '', maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 320 }
  }
}, { timestamps: true });

eLibraryPageSchema.index({ tenantId: 1, slug: 1 }, { unique: true });
eLibraryPageSchema.index({ tenantId: 1, isHome: 1 });

module.exports = mongoose.models.ELibraryPage || mongoose.model('ELibraryPage', eLibraryPageSchema);

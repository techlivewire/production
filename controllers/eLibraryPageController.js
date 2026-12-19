const mongoose = require('mongoose');
const ELibraryPage = require('../models/ELibraryPage');
const ELibraryItem = require('../models/eLibraryModel');

const ALLOWED_SECTION_TYPES = new Set(['intro', 'categories', 'featured', 'custom', 'cta']);

const DEFAULT_SECTIONS = [
  { type: 'intro', key: 'intro', eyebrow: 'हमारी eLibrary', heading: 'ज्ञान की परंपरा, अब एक ही स्थान पर', description: 'भारतीय ज्ञान, वैदिक साहित्य, आध्यात्मिक विचारों और शैक्षिक संसाधनों को खोजें और पढ़ें।', image: '', buttonText: 'पुस्तकालय के बारे में', buttonUrl: '/elibrary/search', cards: [], visible: true },
  { type: 'categories', key: 'categories', eyebrow: 'संग्रह खोजें', heading: 'ज्ञान के विविध विषय', description: 'अपनी रुचि और आवश्यकता के अनुसार अध्ययन सामग्री खोजें।', cards: [
    { title: 'वैदिक एवं आध्यात्मिक साहित्य', description: 'वेद, दर्शन, संस्कृत और आध्यात्मिक विषयों से संबंधित सामग्री।', image: '', link: '/elibrary/search?libraryType=spiritual', label: '' },
    { title: 'शैक्षिक एवं सामान्य पुस्तकें', description: 'अध्ययन, शोध और सामान्य ज्ञान के लिए उपयोगी संसाधन।', image: '', link: '/elibrary/search?libraryType=basic', label: '' },
    { title: 'लोकप्रिय पुस्तकें', description: 'पाठकों के लिए चुनी गई उपयोगी अध्ययन सामग्री।', image: '', link: '/elibrary/search?sort=featured', label: '' }
  ], visible: true },
  { type: 'featured', key: 'featured', eyebrow: 'चयनित संग्रह', heading: 'विशेष पुस्तकें', description: 'eLibrary में उपलब्ध चयनित पुस्तकों और संसाधनों को देखें।', cards: [], buttonText: 'सभी पुस्तकें देखें', buttonUrl: '/elibrary/search', visible: true },
  { type: 'cta', key: 'cta', eyebrow: 'अध्ययन की शुरुआत करें', heading: 'ज्ञान की खोज आज से शुरू करें', description: 'अपने विषय से संबंधित पुस्तकें और अध्ययन सामग्री खोजें।', buttonText: 'eLibrary खोलें', buttonUrl: '/elibrary/search', cards: [], visible: true }
];

function cleanStr(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function tenantId(req) {
  return req.tenant?._id || req.tenantId || null;
}

/**
 * Validates and normalizes URLs for links and images.
 * - Allows safe http(s) URLs, site-relative paths (/...), and hash anchors (#...).
 * - Auto-normalizes bare relative paths like "uploads/pic.jpg" to "/uploads/pic.jpg".
 * - Rejects dangerous schemes (javascript:, data:, vbscript:) and quote/control characters.
 */
function safeUrl(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  let v = value.trim();
  if (!v) return fallback;
  if (v.length > 1000) return fallback;
  if (/[\u0000-\u001F\u007F"'<>\\]/.test(v)) return fallback;

  // Fragment anchor
  if (/^#[a-z0-9_-]+$/i.test(v)) return v;

  // Auto-normalize common bare relative paths like "uploads/a.jpg" or "elibrary/search"
  if (!/^https?:\/\//i.test(v) && !v.startsWith('/') && !/^[a-z][a-z0-9+.-]*:/i.test(v)) {
    v = '/' + v;
  }

  // Site-relative path (block protocol-relative //evil.com)
  if (v.startsWith('/')) {
    if (v.startsWith('//')) return fallback;
    try {
      const normalized = new URL(v, 'https://example.invalid');
      return normalized.pathname + normalized.search + normalized.hash;
    } catch {
      return fallback;
    }
  }

  // Absolute HTTP(S) URL
  try {
    const parsed = new URL(v);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fallback;
    return parsed.href;
  } catch {
    return fallback;
  }
}

function sanitizeCard(card) {
  if (!card || typeof card !== 'object' || Array.isArray(card)) return null;
  return {
    title: cleanStr(card.title, 160),
    description: cleanStr(card.description, 600),
    image: safeUrl(card.image, ''),
    link: safeUrl(card.link, '/elibrary/search'),
    label: cleanStr(card.label, 80)
  };
}

function sanitizeSections(rawSections) {
  if (!Array.isArray(rawSections)) return null;
  if (rawSections.length > 30) return null;

  const cleaned = [];
  for (let i = 0; i < rawSections.length; i++) {
    const section = rawSections[i];
    if (!section || typeof section !== 'object' || Array.isArray(section)) {
      return null;
    }
    const rawType = typeof section.type === 'string' ? section.type.trim() : 'custom';
    const type = ALLOWED_SECTION_TYPES.has(rawType) ? rawType : 'custom';

    const rawCards = Array.isArray(section.cards) ? section.cards.slice(0, 30) : [];
    const cards = rawCards.map(sanitizeCard).filter(Boolean);

    cleaned.push({
      type,
      key: cleanStr(section.key, 80) || `section-${i + 1}`,
      eyebrow: cleanStr(section.eyebrow, 120),
      heading: cleanStr(section.heading, 200),
      description: cleanStr(section.description, 1200),
      image: safeUrl(section.image, ''),
      buttonText: cleanStr(section.buttonText, 100),
      buttonUrl: safeUrl(section.buttonUrl, ''),
      cards,
      visible: section.visible !== false
    });
  }
  return cleaned;
}

function defaultPage(tid) {
  return {
    tenantId: tid,
    title: 'मुख्य eLibrary',
    slug: 'home',
    status: 'published',
    isHome: true,
    hero: {
      eyebrow: 'आर्य गुरुकुल eLibrary',
      title: 'जहाँ ज्ञान की परंपरा से मिलता है नया दृष्टिकोण',
      subtitle: 'वैदिक साहित्य, आध्यात्मिक ज्ञान और शैक्षिक संसाधनों का डिजिटल संग्रह।',
      image: '',
      buttonText: 'पुस्तकें खोजें',
      buttonUrl: '/elibrary/search'
    },
    sections: DEFAULT_SECTIONS,
    seo: {
      title: 'आर्य गुरुकुल eLibrary',
      description: 'वैदिक, आध्यात्मिक और शैक्षिक पुस्तकों का डिजिटल पुस्तकालय।'
    }
  };
}

function newPageTemplate(tid) {
  return {
    tenantId: tid,
    title: '',
    slug: '',
    status: 'draft',
    isHome: false,
    hero: {
      eyebrow: 'आर्य गुरुकुल eLibrary',
      title: '',
      subtitle: '',
      image: '',
      buttonText: 'पुस्तकें खोजें',
      buttonUrl: '/elibrary/search'
    },
    sections: JSON.parse(JSON.stringify(DEFAULT_SECTIONS)),
    seo: {
      title: '',
      description: ''
    }
  };
}

function renderEditorWithError(res, statusCode, { id, payload, rawSections, error }) {
  return res.status(statusCode).render('elibrary/admin/page-editor', {
    page: {
      _id: id || undefined,
      ...payload,
      sections: Array.isArray(rawSections) ? rawSections : payload.sections
    },
    isNew: !id,
    error,
    defaultSections: DEFAULT_SECTIONS
  });
}

exports.publicHome = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    let page = await ELibraryPage.findOne({ tenantId: tid, isHome: true, status: 'published' }).lean();
    if (!page) {
      const initial = defaultPage(tid);
      try { await ELibraryPage.create(initial); } catch (e) { if (e.code !== 11000) throw e; }
      page = await ELibraryPage.findOne({ tenantId: tid, isHome: true, status: 'published' }).lean();
    }
    if (!page) return res.status(404).send('यह eLibrary पृष्ठ उपलब्ध नहीं है।');
    const featuredItems = await ELibraryItem.find({ isFeatured: true }).sort({ createdAt: -1 }).limit(4).lean();
    res.render('elibrary/landing', { page, pageTitle: page.seo?.title || page.title, featuredItems });
  } catch (err) { next(err); }
};

exports.publicBySlug = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    const slug = safeSlug(req.params.slug);
    if (!slug) return res.status(404).send('यह eLibrary पृष्ठ उपलब्ध नहीं है।');
    const page = await ELibraryPage.findOne({ tenantId: tid, slug, status: 'published' }).lean();
    if (!page) return res.status(404).send('यह eLibrary पृष्ठ उपलब्ध नहीं है।');
    const featuredItems = await ELibraryItem.find({ isFeatured: true }).sort({ createdAt: -1 }).limit(4).lean();
    res.render('elibrary/landing', { page, pageTitle: page.seo?.title || page.title, featuredItems });
  } catch (err) { next(err); }
};

exports.adminList = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    const exists = await ELibraryPage.exists({ tenantId: tid, isHome: true });
    if (!exists) { try { await ELibraryPage.create(defaultPage(tid)); } catch (e) { if (e.code !== 11000) throw e; } }
    const pages = await ELibraryPage.find({ tenantId: tid }).sort({ isHome: -1, updatedAt: -1 }).lean();
    res.render('elibrary/admin/pages', { pages, error: null });
  } catch (err) { next(err); }
};

exports.adminNew = (req, res) => {
  const tid = tenantId(req);
  if (!tid) return res.status(404).render('tenant-not-found');
  res.render('elibrary/admin/page-editor', {
    page: newPageTemplate(tid),
    isNew: true,
    error: null,
    defaultSections: DEFAULT_SECTIONS
  });
};

exports.adminEdit = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send('Invalid page ID');
    const page = await ELibraryPage.findOne({ _id: req.params.id, tenantId: tid }).lean();
    if (!page) return res.status(404).send('Page not found');
    res.render('elibrary/admin/page-editor', { page, isNew: false, error: null, defaultSections: DEFAULT_SECTIONS });
  } catch (err) { next(err); }
};

exports.adminSave = async (req, res, next) => {
  const tid = tenantId(req);
  if (!tid) return res.status(404).render('tenant-not-found');

  const id = req.params.id;
  if (id && !mongoose.isValidObjectId(id)) {
    return res.status(400).send('Invalid page ID');
  }

  const title = cleanStr(req.body.title, 120);
  const slug = safeSlug(req.body.slug || title);
  const hero = {
    eyebrow: cleanStr(req.body.heroEyebrow, 120),
    title: cleanStr(req.body.heroTitle, 200),
    subtitle: cleanStr(req.body.heroSubtitle, 600),
    image: safeUrl(req.body.heroImage, ''),
    buttonText: cleanStr(req.body.heroButtonText, 100),
    buttonUrl: safeUrl(req.body.heroButtonUrl, '/elibrary/search')
  };
  const payload = {
    tenantId: tid,
    title,
    slug,
    status: req.body.status === 'published' ? 'published' : 'draft',
    isHome: req.body.isHome === 'on',
    hero,
    sections: [],
    seo: {
      title: cleanStr(req.body.seoTitle, 160),
      description: cleanStr(req.body.seoDescription, 320)
    }
  };

  let parsedRawSections;
  try {
    parsedRawSections = JSON.parse(req.body.sectionsJson || '[]');
  } catch (_) {
    return renderEditorWithError(res, 400, {
      id,
      payload,
      rawSections: [],
      error: 'Sections JSON अमान्य है। कृपया JSON ठीक करें।'
    });
  }

  const sanitizedSections = sanitizeSections(parsedRawSections);
  if (!sanitizedSections) {
    return renderEditorWithError(res, 400, {
      id,
      payload,
      rawSections: Array.isArray(parsedRawSections) ? parsedRawSections : [],
      error: 'Sections की सूची अमान्य है या 30 sections से अधिक है।'
    });
  }
  payload.sections = sanitizedSections;

  if (!title || !slug) {
    return renderEditorWithError(res, 400, {
      id,
      payload,
      error: 'पृष्ठ का नाम और मान्य URL (अंग्रेज़ी अक्षर, अंक, hyphen) आवश्यक हैं।'
    });
  }

  if (payload.isHome && payload.status !== 'published') {
    return renderEditorWithError(res, 400, {
      id,
      payload,
      error: 'मुख्य eLibrary landing page को Published रखना आवश्यक है।'
    });
  }

  try {
    if (id) {
      const existingPage = await ELibraryPage.findOne({ _id: id, tenantId: tid }).select('isHome hero.image').lean();
      if (!existingPage) return res.status(404).send('Page not found');
      if (!payload.hero.image && existingPage.hero?.image) {
        payload.hero.image = existingPage.hero.image;
      }
      if (existingPage.isHome && !payload.isHome) {
        return renderEditorWithError(res, 400, {
          id,
          payload: { ...payload, isHome: true },
          error: 'पहले किसी दूसरे प्रकाशित पृष्ठ को मुख्य landing page बनाएं, फिर इस पृष्ठ को बदलें।'
        });
      }
    }

    let saved;
    if (id) {
      saved = await ELibraryPage.findOneAndUpdate(
        { _id: id, tenantId: tid },
        { $set: payload },
        { new: true, runValidators: true }
      );
      if (!saved) return res.status(404).send('Page not found');
    } else {
      saved = await ELibraryPage.create(payload);
    }

    // Change the home-page pointer only after the save succeeds.
    if (saved.isHome) {
      await ELibraryPage.updateMany({ tenantId: tid, _id: { $ne: saved._id } }, { $set: { isHome: false } });
    }
    res.redirect('/admin/elibrary/pages');
  } catch (err) {
    if (err && err.code === 11000) {
      return renderEditorWithError(res, 409, {
        id,
        payload,
        error: 'यह URL slug पहले से उपयोग में है। कृपया दूसरा URL slug चुनें।'
      });
    }
    next(err);
  }
};

exports.adminDuplicate = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send('Invalid page ID');
    const source = await ELibraryPage.findOne({ _id: req.params.id, tenantId: tid }).lean();
    if (!source) return res.status(404).send('Page not found');

    const suffix = `-copy-${Date.now().toString(36)}`;
    const baseSlug = safeSlug(source.slug).slice(0, Math.max(1, 80 - suffix.length));
    const titleSuffix = ' – Copy';
    const baseTitle = cleanStr(source.title, 120 - titleSuffix.length);

    const copy = {
      tenantId: tid,
      title: `${baseTitle}${titleSuffix}`,
      slug: `${baseSlug}${suffix}`,
      isHome: false,
      status: 'draft',
      hero: source.hero || {},
      sections: sanitizeSections(source.sections || []) || [],
      seo: source.seo || {}
    };
    await ELibraryPage.create(copy);
    res.redirect('/admin/elibrary/pages');
  } catch (err) { next(err); }
};

exports.adminDelete = async (req, res, next) => {
  try {
    const tid = tenantId(req);
    if (!tid) return res.status(404).render('tenant-not-found');
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).send('Invalid page ID');
    const page = await ELibraryPage.findOne({ _id: req.params.id, tenantId: tid });
    if (!page) return res.status(404).send('Page not found');
    if (page.isHome) return res.status(400).send('मुख्य eLibrary पृष्ठ हटाया नहीं जा सकता।');
    await page.deleteOne();
    res.redirect('/admin/elibrary/pages');
  } catch (err) { next(err); }
};

exports.DEFAULT_SECTIONS = DEFAULT_SECTIONS;
exports._internal = { safeUrl, safeSlug, sanitizeSections, sanitizeCard };

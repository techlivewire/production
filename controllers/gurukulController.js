const GurukulLanding = require("../models/GurukulLanding");
const GurukulCustomPage = require("../models/GurukulCustomPage");
const { saveUploadedImage } = require("../services/mediaStorage");

function cleanStr(val, maxLen = 500) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function safeUrl(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  let v = value.trim();
  if (!v || v.length > 1000) return fallback;
  if (/[\u0000-\u001F\u007F"'<>\\]/.test(v)) return fallback;
  if (/^#[a-z0-9_-]+$/i.test(v)) return v;

  if (!/^https?:\/\//i.test(v) && !v.startsWith("/") && !/^[a-z][a-z0-9+.-]*:/i.test(v)) {
    v = "/" + v;
  }

  if (v.startsWith("/")) {
    if (v.startsWith("//")) return fallback;
    try {
      const normalized = new URL(v, "https://example.invalid");
      return normalized.pathname + normalized.search + normalized.hash;
    } catch {
      return fallback;
    }
  }

  try {
    const parsed = new URL(v);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fallback;
    return parsed.href;
  } catch {
    return fallback;
  }
}

function getDefaultGurukulData(tenantId) {
  return {
    tenantId,

    branding: {
      logoImage: "",
      brandNameHi: "आर्य गुरुकुल तिहाड़ ग्राम",
      brandNameEn: "Arya Gurukul Tihar Gram",
    },
    meta: {
      titleHi: "आर्य गुरुकुल तिहाड़ ग्राम",
      titleEn: "Arya Gurukul Tihar Gram",
      descriptionHi: "आर्य गुरुकुल तिहाड़ ग्राम - वैदिक संस्कार एवं आधुनिक शिक्षा का प्रमुख केंद्र।",
      descriptionEn: "Arya Gurukul Tihar Gram - Center for Vedic values and modern education.",
      keywords: "Arya Gurukul, Tihar Gram, Vedic Education, Gurukul New Delhi",
      favicon: "/favicon.png",
      ogImage: "/images/gurukul/hero-library.jpg",
    },

    hero: {
      eyebrowHi: "आर्य गुरुकुल तिहाड़ ग्राम",
      eyebrowEn: "Arya Gurukul Tihar Gram",
      titleHi: "जहाँ ज्ञान, प्रज्ञा से मिलता है",
      titleEn: "Where Knowledge Meets Wisdom",
      buttonTextHi: "और जानें",
      buttonTextEn: "Learn More",
      buttonUrl: "#parichay",
      image: "/images/gurukul/hero-library.jpg",
    },
    parichay: {
      eyebrowHi: "परिचय",
      eyebrowEn: "Introduction",
      headingHi: "आर्य गुरुकुल तिहाड़ ग्राम",
      headingEn: "Arya Gurukul Tihar Gram",
      bodyHi:
        "गुरुकुल का यह स्थान वर्ष 1953 में श्री मालीकराम श्रीराम जी नरेला निवासी ने आर्य समाज की गतिविधियों हेतु दान स्वरूप दिया था। जिसे श्री परमानंद आर्य जी के तीन सुपुत्र श्री सहदेवराज आर्य, श्री कृष्ण आर्य, श्री सुदर्शन कुमार आर्य एवं अन्य साथी श्री जैसाराम जी, श्री मिलावराम जी, श्री रोशन लाल जी आदि ने अनेक बाधाएं आने पर भी अपनी पूर्ण क्षमता से वैदिक संस्कारों एवं सादगी से बचाया और समय समय पर कार्यक्रम कर वैदिक धर्म का प्रचार भी किया। दिल्ली के गांव का परिपेक्ष होने पर और गांव के लोगों की आध्यात्मिक रुचि न होने एवं बाहरी रोड से इस स्थान का काफी अंदर होना साथ ही साथ संकरा रास्ता होने पर भी एक मुख्य कारण था जिसकी वजह से अधिक संख्या कभी भी न हो पाई। समय के साथ आर्य समाज से जुड़े साथी उन्नति कर अन्य-अन्य स्थानों पर स्थानांतरित हो गए। अंत में तीन भाइयों ने ही केवल इस स्थान की पवित्रता को बचाए रखने का पूर्ण प्रयास किया।",
      bodyEn:
        "This sacred site of the Gurukul was donated in 1953 by Shri Malikram Shriram Ji, a resident of Narela, for the activities of Arya Samaj. Despite numerous obstacles, Shri Parmanand Arya Ji's three sons—Shri Sahdevraj Arya, Shri Krishna Arya, and Shri Sudarshan Kumar Arya—along with companions Shri Jaisaram Ji, Shri Milavram Ji, and Shri Roshan Lal Ji preserved it with Vedic values and simplicity, organizing programs to spread Vedic dharma. Situated deep inside a Delhi village with narrow approach roads and limited local spiritual engagement at the time, attendance remained modest. Over the years, as many associates progressed and relocated elsewhere, the three brothers continued steadfastly to safeguard the sanctity of this institution.",
      linkTextHi: "और जानें",
      linkTextEn: "Learn More",
      linkUrl: "#parivar",
      image: "/images/gurukul/parichay-group.png",
    },
    parivar: {
      headingHi: "गुरुकुल परिवार",
      headingEn: "Gurukul Family",
      subtitleHi: "गुरुकुल को अपने हर उस पहलू पर गर्व है, जो मिलकर उसे संपूर्ण बनाता है।",
      subtitleEn: "The Gurukul takes pride in every pillar that comes together to make it complete.",
      cards: [
        {
          titleHi: "विद्यार्थी",
          titleEn: "Students (Vidyarthi)",
          image: "/images/gurukul/parivar-vidyarthi.png",
          link: "#facilities",
        },
        {
          titleHi: "अध्यापक",
          titleEn: "Teachers (Adhyapak)",
          image: "/images/gurukul/parivar-adhyapak.png",
          link: "#facilities",
        },
        {
          titleHi: "ब्रह्मचर्य",
          titleEn: "Brahmacharya",
          image: "/images/gurukul/parivar-brahmacharya.png",
          link: "#facilities",
        },
      ],
    },
    facilities: {
      headingHi: "प्रशिक्षण और सुविधाएं",
      headingEn: "Training & Facilities",
      cards: [
        {
          titleHi: "नि:शुल्क शिक्षा",
          titleEn: "Free Education",
          descriptionHi: "आर्य गुरुकुल तिहाड़ ग्राम में बच्चों को नि:शुल्क शिक्षा प्रदान की जाती है और बच्चों को संस्कारवान बनाया जाता है।",
          descriptionEn: "Free education is provided to children at Arya Gurukul Tihar Gram, nurturing strong moral values and character.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "यज्ञ प्रशिक्षण",
          titleEn: "Yagya Training",
          descriptionHi: "यज्ञ संसार का सर्वश्रेष्ठ कर्म है। प्रतिदिन प्रात: बच्चों को यज्ञ का प्रशिक्षण दिया जाता है। यज्ञ में वेद के पवित्र मन्त्रों की आहुति दी जाती है।",
          descriptionEn: "Yagya is regarded as the noblest deed. Every morning children receive Yagya training and offer oblations with sacred Vedic mantras.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "योग प्रशिक्षण",
          titleEn: "Yoga Training",
          descriptionHi: "योग जीवन का आधार है। बच्चों के स्वास्थ्य के लिए प्रतिदिन ब्रह्ममुहूर्त में योग कराया जाता है जिससे बच्चों का स्वास्थ्य उत्तम रहता है।",
          descriptionEn: "Yoga is the foundation of a healthy life. Children practice yoga daily during Brahmamuhurta to build physical and mental vitality.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "उत्तम भोजन",
          titleEn: "Nutritious Sattvic Meals",
          descriptionHi: "शुद्ध शाकाहारी भोजन संतुलित होता है जिससे शांति, शीतलता, खुशी और मानसिक स्पष्टता महसूस होती है।",
          descriptionEn: "Pure, balanced vegetarian meals are served daily, promoting peace, calmness, joy, and mental clarity.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "चिकित्सा की सुविधा",
          titleEn: "Medical Care",
          descriptionHi: "आर्य गुरुकुल में बच्चों को चिकित्सा की सुविधा भी प्रदान की जाती है और समय समय पर बच्चों का चेकअप कराया जाता है।",
          descriptionEn: "Medical care facilities are provided to all students along with regular health checkups.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "रहने की उत्तम व्यवस्था",
          titleEn: "Quality Residential Living",
          descriptionHi: "गुरुकुल में बच्चों के रहने के लिए सुन्दर भवन का निर्माण किया गया है। प्रत्येक बच्चे के लिए अलग अलग बैड की व्यवस्था की गयी है।",
          descriptionEn: "A clean, well-built residential hostel houses the students, with an individual bed arranged for every child.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "कंप्यूटर लाइब्रेरी",
          titleEn: "Computer Library",
          descriptionHi: "बच्चों को आधुनिकता से जोड़ने के लिए कंप्यूटर प्रशिक्षण भी कराया जाता है। गुरुकुल में कंप्यूटर की लाइब्रेरी बनाई गयी है।",
          descriptionEn: "To connect students with modern skills, computer training is provided through a dedicated computer library at the Gurukul.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          titleHi: "संगीत प्रशिक्षण",
          titleEn: "Music Training",
          descriptionHi: "बच्चों को गुरुकुल में संगीत की शिक्षा भी दी जाती है जिसमें हारमोनियम, तबला, ढोलक इत्यादि संगीत के साधन सिखाए जाते हैं।",
          descriptionEn: "Students also receive classical and devotional music instruction including harmonium, tabla, and dholak.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
      ],
    },
    vision: {
      headingHi: "दृष्टि और लक्ष्य",
      headingEn: "Vision & Mission",
      subtitleHi: "गुरुकुल शिक्षा प्रणाली कई उद्देश्य पर आधारित थी।",
      subtitleEn: "The Gurukul system of education was built upon several enduring purposes.",
      cards: [
        {
          textHi: "यहाँ का मुख्य उद्देश्य ज्ञान विकसित करना और शिक्षा पर अत्यधिक ध्यान केंद्रित करना होता है।",
          textEn: "The primary aim is to cultivate deep knowledge and maintain unwavering focus on education.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          textHi: "सामाजिक मानकों के बावजूद हर छात्र के साथ समान व्यवहार किया जाता है।",
          textEn: "Regardless of social background, every student is treated with complete equality.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          textHi: "इस शिक्षा प्रणाली से मिले निर्देश छात्रों को उच्च जीवन और उद्देश्य बनाने में मदद करते थे।",
          textEn: "Guidance from this system helps students build a noble life with clear purpose.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
        {
          textHi: "इस तरह से छात्र को जीवन के कठिन समय में भी स्वयं को दृढ़ता से खड़े रखने में मदद मिलती थी।",
          textEn: "It equips students with inner strength to stand firm even during life's hardest challenges.",
          image: "/images/gurukul/card-placeholder.jpg",
        },
      ],
    },
    objectives: {
      headingHi: "गुरुकुल शिक्षा प्रणाली के कुछ मुख्य उद्देश्य इस प्रकार हैं।",
      headingEn: "Key Objectives of the Gurukul Education System",
      items: [
        { textHi: "सम्पूर्ण विकास", textEn: "Holistic Development" },
        { textHi: "व्यक्तित्व विकास", textEn: "Personality Development" },
        { textHi: "आध्यात्मिक जाग्रति", textEn: "Spiritual Awakening" },
        { textHi: "प्रकृति और समाज के प्रति जागरूकता", textEn: "Awareness Towards Nature & Society" },
        { textHi: "पीढ़ी-दर-पीढ़ी ज्ञान और कल्चर को आगे बढ़ाना", textEn: "Passing Knowledge & Culture Across Generations" },
        { textHi: "जीवन में सेल्फ कंट्रोल और अनुशासन", textEn: "Self-Control and Discipline in Life" },
      ],
      linkTextHi: "और जानें",
      linkTextEn: "Learn More",
      linkUrl: "#donate",
      image: "/images/gurukul/objectives-dining.jpg",
    },
    donate: {
      enabled: true,
      headingHi: "दान करें",
      headingEn: "Donate (Dan Kare)",
      subtitleHi: "शिक्षा में सहयोग कर देश की उन्नति में सहभागी बनें। आपका छोटा सा योगदान बच्चों के उज्ज्वल भविष्य का निर्माण करता है।",
      subtitleEn: "Support free Vedic and modern education. Your contribution helps nurture students' bright future.",
      accountName: "ARYA GURUKUL TIHAR GRAM",
      bankName: "ICICI Bank",
      accountNumber: "336101002236",
      ifscCode: "ICIC0003361",
      branch: "AJAY ENCLAVE SUBHASH NAGAR",
      upiId: "",
      noteHi: "कृपया बैंक ट्रांसफर या नीचे दिए गए ICICI Bank QR कोड को स्कैन करके सीधे गुरुकुल के खाते में दान करें।",
      noteEn: "You can donate directly to the Gurukul bank account via NEFT/IMPS/RTGS or by scanning the ICICI Bank QR code.",
      qrImage: "/images/gurukul/donate-qr.png",
    },
    contact: {
      headingHi: "संपर्क जानकारी",
      headingEn: "Contact Information",
      subtitleHi: "हमसे संपर्क करने के लिए।",
      subtitleEn: "How to get in touch with us.",
      phone: "+91-9818287125",
      email: "aryagurukultihargram@gmail.com",
      addressHi: "आर्य गुरुकुल तिहाड़ ग्राम, नई दिल्ली-18",
      addressEn: "Arya Gurukul Tihar Gram, New Delhi-18",
      bannerImage: "/images/gurukul/footer-bookshelf.jpg",
    },
  };
}

function sanitizeFamilyCards(arr, existingCards = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 12).filter((c) => c && typeof c === "object").map((c, idx) => ({
    titleHi: cleanStr(c.titleHi, 120),
    titleEn: cleanStr(c.titleEn, 120),
    image: safeUrl(c.image, existingCards[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
    link: safeUrl(c.link, "#facilities"),
  }));
}

function sanitizeFacilityCards(arr, existingCards = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 24).filter((c) => c && typeof c === "object").map((c, idx) => ({
    titleHi: cleanStr(c.titleHi, 140),
    titleEn: cleanStr(c.titleEn, 140),
    descriptionHi: cleanStr(c.descriptionHi, 600),
    descriptionEn: cleanStr(c.descriptionEn, 600),
    image: safeUrl(c.image, existingCards[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
  }));
}

function sanitizeVisionCards(arr, existingCards = []) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 12).filter((c) => c && typeof c === "object").map((c, idx) => ({
    textHi: cleanStr(c.textHi, 500),
    textEn: cleanStr(c.textEn, 500),
    image: safeUrl(c.image, existingCards[idx]?.image || "/images/gurukul/card-placeholder.jpg"),
  }));
}

function sanitizeObjectives(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 20).filter((c) => c && typeof c === "object").map((c) => ({
    textHi: cleanStr(c.textHi, 300),
    textEn: cleanStr(c.textEn, 300),
  })).filter((c) => c.textHi || c.textEn);
}

async function getOrCreateLanding(tenantId) {
  let doc = await GurukulLanding.findOne({ tenantId }).lean();
  if (!doc) {
    try {
      await GurukulLanding.create(getDefaultGurukulData(tenantId));
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
    doc = await GurukulLanding.findOne({ tenantId }).lean();
  }
  return doc || getDefaultGurukulData(tenantId);
}

// ── Public Landing Page (GET /) ───────────────────────────────────────────────

exports.getLandingPage = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    const [data, customPages] = await Promise.all([
      getOrCreateLanding(tid),
      GurukulCustomPage.find({ tenantId: tid, status: "published", showOnHome: true })
        .sort({ createdAt: 1 })
        .lean(),
    ]);
    res.render("gurukul/landing", { gurukul: data, customPages: customPages || [] });
  } catch (err) {
    next(err);
  }
};

// ── Admin Editor (GET /admin/gurukul) ─────────────────────────────────────────

exports.adminEditor = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");
    const data = await getOrCreateLanding(tid);
    res.render("admin/gurukul-editor", {
      gurukul: data,
      saved: req.query.saved === "1",
      error: null,
    });
  } catch (err) {
    next(err);
  }
};

// ── Admin Save (POST /admin/gurukul) ──────────────────────────────────────────

exports.adminSave = async (req, res, next) => {
  try {
    const tid = req.tenant?._id || req.tenantId;
    if (!tid) return res.status(404).render("tenant-not-found");

    const existing = await getOrCreateLanding(tid);
    const b = req.body || {};
    const files = req.files || {};

    const uploadedUrl = async (fieldName, submittedUrl, existingUrl) => {
      if (files[fieldName] && files[fieldName][0]) {
        return await saveUploadedImage(files[fieldName][0], tid);
      }
      const trimmed = typeof submittedUrl === "string" ? submittedUrl.trim() : "";
      return safeUrl(trimmed, existingUrl || "");
    };

    let familyCards = existing.parivar?.cards || [];
    let facilityCards = existing.facilities?.cards || [];
    let visionCards = existing.vision?.cards || [];
    let objectiveItems = existing.objectives?.items || [];

    try {
      if (b.familyCardsJson) familyCards = sanitizeFamilyCards(JSON.parse(b.familyCardsJson), existing.parivar?.cards || []);
      if (b.facilityCardsJson) facilityCards = sanitizeFacilityCards(JSON.parse(b.facilityCardsJson), existing.facilities?.cards || []);
      if (b.visionCardsJson) visionCards = sanitizeVisionCards(JSON.parse(b.visionCardsJson), existing.vision?.cards || []);
      if (b.objectivesJson) objectiveItems = sanitizeObjectives(JSON.parse(b.objectivesJson));
    } catch (parseErr) {
      return res.status(400).render("admin/gurukul-editor", {
        gurukul: existing,
        saved: false,
        error: "Invalid section list data. Please review your cards and try again.",
      });
    }

    const payload = {
      tenantId: tid,

      branding: {
        logoImage: await uploadedUrl("logoImageFile", b.logoImage, existing.branding?.logoImage),
        brandNameHi: cleanStr(b.brandNameHi, 160),
        brandNameEn: cleanStr(b.brandNameEn, 160),
      },
      meta: {
        titleHi: cleanStr(b.metaTitleHi, 160),
        titleEn: cleanStr(b.metaTitleEn, 160),
        descriptionHi: cleanStr(b.metaDescriptionHi, 320),
        descriptionEn: cleanStr(b.metaDescriptionEn, 320),
        keywords: cleanStr(b.metaKeywords, 400),
        favicon: await uploadedUrl("faviconFile", b.metaFavicon, existing.meta?.favicon || "/favicon.png"),
        ogImage: await uploadedUrl("ogImageFile", b.metaOgImage, existing.meta?.ogImage),
      },
      
      hero: {
        eyebrowHi: cleanStr(b.heroEyebrowHi, 160),
        eyebrowEn: cleanStr(b.heroEyebrowEn, 160),
        titleHi: cleanStr(b.heroTitleHi, 220),
        titleEn: cleanStr(b.heroTitleEn, 220),
        buttonTextHi: cleanStr(b.heroButtonTextHi, 80),
        buttonTextEn: cleanStr(b.heroButtonTextEn, 80),
        buttonUrl: safeUrl(b.heroButtonUrl, "#parichay"),
        image: await uploadedUrl("heroImageFile", b.heroImage, existing.hero?.image),
      },
      parichay: {
        eyebrowHi: cleanStr(b.parichayEyebrowHi, 120),
        eyebrowEn: cleanStr(b.parichayEyebrowEn, 120),
        headingHi: cleanStr(b.parichayHeadingHi, 200),
        headingEn: cleanStr(b.parichayHeadingEn, 200),
        bodyHi: cleanStr(b.parichayBodyHi, 4000),
        bodyEn: cleanStr(b.parichayBodyEn, 4000),
        linkTextHi: cleanStr(b.parichayLinkTextHi, 80),
        linkTextEn: cleanStr(b.parichayLinkTextEn, 80),
        linkUrl: safeUrl(b.parichayLinkUrl, "#parivar"),
        image: await uploadedUrl("parichayImageFile", b.parichayImage, existing.parichay?.image),
      },
      parivar: {
        headingHi: cleanStr(b.parivarHeadingHi, 160),
        headingEn: cleanStr(b.parivarHeadingEn, 160),
        subtitleHi: cleanStr(b.parivarSubtitleHi, 400),
        subtitleEn: cleanStr(b.parivarSubtitleEn, 400),
        cards: familyCards,
      },
      facilities: {
        headingHi: cleanStr(b.facilitiesHeadingHi, 160),
        headingEn: cleanStr(b.facilitiesHeadingEn, 160),
        cards: facilityCards,
      },
      vision: {
        headingHi: cleanStr(b.visionHeadingHi, 160),
        headingEn: cleanStr(b.visionHeadingEn, 160),
        subtitleHi: cleanStr(b.visionSubtitleHi, 400),
        subtitleEn: cleanStr(b.visionSubtitleEn, 400),
        cards: visionCards,
      },
      objectives: {
        headingHi: cleanStr(b.objectivesHeadingHi, 240),
        headingEn: cleanStr(b.objectivesHeadingEn, 240),
        items: objectiveItems,
        linkTextHi: cleanStr(b.objectivesLinkTextHi, 80),
        linkTextEn: cleanStr(b.objectivesLinkTextEn, 80),
        linkUrl: safeUrl(b.objectivesLinkUrl, "#donate"),
        image: await uploadedUrl("objectivesImageFile", b.objectivesImage, existing.objectives?.image),
      },
      donate: {
        enabled: b.donateEnabled === "on",
        headingHi: cleanStr(b.donateHeadingHi, 160),
        headingEn: cleanStr(b.donateHeadingEn, 160),
        subtitleHi: cleanStr(b.donateSubtitleHi, 400),
        subtitleEn: cleanStr(b.donateSubtitleEn, 400),
        accountName: cleanStr(b.donateAccountName, 200),
        bankName: cleanStr(b.donateBankName, 160),
        accountNumber: cleanStr(b.donateAccountNumber, 80),
        ifscCode: cleanStr(b.donateIfscCode, 40).toUpperCase(),
        branch: cleanStr(b.donateBranch, 200),
        upiId: cleanStr(b.donateUpiId, 120),
        noteHi: cleanStr(b.donateNoteHi, 500),
        noteEn: cleanStr(b.donateNoteEn, 500),
        qrImage: await uploadedUrl("donateQrFile", b.donateQrImage, existing.donate?.qrImage),
      },
      contact: {
        headingHi: cleanStr(b.contactHeadingHi, 140),
        headingEn: cleanStr(b.contactHeadingEn, 140),
        subtitleHi: cleanStr(b.contactSubtitleHi, 200),
        subtitleEn: cleanStr(b.contactSubtitleEn, 200),
        phone: cleanStr(b.contactPhone, 60),
        email: cleanStr(b.contactEmail, 200),
        addressHi: cleanStr(b.contactAddressHi, 300),
        addressEn: cleanStr(b.contactAddressEn, 300),
        bannerImage: await uploadedUrl("contactBannerFile", b.contactBannerImage, existing.contact?.bannerImage),
      },
    };

    await GurukulLanding.findOneAndUpdate(
      { tenantId: tid },
      { $set: payload },
      { upsert: true, new: true, runValidators: true }
    );

    res.redirect("/admin/gurukul?saved=1");
  } catch (err) {
    next(err);
  }
};

// ── Admin AJAX Image Upload (POST /admin/gurukul/upload) ──────────────────────

exports.adminUploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No image uploaded." });
    }
    const tid = req.tenant?._id || req.tenantId;
    const url = await saveUploadedImage(req.file, tid);
    return res.json({ success: true, url });
  } catch (err) {
    return next ? next(err) : res.status(500).json({ success: false, error: "Image upload failed." });
  }
};

exports.getDefaultGurukulData = getDefaultGurukulData;
exports._internal = {
  safeUrl,
  sanitizeFamilyCards,
  sanitizeFacilityCards,
  sanitizeVisionCards,
  sanitizeObjectives,
};

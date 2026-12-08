const ContactSubmission = require("../models/ContactSubmission");
const NewsletterSubscriber = require("../models/NewsletterSubscriber");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value, maxLength = 500) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

exports.submitContact = async (req, res, next) => {
  try {
    if (!req.tenantId) return res.status(404).render("tenant-not-found");

    // Honeypot: bots commonly fill hidden fields; silently accept without storing.
    if (clean(req.body.websiteConfirm, 200)) return res.redirect("/contact?status=success");

    const enquiryType = clean(req.body.type, 80);
    const company = clean(req.body.company, 160);
    const website = clean(req.body.website, 500);
    const linkedin = clean(req.body.linkedin, 500);
    const pitchSlot = clean(req.body.slot, 10);
    const name = clean(req.body.name, 120);
    const phone = clean(req.body.phone, 40);
    const email = clean(req.body.email, 254).toLowerCase();
    const preferredContactMethod = clean(req.body.contactMethod, 10).toLowerCase();

    if (!enquiryType || !company || !website || !name || !phone || !preferredContactMethod) {
      return res.redirect("/contact?status=missing");
    }
    if (!["Investor looking for startups", "Startup looking for investors", "Industry expert networking", "Other"].includes(enquiryType) || !["phone", "email"].includes(preferredContactMethod)) {
      return res.redirect("/contact?status=invalid");
    }
    if (!isHttpUrl(website) || !isHttpUrl(linkedin)) {
      return res.redirect("/contact?status=invalid-url");
    }
    if (preferredContactMethod === "email" && !EMAIL_RE.test(email)) {
      return res.redirect("/contact?status=email-required");
    }
    if (email && !EMAIL_RE.test(email)) {
      return res.redirect("/contact?status=invalid-email");
    }
    if (!["Yes", "No"].includes(pitchSlot)) {
      return res.redirect("/contact?status=invalid");
    }
    if (req.body.consent !== "yes") {
      return res.redirect("/contact?status=consent");
    }

    await ContactSubmission.create({
      tenantId: req.tenantId,
      enquiryType,
      company,
      website,
      linkedin,
      pitchSlot,
      name,
      phone,
      email,
      preferredContactMethod,
      consent: true,
    });

    return res.redirect("/contact?status=success");
  } catch (error) {
    return next(error);
  }
};

exports.subscribeNewsletter = async (req, res, next) => {
  try {
    if (!req.tenantId) return res.status(404).render("tenant-not-found");
    const email = clean(req.body.email, 254).toLowerCase();

    if (clean(req.body.websiteConfirm, 200)) return res.redirect("/?newsletter=success#newsletter");
    if (!EMAIL_RE.test(email)) return res.redirect("/?newsletter=invalid#newsletter");
    if (req.body.consent !== "yes") return res.redirect("/?newsletter=consent#newsletter");

    const existing = await NewsletterSubscriber.findOne({ tenantId: req.tenantId, email }).select("_id").lean();
    if (existing) return res.redirect("/?newsletter=already#newsletter");

    try {
      await NewsletterSubscriber.create({ tenantId: req.tenantId, email, consent: true });
    } catch (error) {
      // A concurrent duplicate submission can race the existence check.
      if (error && error.code === 11000) return res.redirect("/?newsletter=already#newsletter");
      throw error;
    }

    return res.redirect("/?newsletter=success#newsletter");
  } catch (error) {
    return next(error);
  }
};

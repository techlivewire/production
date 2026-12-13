const User = require("../models/User");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function establishSession(req, user, displayName) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = user._id;
      req.session.userName = displayName;
      req.session.userRole = user.role;
      req.session.tenantId = user.tenantId || req.tenantId || null;
      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        resolve();
      });
    });
  });
}

// ── Signup ────────────────────────────────────────────────────────────────────

exports.signupForm = (req, res) => {
  if (req.session.userId) return res.redirect("/");
  res.render("auth/signup", { error: null, values: {} });
};

exports.signup = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, phone, organization } = req.body;

    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name.trim() || !email.trim() || !password) {
      return res.render("auth/signup", {
        error: "Name, email and password are required.",
        values: req.body,
      });
    }
    if (password.length < 8) {
      return res.render("auth/signup", {
        error: "Password must be at least 8 characters.",
        values: req.body,
      });
    }
    if (password !== confirmPassword) {
      return res.render("auth/signup", {
        error: "Passwords do not match.",
        values: req.body,
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.render("auth/signup", {
        error: "An account with this email already exists.",
        values: req.body,
      });
    }

    const user = await User.create({
      tenantId:     req.tenantId || undefined,
      name:         name.trim(),
      email:        normalizedEmail,
      password,
      phone:        typeof phone === "string" ? phone.trim() : "",
      organization: typeof organization === "string" ? organization.trim() : "",
    });

    await establishSession(req, user, user.name);
    res.redirect("/");
  } catch (err) {
    console.error("Signup error:", err);
    res.render("auth/signup", {
      error: "Something went wrong. Please try again.",
      values: req.body || {},
    });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────

exports.loginForm = (req, res) => {
  if (req.session.userId) return res.redirect("/");
  res.render("auth/login", { error: null });
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.render("auth/login", { error: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.isActive === false) {
      return res.render("auth/login", { error: "Invalid email or password." });
    }

    if (user.tenantId && req.tenantId && String(user.tenantId) !== String(req.tenantId)) {
      return res.render("auth/login", { error: "Invalid email or password." });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      return res.render("auth/login", { error: "Invalid email or password." });
    }

    user.lastLogin = new Date();
    await user.save();

    await establishSession(req, user, user.name.split(" ")[0]);
    res.redirect("/");
  } catch (err) {
    console.error("Login error:", err);
    res.render("auth/login", { error: "Something went wrong. Please try again." });
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
};

// ── Admin: user list ──────────────────────────────────────────────────────────

exports.adminUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const PER_PAGE = 20;
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";

    const tenantScope = req.tenantId
      ? { $or: [{ tenantId: req.tenantId }, { tenantId: { $exists: false } }, { tenantId: null }] }
      : {};

    const searchFilter = search
      ? {
          $or: [
            { name:         { $regex: escapeRegex(search), $options: "i" } },
            { email:        { $regex: escapeRegex(search), $options: "i" } },
            { organization: { $regex: escapeRegex(search), $options: "i" } },
          ],
        }
      : {};

    const filter = search && req.tenantId
      ? { $and: [tenantScope, searchFilter] }
      : { ...tenantScope, ...searchFilter };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip((page - 1) * PER_PAGE)
        .limit(PER_PAGE)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.render("admin/users", {
      users,
      total,
      page,
      totalPages: Math.ceil(total / PER_PAGE),
      search,
    });
  } catch (err) {
    console.error("Admin users error:", err);
    res.status(500).send("Failed to load users");
  }
};

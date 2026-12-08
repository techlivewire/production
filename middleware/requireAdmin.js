/**
 * Protect administrative routes. The login controller stores userRole in the
 * session; only users explicitly assigned the admin role may continue.
 */
function requireAdmin(req, res, next) {
  if (!req.session?.userId || req.session.userRole !== "admin") {
    return res.status(403).render("errors/403");
  }
  next();
}

module.exports = requireAdmin;

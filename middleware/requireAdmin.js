/**
 * Protect administrative routes. The login controller stores userRole (and
 * tenantId when scoped) in the session; only authenticated admins for the
 * active tenant may continue.
 */
function requireAdmin(req, res, next) {
  if (!req.session?.userId || req.session.userRole !== "admin") {
    return res.status(403).render("errors/403");
  }
  if (
    req.session.tenantId &&
    req.tenantId &&
    String(req.session.tenantId) !== String(req.tenantId)
  ) {
    return res.status(403).render("errors/403");
  }
  next();
}

module.exports = requireAdmin;

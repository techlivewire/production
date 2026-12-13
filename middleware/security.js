/**
 * Lightweight security headers and Same-Origin CSRF protection middleware
 * (zero external dependencies).
 */
function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function sameOriginGuard(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const secFetchSite = (req.get("sec-fetch-site") || "").toLowerCase();
  if (secFetchSite === "cross-site") {
    return res.status(403).send("Forbidden: cross-site request blocked.");
  }

  const expectedHost = (req.get("host") || "").toLowerCase();
  const origin = req.get("origin");
  const referer = req.get("referer");

  if (origin && origin !== "null") {
    try {
      if (new URL(origin).host.toLowerCase() !== expectedHost) {
        return res.status(403).send("Forbidden: origin mismatch.");
      }
    } catch {
      return res.status(403).send("Forbidden: invalid origin.");
    }
  } else if (referer) {
    try {
      if (new URL(referer).host.toLowerCase() !== expectedHost) {
        return res.status(403).send("Forbidden: referer mismatch.");
      }
    } catch {
      return res.status(403).send("Forbidden: invalid referer.");
    }
  }

  next();
}

module.exports = { securityHeaders, sameOriginGuard };

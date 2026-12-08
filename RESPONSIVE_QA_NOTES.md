# SBU responsive, functionality and QA work

## Implemented

### Responsive frontend
- Added `public/css/responsive-overrides.css` and loaded it from all 22 EJS templates.
- Improved mobile/tablet layouts for the homepage, navigation, authentication, contact form, event editor, admin pages and eLibrary pages.
- Fixed narrow-screen event editor overflow by stacking date/time controls below 480px.
- Improved responsive tables, admin navigation, card grids, forms, image sizing and focus visibility.
- Preserved the existing page-specific stylesheets and theme variables.

### Contact enquiries
- Added `models/ContactSubmission.js`, `controllers/submissionController.js` and `routes/submissionRoutes.js`.
- The `/submitForm` endpoint validates fields, validates HTTP/HTTPS URLs, checks email when email is the preferred contact method, requires consent and stores submissions against the current tenant.
- Added a honeypot field for basic bot filtering and user-facing success/error messages.
- Added `/admin/submissions` (admin-only and tenant-scoped) to review the latest 100 enquiries.

### Newsletter
- Added `models/NewsletterSubscriber.js` with a unique compound index on tenant + email.
- The homepage newsletter form now posts to `/newsletter/subscribe`, validates email and requires explicit consent.
- Duplicate subscriptions are handled without creating another record.
- Added newsletter status messages and an admin view of the latest 100 active subscribers.

### Backend startup and security
- MongoDB must connect before the HTTP server begins listening. This avoids requests reaching tenant/session middleware before the database is ready.
- Newsletter unique indexes are verified at startup.
- Removed the weak hardcoded session-secret fallback. Startup now requires `SESSION_SECRET` to be at least 32 characters.
- Session cookies use `httpOnly`, `sameSite: lax`, and `secure` in production.
- Added the Submissions link to the admin navigation.

## Automated checks completed in this environment

- `npm test`: 9 controller tests passed. These use model stubs; they verify validation, tenant scoping, consent, duplicate handling and redirect outcomes without writing to a live database.
- `node --check`: all project JavaScript files passed syntax validation.
- CSS parser: all 10 CSS files parsed with zero syntax errors.
- EJS delimiter sanity: all 22 templates have balanced EJS delimiters.
- Static browser preview: 22 EJS templates were converted to layout-only HTML previews and checked in Chromium at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels (198 viewport cases). No document-level horizontal overflow was found.
- Browser interaction checks in the static preview: mobile drawer open/close and its ARIA/inert state passed; newsletter and contact client-side required-field validation passed.

## Important limitations

- The browser preview replaces EJS data expressions with sample text, removes server-dependent inline scripts and does not run Express routes. It is useful for layout/overflow checks, but it is not equivalent to testing the live application with real database data.
- The project dependencies could not be installed in this environment (`npm ci` timed out; offline install lacked cached packages). Therefore the Express server could not be started here.
- No live MongoDB integration test was run. The new Mongoose models and actual database writes still need verification against your configured MongoDB instance.
- External CDN assets such as Bootstrap JS/CSS and web fonts were not loaded in the static preview.
- Contact enquiries and newsletter subscriptions are stored in MongoDB and viewable by an admin; no email or third-party marketing integration is configured.

## Required local setup

1. Keep your existing `.env` private; it is intentionally excluded from the ZIP.
2. Set `MONGO_URI` to your MongoDB connection string.
3. Replace the current session secret with a new random secret of at least 32 characters. Generate one with:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. Run `npm ci`.
5. Run `npm test`.
6. Run `npm start`.
7. Log in with an admin account and open `/admin/submissions` to review stored enquiries and subscribers.
8. Submit a test contact enquiry and newsletter signup using a test email address, then verify that the records appear in `/admin/submissions`.

Do not use real customer data for initial testing. Use test details and remove the test records afterward if needed.

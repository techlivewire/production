const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const contactCalls = [];
const newsletterCalls = [];
let existingSubscriber = null;
let createNewsletterError = null;

const contactModelStub = {
  async create(document) {
    contactCalls.push(document);
    return document;
  },
};

const newsletterModelStub = {
  findOne() {
    return {
      select() {
        return {
          async lean() { return existingSubscriber; },
        };
      },
    };
  },
  async create(document) {
    if (createNewsletterError) throw createNewsletterError;
    newsletterCalls.push(document);
    return document;
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "../models/ContactSubmission") return contactModelStub;
  if (request === "../models/NewsletterSubscriber") return newsletterModelStub;
  return originalLoad.call(this, request, parent, isMain);
};
const controller = require("../controllers/submissionController");
Module._load = originalLoad;

function makeResponse() {
  return {
    redirectedTo: null,
    statusCode: 200,
    redirect(url) { this.redirectedTo = url; return this; },
    status(code) { this.statusCode = code; return this; },
    render(view) { this.renderedView = view; return this; },
  };
}

function contactRequest(overrides = {}) {
  return {
    tenantId: "tenant-test-id",
    body: {
      type: "Investor looking for startups",
      company: "Example Ltd",
      website: "https://example.com",
      linkedin: "https://www.linkedin.com/company/example",
      slot: "Yes",
      name: "Test Person",
      phone: "+441234567890",
      email: "test@example.com",
      contactMethod: "email",
      consent: "yes",
      ...overrides,
    },
  };
}

function newsletterRequest(overrides = {}) {
  return {
    tenantId: "tenant-test-id",
    body: { email: "subscriber@example.com", consent: "yes", ...overrides },
  };
}

function invoke(handler, req) {
  const res = makeResponse();
  let forwardedError = null;
  return Promise.resolve(handler(req, res, error => { forwardedError = error; }))
    .then(() => ({ res, forwardedError }));
}

test.beforeEach(() => {
  contactCalls.length = 0;
  newsletterCalls.length = 0;
  existingSubscriber = null;
  createNewsletterError = null;
});

test("contact enquiry is stored with tenant scope and consent", async () => {
  const { res, forwardedError } = await invoke(controller.submitContact, contactRequest());
  assert.equal(forwardedError, null);
  assert.equal(res.redirectedTo, "/contact?status=success");
  assert.equal(contactCalls.length, 1);
  assert.equal(contactCalls[0].tenantId, "tenant-test-id");
  assert.equal(contactCalls[0].consent, true);
  assert.equal(contactCalls[0].email, "test@example.com");
});

test("contact enquiry rejects invalid website URLs", async () => {
  const { res } = await invoke(controller.submitContact, contactRequest({ website: "javascript:alert(1)" }));
  assert.equal(res.redirectedTo, "/contact?status=invalid-url");
  assert.equal(contactCalls.length, 0);
});

test("contact enquiry requires a valid email when email is preferred", async () => {
  const { res } = await invoke(controller.submitContact, contactRequest({ email: "bad-email" }));
  assert.equal(res.redirectedTo, "/contact?status=email-required");
  assert.equal(contactCalls.length, 0);
});

test("contact enquiry rejects unsupported enquiry and contact methods", async () => {
  const { res } = await invoke(controller.submitContact, contactRequest({ contactMethod: "fax" }));
  assert.equal(res.redirectedTo, "/contact?status=invalid");
  assert.equal(contactCalls.length, 0);
});

test("contact enquiry requires explicit consent", async () => {
  const { res } = await invoke(controller.submitContact, contactRequest({ consent: "no" }));
  assert.equal(res.redirectedTo, "/contact?status=consent");
  assert.equal(contactCalls.length, 0);
});

test("newsletter subscription is saved with tenant scope", async () => {
  const { res, forwardedError } = await invoke(controller.subscribeNewsletter, newsletterRequest());
  assert.equal(forwardedError, null);
  assert.equal(res.redirectedTo, "/?newsletter=success#newsletter");
  assert.equal(newsletterCalls.length, 1);
  assert.equal(newsletterCalls[0].tenantId, "tenant-test-id");
  assert.equal(newsletterCalls[0].email, "subscriber@example.com");
  assert.equal(newsletterCalls[0].consent, true);
});

test("newsletter subscription does not create a duplicate", async () => {
  existingSubscriber = { _id: "existing-id" };
  const { res } = await invoke(controller.subscribeNewsletter, newsletterRequest());
  assert.equal(res.redirectedTo, "/?newsletter=already#newsletter");
  assert.equal(newsletterCalls.length, 0);
});

test("newsletter subscription requires consent", async () => {
  const { res } = await invoke(controller.subscribeNewsletter, newsletterRequest({ consent: "no" }));
  assert.equal(res.redirectedTo, "/?newsletter=consent#newsletter");
  assert.equal(newsletterCalls.length, 0);
});

test("newsletter handles concurrent duplicate-key inserts", async () => {
  createNewsletterError = { code: 11000 };
  const { res, forwardedError } = await invoke(controller.subscribeNewsletter, newsletterRequest());
  assert.equal(forwardedError, null);
  assert.equal(res.redirectedTo, "/?newsletter=already#newsletter");
});

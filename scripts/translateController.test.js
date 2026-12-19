const test = require("node:test");
const assert = require("node:assert/strict");
const translateController = require("../controllers/translateController");

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("translateHandler rejects empty text with 400", async () => {
  const res = createRes();
  await translateController.translateHandler({ body: { text: "   ", source: "en", target: "hi" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("translateHandler returns translated Hindi text via Google Translate", async () => {
  const origFetch = global.fetch;
  try {
    global.fetch = async (url) => {
      assert.ok(url.includes("translate.googleapis.com"));
      return {
        ok: true,
        json: async () => [[["आर्य गुरुकुल में आपका स्वागत है", "Welcome to Arya Gurukul", null, null, 10]]],
      };
    };

    const res = createRes();
    await translateController.translateHandler(
      { body: { text: "Welcome to Arya Gurukul", source: "en", target: "hi" } },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.translatedText, "आर्य गुरुकुल में आपका स्वागत है");
  } finally {
    global.fetch = origFetch;
  }
});

test("translateHandler falls back to MyMemory when Google Translate fails", async () => {
  const origFetch = global.fetch;
  let calls = 0;
  try {
    global.fetch = async (url) => {
      calls++;
      if (url.includes("translate.googleapis.com")) {
        return { ok: false, status: 429 };
      }
      assert.ok(url.includes("api.mymemory.translated.net"));
      return {
        ok: true,
        json: async () => ({ responseData: { translatedText: "पुस्तकालय देखें" } }),
      };
    };

    const res = createRes();
    await translateController.translateHandler(
      { body: { text: "Explore Library", source: "en", target: "hi" } },
      res
    );
    assert.equal(calls, 2);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.translatedText, "पुस्तकालय देखें");
  } finally {
    global.fetch = origFetch;
  }
});

test("translateHandler handles complete network outage gracefully with 502", async () => {
  const origFetch = global.fetch;
  try {
    global.fetch = async () => {
      throw new Error("Network down");
    };

    const res = createRes();
    await translateController.translateHandler(
      { body: { text: "Hello", source: "en", target: "hi" } },
      res
    );
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.success, false);
    assert.ok(res.body.error.includes("temporarily unavailable"));
  } finally {
    global.fetch = origFetch;
  }
});

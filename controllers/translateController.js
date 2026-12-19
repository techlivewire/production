/**
 * Admin Translation Controller
 * Translates admin-entered English text into Hindi (or Hindi -> English)
 * using Google Translate with automatic MyMemory fallback.
 */

const ALLOWED_LANGS = new Set(["en", "hi"]);
const MAX_TEXT_LENGTH = 5000;
const REQUEST_TIMEOUT_MS = 7000;

async function fetchWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "application/json,text/plain,*/*",
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function translateViaGoogle(text, source, target) {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx" +
    `&sl=${encodeURIComponent(source)}` +
    `&tl=${encodeURIComponent(target)}` +
    `&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Google Translate HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error("Unexpected Google Translate payload");
  }
  const translated = data[0]
    .filter((chunk) => Array.isArray(chunk) && typeof chunk[0] === "string")
    .map((chunk) => chunk[0])
    .join("")
    .trim();

  if (!translated) {
    throw new Error("Empty Google Translate result");
  }
  return translated;
}

async function translateViaMyMemory(text, source, target) {
  const url =
    "https://api.mymemory.translated.net/get" +
    `?q=${encodeURIComponent(text.slice(0, 500))}` +
    `&langpair=${encodeURIComponent(`${source}|${target}`)}`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (typeof translated !== "string" || !translated.trim()) {
    throw new Error("Empty MyMemory result");
  }
  return translated.trim();
}

async function translateText(text, source = "en", target = "hi") {
  try {
    return await translateViaGoogle(text, source, target);
  } catch (googleErr) {
    // Fallback to MyMemory if Google Translate is temporarily unreachable
    return await translateViaMyMemory(text, source, target);
  }
}

exports.translateHandler = async (req, res) => {
  try {
    const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const source = ALLOWED_LANGS.has(req.body?.source) ? req.body.source : "en";
    const target = ALLOWED_LANGS.has(req.body?.target) ? req.body.target : "hi";

    if (!rawText) {
      return res.status(400).json({
        success: false,
        error: "Please enter text in the English field first.",
      });
    }

    if (source === target) {
      return res.json({ success: true, translatedText: rawText });
    }

    const clipped = rawText.slice(0, MAX_TEXT_LENGTH);
    const translatedText = await translateText(clipped, source, target);
    return res.json({ success: true, translatedText });
  } catch (err) {
    return res.status(502).json({
      success: false,
      error: "Translation service is temporarily unavailable. Please try again or type manually.",
    });
  }
};

exports._internal = {
  translateText,
  translateViaGoogle,
  translateViaMyMemory,
};

/**
 * Admin Bilingual Auto-Translate Helper
 * Adds a compact "🌐 EN → हिं" button to any English/Hindi paired input or textarea.
 * Works on both static forms (/admin, /admin/gurukul) and dynamic card builders.
 */
(function () {
  async function requestTranslation(text, source = "en", target = "hi") {
    const res = await fetch("/admin/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, source, target }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || typeof data.translatedText !== "string") {
      throw new Error(data.error || "Translation failed");
    }
    return data.translatedText;
  }

  function createTranslateButton(getSourceEl, getTargetEl, options = {}) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "translate-mini-btn";
    btn.title = options.title || "Translate English text to Hindi using Google Translate";
    btn.textContent = options.label || "🌐 EN → हिं";

    btn.addEventListener("click", async () => {
      const srcEl = typeof getSourceEl === "function" ? getSourceEl() : getSourceEl;
      const dstEl = typeof getTargetEl === "function" ? getTargetEl() : getTargetEl;
      if (!srcEl || !dstEl) return;

      const sourceText = (srcEl.value || "").trim();
      if (!sourceText) {
        srcEl.focus();
        const prev = btn.textContent;
        btn.textContent = "Enter English first";
        setTimeout(() => { btn.textContent = prev; }, 1600);
        return;
      }

      const origLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Translating...";

      try {
        const translated = await requestTranslation(
          sourceText,
          options.source || "en",
          options.target || "hi"
        );
        dstEl.value = translated;
        dstEl.dispatchEvent(new Event("input", { bubbles: true }));
        dstEl.dispatchEvent(new Event("change", { bubbles: true }));
        btn.textContent = "✓ Translated";
        setTimeout(() => { btn.textContent = origLabel; }, 1400);
      } catch (err) {
        btn.textContent = "Retry";
        btn.title = err.message || "Translation failed";
        setTimeout(() => { btn.textContent = origLabel; }, 2200);
      } finally {
        btn.disabled = false;
      }
    });

    return btn;
  }

  // Automatically wire every input/textarea that has data-translate-from="<englishInputName>"
  function wireStaticTranslateButtons(root = document) {
    root.querySelectorAll("[data-translate-from]").forEach((targetEl) => {
      if (targetEl.dataset.translateWired === "1") return;
      targetEl.dataset.translateWired = "1";

      const sourceName = targetEl.getAttribute("data-translate-from");
      const form = targetEl.closest("form") || document;
      const sourceEl = form.querySelector(`[name="${CSS.escape(sourceName)}"]`);
      if (!sourceEl) return;

      const label = targetEl.closest("label");
      const btn = createTranslateButton(sourceEl, targetEl);

      if (label) {
        const headerRow = document.createElement("span");
        headerRow.className = "translate-label-row";
        // Move leading text nodes into the header row so the button sits neatly on the right
        const textNodes = [];
        for (const node of Array.from(label.childNodes)) {
          if (node === targetEl) break;
          if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
            textNodes.push(node);
          }
        }
        const caption = document.createElement("span");
        textNodes.forEach((n) => {
          caption.textContent += (caption.textContent ? " " : "") + n.textContent.trim();
          n.remove();
        });
        headerRow.appendChild(caption);
        headerRow.appendChild(btn);
        label.insertBefore(headerRow, targetEl);
      } else {
        targetEl.insertAdjacentElement("beforebegin", btn);
      }
    });
  }

  // Expose helper for dynamic JS card builders (gurukul-editor.ejs)
  window.AdminTranslator = {
    requestTranslation,
    createTranslateButton,
    wireStaticTranslateButtons,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => wireStaticTranslateButtons(document));
  } else {
    wireStaticTranslateButtons(document);
  }
})();

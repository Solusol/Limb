"use strict";

window.LIMB_BOARD = {
  supabaseUrl: "https://quwquigejhdkymoydjji.supabase.co",
  publicKey: "sb_publishable_KUbZ6TNlUyheema5GoDcWQ_Ie6g7Sys",

  // Публичный site key Turnstile, если CAPTCHA включена в Supabase.
  captchaSiteKey: "",

  base: "assets/doska/",

  assets: {
    background: "doska-fon.webp",

    /* Фон доски для повторения вниз: doska-fon.webp со сглаженным стыком между повторами */
    backgroundTile: "doska-fon-tile.webp",

    /* Красная фактура редактора */
    panel: "fon.webp",

    /* Оставить записку */
    postButton: "doska-knopka.webp",
    postButtonHover: "doska-knopka-hover.webp",

    /* Отмена */
    cancelButton: "otmena.webp",
    cancelButtonHover: "otmena-hover.webp",

    paperHeading: "bumaga.webp",
    stickerHeading: "stikeri.webp"
  },

  papers: [
    { id: "p01", file: "Paper 01 1.webp", ratio: 1.414 },
    { id: "p12", file: "Paper 12 1.webp", ratio: 1 },
    { id: "p09", file: "Paper 09 1.webp", ratio: 1.414 },
    { id: "p03", file: "Paper 03 1.webp", ratio: 0.65 },
    { id: "p02", file: "Paper 02 1.webp", ratio: 0.56 },
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `new-paper-${i + 1}`,
      file: `new/Paper ${i + 1}.webp`
    }))
  ],

  specialStickers: [
    { id: "stamp03", file: "STICKER - STAMPED 03 1.webp" },
    { id: "stamp04", file: "STICKER - STAMPED 04 1.webp" },
    { id: "zeus", file: "STICKER - Zeus 1.webp" },
    ...Array.from({ length: 69 }, (_, i) => i + 1)
      .filter(n => ![13, 27, 48, 58, 65].includes(n))
      .map(n => ({
        id: `new-holo-${n}`,
        file: `new/Holo Stickers (${n}) 1.webp`
      })),
    ...[
      "magenta-half-rounded",
      "orange-crinkled-round",
      "orange-green-round-double",
      "orange-label-distressed",
      "orange-manufacturing-sticker",
      "orange-round-distressed",
      "orange-round-peeled",
      "orange-round-subtle-tear",
      "orange-rounded",
      "orange-rounded-half",
      "orange-rounded-label",
      "orange-rounded-rectangle",
      "orange-rounded-torn",
      "orange-sliver",
      "orange-small-clean",
      "orange-small-rounded-clean",
      "orange-sticky-tab-small",
      "orange-translucent-label",
      "pink-arrow-sticky",
      "pink-label-half-shredded",
      "pink-label-shredded-sliver",
      "pink-price-peeling",
      "pink-rounded-wide",
      "pink-small-rounded-peeling",
      "pink-sticky-tab-large",
      "red-label-clean",
      "red-large-rounded",
      "red-round-crinkled",
      "red-round-destroyed",
      "red-round-destroyed-2",
      "red-rounded-wide",
      "red-sticky-tab-square-ish",
      "yellow-small-half",
      "yellow-small-rounded-clean",
      "yellow-small-torn"
    ].map(name => ({
      id: `new-label-${name}`,
      file: `new/${name} 1.webp`
    }))
  ],

  stickerNumbers: [
    1, 4, 5, 7, 8, 9, 10, 12, 13, 16, 17, 33,
    34, 35, 36, 37, 38, 39, 40, 43, 44, 45, 46, 47,
    48, 49, 50, 52, 53, 54, 55, 56, 57, 58, 59, 60,
    62, 70, 71, 72, 73, 74, 75, 76, 78, 80, 81, 83,
    84, 85, 86, 88, 91, 92, 94, 95, 96, 97, 99, 101,
    105, 106, 109, 112, 113, 114, 117, 118, 119, 120,
    121, 122, 124
  ]
};

const directReadinessStyle = document.createElement("style");
directReadinessStyle.textContent = `
  html:not(.bn-direct-ready) #bulletin-board #bn-editor {visibility:hidden!important;}
`;
document.head.append(directReadinessStyle);
let directEditorReady = false;
let directEditorFailed = false;
let pendingEditorButton = null;
function directEditorStatus(message) {
  const status = document.querySelector("#bn-status");
  if (status) status.textContent = message;
}
document.addEventListener("click", event => {
  const button = event.target.closest?.("#bn-new, #bn-place, #bn-publish");
  if (!button || directEditorReady) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (directEditorFailed) {
    directEditorStatus("Не удалось загрузить редактор. Обнови страницу и попробуй снова.");
    return;
  }
  pendingEditorButton = button;
  directEditorStatus("Редактор загружается…");
}, true);

document.addEventListener("DOMContentLoaded", () => {
  const paperChoiceStyle = document.createElement("style");
  paperChoiceStyle.textContent = `
    #bn-papers .bn-paper-choice:has(img[src$="new/Paper 8.webp"]),
    #bn-papers .bn-paper-choice:has(img[src$="new/Paper%208.webp"]) {display:none!important;}
  `;
  document.head.append(paperChoiceStyle);
  const editor = document.querySelector("#bn-editor");
  const preview = document.querySelector("#bn-preview");
  const width = document.querySelector("#bn-width");
  const create = document.querySelector("#bn-new");
  if (editor && preview && width && create) {
    let pending = false;
    function applyInitialSize() {
      if (!pending || editor.hidden) return;
      const paper = preview.querySelector(".bn-note");
      if (!paper) return;
      pending = false;
      width.value = width.min;
      width.dispatchEvent(new Event("input", { bubbles: true }));
      width.dispatchEvent(new Event("change", { bubbles: true }));
    }
    create.addEventListener("click", () => {
      pending = true;
      queueMicrotask(applyInitialSize);
    }, true);
    document.querySelector("#bn-papers")?.addEventListener("click", event => {
      const choice = event.target.closest?.(".bn-paper-choice");
      if (!choice || choice.disabled) return;
      pending = true;
      queueMicrotask(applyInitialSize);
    }, true);
    new MutationObserver(applyInitialSize).observe(editor, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"]
    });
    new ResizeObserver(applyInitialSize).observe(preview);
  }
  import("./board-direct.js?v=1").then(() => {
    if (!editor?.classList.contains("bn-direct") || !editor.querySelector(".bn-direct-layer")) {
      throw new Error("Прямой редактор не инициализирован.");
    }
    directEditorReady = true;
    document.documentElement.classList.add("bn-direct-ready");
    const button = pendingEditorButton;
    pendingEditorButton = null;
    if (button?.isConnected && !button.disabled) {
      directEditorStatus("");
      button.click();
    }
  }).catch(error => {
    directEditorFailed = true;
    pendingEditorButton = null;
    directEditorStatus("Не удалось загрузить редактор. Обнови страницу и попробуй снова.");
    console.error("Редактор на бумаге:", error);
  });
  import("./board-open.js?v=1").catch(error => console.error("Управление доской:", error));
}, { once: true });

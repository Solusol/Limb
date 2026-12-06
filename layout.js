"use strict";

(() => {
  const D = window.LIMB;
  if (!D) {
    console.error(
      "Лимб: fixes.js необходимо подключить после content.js и app.js.",
    );
    return;
  }
  const PATHS = {
    portraitBackground: "assets/frames/portrait.webp",
    coverBackground: "assets/frames/article-panel.webp",
    handActive: "assets/icons/pointing-hand-active.webp",
    handInactive: "assets/icons/pointing-hand-inactive.webp",
    tape: D.art?.tape || "assets/decor/duct-tape.webp",
    covers: [
      "assets/covers/Oblozhka_1.webp",
      "assets/covers/Oblozhka_2.webp",
      "assets/covers/Oblozhka_3.webp",
    ],
  };
  if (D.ui) {
    D.ui.hand = PATHS.handActive;
    D.ui.open = PATHS.handActive;
  }
  if (D.art) {
    D.art.bibleCard = PATHS.covers[0];
    D.art.mapCard = PATHS.covers[1];
    D.art.charactersCard = PATHS.covers[2];
  }
  if (D.frames) {
    D.frames.portrait = PATHS.portraitBackground;
    D.frames.article = PATHS.coverBackground;
  }
  if (D.composition) {
    D.composition.separatePortraitFrame = false;
  }
  const root = document.documentElement;
  root.style.setProperty(
    "--fix-portrait-background",
    `url("${PATHS.portraitBackground}")`,
  );
  root.style.setProperty(
    "--fix-cover-background",
    `url("${PATHS.coverBackground}")`,
  );
  function makeImage(path, alt = "", width = 600, height = 800) {
    const img = document.createElement("img");
    img.src = path;
    img.alt = alt;
    img.width = width;
    img.height = height;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener(
      "load",
      () => {
        img.width = img.naturalWidth;
        img.height = img.naturalHeight;
      },
      {
        once: true,
      },
    );
    img.addEventListener(
      "error",
      () => {
        console.warn(`Лимб: не найден материал ${path}`);
      },
      {
        once: true,
      },
    );
    return img;
  }
  function makeHandLink(href, label) {
    const link = document.createElement("a");
    link.className = "hand-open-link";
    link.href = href;
    link.setAttribute("aria-label", label);
    link.title = label;
    link.append(makeImage(PATHS.handActive, "", 80, 56));
    return link;
  }
  document
    .querySelectorAll(".characters-grid .portrait")
    .forEach((portrait) => {
      portrait.classList.remove("layered");
      portrait
        .querySelectorAll(".portrait-frame")
        .forEach((frame) => frame.remove());
      const oldPhotoWrapper = portrait.querySelector(".portrait-photo");
      if (oldPhotoWrapper) {
        const portraitImage = oldPhotoWrapper.querySelector("img");
        if (portraitImage) oldPhotoWrapper.replaceWith(portraitImage);
      }
    });
  document
    .querySelectorAll("body > footer")
    .forEach((footer) => footer.remove());
  document.querySelectorAll(".menu-row").forEach((row) => {
    const oldHand = row.querySelector(".hand-icon");
    const isDisabled =
      row.disabled || row.getAttribute("aria-disabled") === "true";
    const hand = makeImage(
      isDisabled ? PATHS.handInactive : PATHS.handActive,
      "",
      80,
      56,
    );
    hand.className = "hand-icon";
    if (oldHand) {
      oldHand.replaceWith(hand);
    } else {
      row.prepend(hand);
    }
    row
      .querySelectorAll(".ui-fallback")
      .forEach((fallback) => fallback.remove());
  });
  [
    {
      selector: "#ficbook-link",
      title: "Фикбук",
      href: D.links?.ficbook,
    },
    {
      selector: "#tiktok-link",
      title: "TikTok",
      href: D.links?.tiktok,
    },
  ].forEach((item) => {
    const link = document.querySelector(item.selector);
    if (!link) return;
    const hand = makeImage(PATHS.handActive, "", 48, 32);
    hand.className = "hand-icon";
    const text = document.createElement("span");
    text.textContent = item.title;
    link.replaceChildren(hand, text);
    if (item.href) link.href = item.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
  document.querySelectorAll(".person-card").forEach((card) => {
    const portrait = card.querySelector(".portrait");
    const oldButton = card.querySelector(".image-button, .open-button");
    const href =
      oldButton?.getAttribute("href") || portrait?.getAttribute("href");
    if (!href) return;
    const name = card.querySelector("h2")?.textContent?.trim() || "персонажа";
    const hand = makeHandLink(href, `Открыть: ${name}`);
    if (oldButton) {
      oldButton.replaceWith(hand);
    } else {
      card.append(hand);
    }
  });
  document
    .querySelectorAll("#home #tags, #home .tags")
    .forEach((tags) => tags.remove());
  const home = document.querySelector("#home");
  const creature = home?.querySelector(".hero-creature");
  const paper = home?.querySelector(".paper-section");
  if (home && creature && paper) {
    let collage = home.querySelector(".home-collage");
    if (!collage) {
      collage = document.createElement("div");
      collage.className = "home-collage";
      creature.before(collage);
    }
    collage.append(creature, paper);
    creature.loading = "eager";
    creature.setAttribute("fetchpriority", "high");
    let tape = home.querySelector(".home-tape");
    if (!tape) {
      tape = document.createElement("div");
      tape.className = "home-tape";
      tape.setAttribute("aria-hidden", "true");
    }
    tape.replaceChildren(makeImage(PATHS.tape, "", 1600, 320));
    collage.after(tape);
  }
  const sections = [
    {
      title: "Библия",
      href: "#bible",
      file: PATHS.covers[0],
    },
    {
      title: "Карта",
      href: "#maps",
      file: PATHS.covers[1],
    },
    {
      title: "Персонажи",
      href: "#characters",
      file: PATHS.covers[2],
    },
  ];
  const sectionCards =
    document.querySelector("#section-cards") ||
    document.querySelector("#home .section-cards");
  if (sectionCards) {
    sectionCards.replaceChildren();
    sections.forEach((section) => {
      const article = document.createElement("article");
      const picture = document.createElement("a");
      picture.className = "section-picture";
      picture.href = section.href;
      picture.setAttribute("aria-label", `Перейти в раздел: ${section.title}`);
      picture.append(
        makeImage(section.file, `Обложка раздела «${section.title}»`, 600, 800),
      );
      const heading = document.createElement("h2");
      heading.textContent = section.title;
      const hand = document.createElement("a");
      hand.className = "open-image-link";
      hand.href = section.href;
      hand.setAttribute("aria-label", `Открыть раздел: ${section.title}`);
      const button = new Image();
      button.src = "assets/buttons/open.webp";
      button.alt = "";
      button.decoding = "async";
      hand.append(button);
      article.append(picture, heading, hand);
      sectionCards.append(article);
    });
    const tape = home?.querySelector(".home-tape");
    if (tape) tape.after(sectionCards);
  }
  document
    .querySelectorAll("#cover-section, #covers")
    .forEach((section) => section.remove());
  (() => {
    const D = window.LIMB;
    const home = document.querySelector("#home");
    const paper = home?.querySelector(".paper-section");
    if (!D || !home || !paper) return;
    const source = D.art?.paper;
    if (!source) {
      console.error("Лимб: не указан путь art.paper в content.js.");
      return;
    }
    home.querySelectorAll(".home-tape").forEach((node) => node.remove());
    paper
      .querySelectorAll("[data-paper-error]")
      .forEach((node) => node.remove());
    paper.style.setProperty("background", "none", "important");
    paper
      .querySelectorAll(".combined-paper-image")
      .forEach((node) => node.remove());
    const img = document.createElement("img");
    img.className = "combined-paper-image";
    img.alt = "";
    img.loading = "eager";
    img.decoding = "async";
    img.addEventListener(
      "load",
      () => {
        img.width = img.naturalWidth;
        img.height = img.naturalHeight;
      },
      {
        once: true,
      },
    );
    img.addEventListener(
      "error",
      () => {
        paper.classList.add("combined-paper-failed");
        console.error(`Лимб: не загружен объединённый коллаж: ${source}`);
      },
      {
        once: true,
      },
    );
    paper.prepend(img);
    img.src = source;
    document.querySelector("#combined-paper-styles")?.remove();
  })();
})();
(() => {
  document.querySelector("#annotation-layout-fix")?.remove();
})();
(() => {
  document.querySelector("#timeline-disabled-fix")?.remove();
})();
(() => {
  const page = document.querySelector("#map-view");
  if (!page) return;
  const PATHS = {
    frame: "assets/frames/menu-karta.webp",
    buttonsDir: "assets/buttons/",
    zoomIn: "assets/buttons/zoom-in.webp",
    zoomOut: "assets/buttons/zoom-out.webp",
    baseMap: "assets/maps/Karta.webp",
    chapterMaps: {
      1: "assets/maps/Karta-po-glavam.webp",
      7: "assets/maps/Karta-po-glavam7.webp",
      8: "assets/maps/Karta-po-glavam8.webp",
      11: "assets/maps/Karta-po-glavam11.webp",
      17: "assets/maps/Karta-po-glavam17.webp",
      22: "assets/maps/Karta-po-glavam22.webp",
    },
  };
  const CHAPTERS = Object.keys(PATHS.chapterMaps)
    .map(Number)
    .sort((a, b) => a - b);
  const state = {
    chapter: null,
    scale: 1,
    x: 0,
    y: 0,
    drag: null,
  };
  page.innerHTML = `
    <h1>Карта Лимба</h1>

    <div class="lm-layout">
      <div class="lm-map-box">
        <div class="lm-map-area" tabindex="0"
             aria-label="Карта Лимба. Масштаб — кнопками плюс и минус,
             перемещение — перетаскиванием или стрелками.">
          <img class="lm-map" src="${PATHS.baseMap}"
               alt="Карта Лимба" draggable="false">
        </div>

        <img class="lm-frame" src="${PATHS.frame}"
             alt="" aria-hidden="true" draggable="false">

        <div class="lm-zoom">
          <button type="button" data-zoom="in" aria-label="Приблизить карту">
            <img src="${PATHS.zoomIn}" alt="" draggable="false">
          </button>
          <button type="button" data-zoom="out" aria-label="Отдалить карту">
            <img src="${PATHS.zoomOut}" alt="" draggable="false">
          </button>
        </div>
      </div>

      <ol class="lm-chapters" aria-label="Главы"></ol>
    </div>
  `;
  const box = page.querySelector(".lm-map-box");
  const area = page.querySelector(".lm-map-area");
  const map = page.querySelector(".lm-map");
  const frame = page.querySelector(".lm-frame");
  const list = page.querySelector(".lm-chapters");
  function fitFrame() {
    if (frame.naturalWidth && frame.naturalHeight) {
      box.style.aspectRatio = `${frame.naturalWidth} / ${frame.naturalHeight}`;
    }
  }
  frame.complete ? fitFrame() : frame.addEventListener("load", fitFrame);
  for (const i of CHAPTERS) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    const img = document.createElement("img");
    btn.type = "button";
    btn.className = "lm-chapter";
    btn.dataset.chapter = String(i);
    btn.setAttribute("aria-label", `Глава ${i}`);
    btn.setAttribute("aria-pressed", "false");
    img.src = `${PATHS.buttonsDir}glava${i}.webp`;
    img.alt = "";
    img.draggable = false;
    img.addEventListener("error", () => {
      console.warn(`Лимб: не найдена кнопка ${img.getAttribute("src")}`);
    });
    btn.append(img);
    li.append(btn);
    list.append(li);
  }
  function apply() {
    const maxX = (area.clientWidth * (state.scale - 1)) / 2;
    const maxY = (area.clientHeight * (state.scale - 1)) / 2;
    state.x = Math.max(-maxX, Math.min(maxX, state.x));
    state.y = Math.max(-maxY, Math.min(maxY, state.y));
    map.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
  }
  function zoom(delta) {
    state.scale = Math.max(1, Math.min(6, state.scale + delta));
    if (state.scale === 1) {
      state.x = 0;
      state.y = 0;
    }
    apply();
  }
  page.querySelectorAll("[data-zoom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      zoom(btn.dataset.zoom === "in" ? 0.5 : -0.5);
    });
  });
  area.addEventListener("pointerdown", (e) => {
    if (state.scale <= 1) return;
    state.drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      sx: state.x,
      sy: state.y,
    };
    area.setPointerCapture(e.pointerId);
  });
  area.addEventListener("pointermove", (e) => {
    const d = state.drag;
    if (!d || d.id !== e.pointerId) return;
    state.x = d.sx + e.clientX - d.x;
    state.y = d.sy + e.clientY - d.y;
    apply();
  });
  ["pointerup", "pointercancel"].forEach((t) =>
    area.addEventListener(t, () => {
      state.drag = null;
    }),
  );
  area.addEventListener("keydown", (e) => {
    const s = 48;
    if (e.key === "+" || e.key === "=") zoom(0.5);
    else if (e.key === "-") zoom(-0.5);
    else if (e.key === "ArrowLeft") state.x += s;
    else if (e.key === "ArrowRight") state.x -= s;
    else if (e.key === "ArrowUp") state.y += s;
    else if (e.key === "ArrowDown") state.y -= s;
    else return;
    e.preventDefault();
    apply();
  });
  window.addEventListener("resize", apply);
  function setChapter(n) {
    state.chapter = n;
    list.querySelectorAll(".lm-chapter").forEach((btn) => {
      const i = Number(btn.dataset.chapter);
      const active = i === n;
      const img = btn.querySelector("img");
      btn.setAttribute("aria-pressed", String(active));
      img.src = active
        ? `${PATHS.buttonsDir}glava${i}-active.webp`
        : `${PATHS.buttonsDir}glava${i}.webp`;
    });
    map.src = n ? PATHS.chapterMaps[n] : PATHS.baseMap;
    map.alt = n ? `Карта Лимба: маршрут главы ${n}` : "Карта Лимба";
    state.scale = 1;
    state.x = 0;
    state.y = 0;
    apply();
  }
  list.addEventListener("click", (e) => {
    const btn = e.target.closest(".lm-chapter");
    if (!btn || btn.disabled) return;
    const n = Number(btn.dataset.chapter);
    setChapter(state.chapter === n ? null : n);
  });
  map.addEventListener("error", () => {
    console.error(`Лимб: не найден файл карты ${map.getAttribute("src")}`);
  });
  function resetOnOpen() {
    if (location.hash.startsWith("#maps/limb")) setChapter(null);
  }
  window.addEventListener("hashchange", resetOnOpen);
  resetOnOpen();
  document.querySelector("#lm-styles")?.remove();
})();
(() => {
  const OPEN = "assets/buttons/open.webp";
  document.querySelectorAll(".person-card .hand-open-link").forEach((link) => {
    const img = link.querySelector("img");
    if (!img) return;
    img.src = OPEN;
    img.alt = "";
    link.classList.add("person-open-link");
  });
  document.querySelector("#person-open-styles")?.remove();
})();
("use strict");

(() => {
  const D = window.LIMB || {};
  const PATHS = {
    paper: D.art?.paper || "assets/decor/paper-sheet.webp",
    frame: "assets/frames/article-panel.webp",
    open: "assets/buttons/open.webp",
  };
  const paper = document.querySelector("#home .paper-section");
  if (paper && !paper.querySelector(".paper-art")) {
    const art = new Image();
    art.className = "paper-art";
    art.alt = "";
    art.decoding = "async";
    art.addEventListener(
      "load",
      () => {
        paper.style.setProperty(
          "--paper-ratio",
          `${art.naturalWidth} / ${art.naturalHeight}`,
        );
      },
      {
        once: true,
      },
    );
    art.src = PATHS.paper;
    paper.prepend(art);
  }
})();
(() => {
  if (document.getElementById("duty-schedule-script")) return;
  const script = document.createElement("script");
  script.id = "duty-schedule-script";
  script.src = "./duty-schedule.js?v=20261203-1";
  script.addEventListener(
    "error",
    () => {
      const note = document.createElement("p");
      note.textContent =
        "Не удалось загрузить график дежурств. Обновите страницу.";
      document.querySelector("#bible-menu")?.append(note);
    },
    {
      once: true,
    },
  );
  document.head.append(script);
})();

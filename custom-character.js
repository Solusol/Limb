"use strict";
(() => {
  if (document.querySelector("#custom-character")) return;
  ("use strict");
  (() => {
    const C = window.LIMB_CUSTOM_CHARACTER;
    const main = document.querySelector("#main");
    const grid = document.querySelector("#characters-grid");
    if (!C || !main || !grid || document.querySelector("#custom-character"))
      return;
    const base = C.base.replace(/\/?$/, "/");
    const path = (file) => base + file;
    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text !== undefined) n.textContent = text;
      return n;
    };
    const image = (file, cls, alt = "") => {
      const n = make("img", cls);
      n.alt = alt;
      n.decoding = "async";
      n.draggable = false;
      n.addEventListener(
        "error",
        () => {
          n.hidden = true;
          console.warn("Конструктор: не найден файл", path(file));
          if (n.parentElement?.classList.contains("cc-upload")) {
            if (!n.parentElement.querySelector(".cc-fallback")) {
              const t = make("span", "cc-fallback", "Загрузить фото");
              t.style.cssText =
                "display:block;color:#eee7d5;line-height:1.3;font-size:18px";
              n.parentElement.append(t);
            }
          }
        },
        { once: true },
      );
      n.src = path(file);
      return n;
    };
    // Только память текущего документа. Никакой записи и сетевой отправки анкеты.
    let state;
    const fresh = () => ({
      name: "",
      age: "",
      city: "",
      traits: "",
      icon: Math.min(1, C.icons.length - 1),
      main: "",
      secondary: "",
      stats: C.stats.map(() => 0),
    });
    state = fresh();
    const versions = { main: 0, secondary: 0 };
    const page = make("section", "page");
    page.id = "custom-character";
    page.hidden = true;
    page.setAttribute("aria-labelledby", "cc-title");
    const title = make("h1", "", "Создай себя в Лимбе");
    title.id = "cc-title";
    const tools = make("div", "cc-tools");
    const back = make("a", "back-link", "Все персонажи");
    back.href = "#characters";
    const reset = make("button", "", "Сбросить персонажа");
    reset.type = "button";
    tools.append(back, reset);
    const notice = make(
      "p",
      "cc-note",
      "Персонаж виден только тебе. После обновления страницы анкета и фотографии сбросятся. Нажми на иконку, чтобы выбрать другую; на ячейки шкал — чтобы задать уровень.",
    );
    const error = make("p", "cc-error");
    error.setAttribute("role", "status");
    const canvas = make("div", "cc-canvas");
    canvas.style.setProperty(
      "--cc-cross",
      `url(${JSON.stringify(path(C.assets.cross))})`,
    );
    canvas.append(image(C.assets.base, "cc-base"));
    const mainPhoto = make("img", "cc-main-photo");
    mainPhoto.alt = "Портрет твоего персонажа";
    mainPhoto.hidden = true;
    canvas.append(mainPhoto, image(C.assets.frame, "cc-frame"));
    const photoInput = {};
    function uploadButton(slot, cls) {
      const input = make("input");
      input.type = "file";
      input.accept = "image/jpeg,image/png,image/webp";
      input.hidden = true;
      photoInput[slot] = input;
      const button = make("button", "cc-upload " + cls);
      button.type = "button";
      button.setAttribute(
        "aria-label",
        slot === "main"
          ? "Выбрать или заменить портрет"
          : "Выбрать или заменить вторую фотографию",
      );
      button.append(
        image(C.assets.upload, "cc-normal"),
        image(C.assets.uploadHover, "cc-hover"),
      );
      button.addEventListener("click", () => input.click());
      input.addEventListener("change", () =>
        selectPhoto(slot, input.files?.[0]),
      );
      page.append(input);
      return button;
    }
    const mainUpload = uploadButton("main", "cc-main-upload");
    canvas.append(mainUpload);
    const stats = make("div", "cc-stats");
    const cells = [];
    C.stats.forEach((stat, i) => {
      const row = make("div", "cc-stat");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", stat.label);
      row.append(image(stat.file, "cc-stat-art"));
      const line = make("div", "cc-cells");
      cells[i] = [];
      for (let level = 1; level <= 10; level++) {
        const button = make("button", "cc-cell");
        button.type = "button";
        button.setAttribute(
          "aria-label",
          `${stat.label}: ${level} из 10; повторное нажатие на текущий уровень — сброс`,
        );
        button.addEventListener("click", () => {
          state.stats[i] = state.stats[i] === level ? 0 : level;
          syncStats();
        });
        cells[i].push(button);
        line.append(button);
      }
      row.append(line);
      stats.append(row);
    });
    canvas.append(stats);
    const iconButton = make("button", "cc-icon-select");
    iconButton.type = "button";
    iconButton.setAttribute("aria-label", "Выбрать иконку персонажа");
    const iconImage = make("img");
    iconImage.alt = "Выбранная иконка";
    iconButton.append(iconImage);
    canvas.append(iconButton);
    const fields = make("div", "cc-data");
    const inputs = {};
    [
      ["name", "Имя Фамилия", 80],
      ["age", "Возраст (дд месяц гггг)", 80],
      ["city", "Город, страна", 100],
      ["traits", "Знак зодиака, MBTI", 80],
    ].forEach(([key, label, max]) => {
      const input = make("input");
      input.type = "text";
      input.placeholder = label;
      input.setAttribute("aria-label", label);
      input.maxLength = max;
      input.autocomplete = "off";
      input.name = "cc-" + key;
      input.addEventListener("input", () => {
        state[key] = input.value;
        syncCard();
      });
      inputs[key] = input;
      fields.append(input);
    });
    canvas.append(fields);
    const secondary = make("div", "cc-secondary");
    const secondPhoto = make("img", "cc-secondary-photo");
    secondPhoto.alt = "Дополнительная фотография персонажа";
    secondPhoto.hidden = true;
    secondary.append(secondPhoto, uploadButton("secondary", ""));
    canvas.append(secondary);
    page.append(title, tools, notice, error, canvas);
    main.append(page);

    const card = make("article", "person-card");
    card.id = "cc-card";
    const cardArt = make("a", "cc-card-art");
    cardArt.href = "#custom-character";
    cardArt.setAttribute("aria-label", "Создать своего персонажа");
    const cardPhoto = make("img", "cc-card-photo");
    cardPhoto.alt = "Твой персонаж";
    cardPhoto.hidden = true;
    const placeholder = image(C.assets.upload, "cc-card-placeholder");
    cardArt.append(
      cardPhoto,
      image(C.assets.frame, "cc-card-frame"),
      placeholder,
    );
    const cardName = make("h2", "", "Ввести имя");
    const cardOpen = make("a", "cc-card-open", "Открыть");
    cardOpen.href = "#custom-character";
    card.append(cardArt, cardName, cardOpen);
    grid.append(card);

    const dialog = make("dialog");
    dialog.id = "cc-icons";
    dialog.setAttribute("aria-label", "Выбор иконки персонажа");
    const close = make("button", "cc-close", "Закрыть");
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    const iconGrid = make("div", "cc-icon-grid");
    const iconChoices = [];
    C.icons.forEach((file, i) => {
      const b = make("button", "cc-icon-choice");
      b.type = "button";
      b.setAttribute("aria-label", `Иконка ${i + 1}`);
      b.append(image(file, ""));
      b.addEventListener("click", () => {
        state.icon = i;
        syncIcon();
        dialog.close();
      });
      iconChoices.push(b);
      iconGrid.append(b);
    });
    dialog.append(close, iconGrid);
    document.body.append(dialog);
    iconButton.addEventListener("click", () => {
      if (!dialog.open) dialog.showModal();
    });
    function syncIcon() {
      const file = C.icons[state.icon];
      if (file) iconImage.src = path(file);
      iconChoices.forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === state.icon)),
      );
    }
    function syncStats() {
      cells.forEach((row, i) =>
        row.forEach((b, j) =>
          b.setAttribute("aria-pressed", String(j < state.stats[i])),
        ),
      );
    }
    function showPhoto(img, url) {
      img.hidden = !url;
      if (url) img.src = url;
      else img.removeAttribute("src");
    }
    function syncCard() {
      cardName.textContent = state.name.trim() || "Ввести имя";
      showPhoto(cardPhoto, state.main);
      placeholder.hidden = Boolean(state.main);
      cardArt.setAttribute(
        "aria-label",
        state.name.trim()
          ? `Открыть своего персонажа: ${state.name.trim()}`
          : "Создать своего персонажа",
      );
    }
    function syncPhotos() {
      showPhoto(mainPhoto, state.main);
      showPhoto(secondPhoto, state.secondary);
      mainUpload.classList.toggle("cc-filled", Boolean(state.main));
      secondary.classList.toggle("cc-filled", Boolean(state.secondary));
      syncCard();
    }
    async function selectPhoto(slot, file) {
      if (!file) return;
      const ticket = ++versions[slot];
      error.textContent = "";
      photoInput[slot].value = "";
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 15 * 1024 * 1024
      ) {
        error.textContent = "Выбери JPEG, PNG или WebP размером до 15 МБ.";
        return;
      }
      const url = URL.createObjectURL(file);
      try {
        await new Promise((resolve, reject) => {
          const test = new Image();
          test.onload = resolve;
          test.onerror = reject;
          test.src = url;
        });
        if (ticket !== versions[slot]) {
          URL.revokeObjectURL(url);
          return;
        }
        const previous = state[slot];
        state[slot] = url;
        syncPhotos();
        if (previous) URL.revokeObjectURL(previous);
      } catch {
        URL.revokeObjectURL(url);
        if (ticket === versions[slot])
          error.textContent =
            "Не удалось открыть изображение. Попробуй другой файл.";
      }
    }
    reset.addEventListener("click", () => {
      if (
        !window.confirm(
          "Сбросить анкету, фотографии и характеристики персонажа?",
        )
      )
        return;
      versions.main++;
      versions.secondary++;
      if (state.main) URL.revokeObjectURL(state.main);
      if (state.secondary) URL.revokeObjectURL(state.secondary);
      state = fresh();
      Object.values(inputs).forEach((input) => {
        input.value = "";
      });
      Object.values(photoInput).forEach((input) => {
        input.value = "";
      });
      error.textContent = "Персонаж сброшен.";
      syncIcon();
      syncStats();
      syncPhotos();
    });
    function route() {
      const active = location.hash.split("/")[0] === "#custom-character";
      page.hidden = !active;
      if (!active) {
        if (dialog.open) dialog.close();
        return;
      }
      main.querySelectorAll(".page").forEach((section) => {
        section.hidden = section !== page;
      });
      document.body.dataset.page = "character";
      document.title = "Лимб — Создай себя";
      document.querySelectorAll(".site-header nav a").forEach((a) => {
        if (a.hash === "#characters") a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    }
    window.addEventListener("hashchange", route);
    syncIcon();
    syncStats();
    syncPhotos();
    route();
  })();
  ("use strict");
  (() => {
    const card = document.querySelector("#cc-card");
    const page = document.querySelector("#custom-character");
    const C = window.LIMB_CUSTOM_CHARACTER;
    if (
      !card ||
      !page ||
      !C ||
      document.querySelector("#cc-gallery-fix-styles")
    )
      return;
    const oldArt = card.querySelector(".cc-card-art");
    const mainPhoto = page.querySelector(".cc-main-photo");
    const profileName = page.querySelector('.cc-data input[name="cc-name"]');
    const fileInput = page.querySelector('input[type="file"]');
    const photo = card.querySelector(".cc-card-photo");
    const frame = card.querySelector(".cc-card-frame");
    if (!oldArt || !mainPhoto || !profileName || !fileInput || !photo || !frame)
      return;
    const path = (file) => C.base.replace(/\/?$/, "/") + file;
    const art = document.createElement("div");
    art.className = "cc-card-art cc-gallery-art";
    art.setAttribute("aria-label", "Портрет твоего персонажа");
    const underlay = new Image();
    underlay.className = "cc-gallery-underlay";
    underlay.alt = "";
    underlay.draggable = false;
    underlay.src = "assets/frames/portrait.webp";
    art.append(underlay, photo, frame);
    oldArt.replaceWith(art);
    const upload = document.createElement("button");
    upload.type = "button";
    upload.className = "cc-gallery-upload";
    upload.setAttribute("aria-label", "Загрузить фотографию персонажа");
    const normal = new Image();
    normal.alt = "";
    normal.className = "cc-gallery-normal";
    normal.src = path(C.assets.upload);
    const hover = new Image();
    hover.alt = "";
    hover.className = "cc-gallery-hover";
    hover.src = path(C.assets.uploadHover);
    hover.addEventListener(
      "error",
      () => {
        hover.src = normal.src;
        hover.style.filter = "brightness(.7)";
      },
      {
        once: true,
      },
    );
    upload.append(normal, hover);
    art.append(upload);
    upload.addEventListener("pointerdown", () =>
      upload.classList.add("cc-pressed"),
    );
    ["pointerup", "pointercancel", "blur"].forEach((type) =>
      upload.addEventListener(type, () =>
        upload.classList.remove("cc-pressed"),
      ),
    );
    upload.addEventListener("click", () => fileInput.click());
    const heading = document.createElement("h2");
    heading.className = "cc-name-heading";
    const name = document.createElement("input");
    name.type = "text";
    name.className = "cc-gallery-name";
    name.placeholder = "Ввести имя";
    name.maxLength = 80;
    name.autocomplete = "off";
    name.setAttribute("aria-label", "Имя твоего персонажа");
    name.value = profileName.value;
    heading.append(name);
    card.querySelector("h2").replaceWith(heading);
    name.addEventListener("input", () => {
      profileName.value = name.value;
      profileName.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
    });
    name.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        name.blur();
      }
    });
    profileName.addEventListener("input", () => {
      name.value = profileName.value;
    });
    const open = card.querySelector(".cc-card-open");
    if (open) {
      open.classList.add("cc-exact-open");
      open.setAttribute("aria-label", "Открыть профайл своего персонажа");
      const img = new Image();
      img.alt = "Открыть";
      img.draggable = false;
      img.src = "assets/buttons/open.webp";
      open.replaceChildren(img);
    }
    const message = document.createElement("p");
    message.className = "cc-gallery-message";
    message.setAttribute("role", "status");
    card.append(message);
    const profileError = page.querySelector(".cc-error");
    function mirror() {
      const url = mainPhoto.getAttribute("src");
      const ready = Boolean(url && !mainPhoto.hidden);
      if (ready) {
        if (photo.getAttribute("src") !== url) photo.src = url;
        photo.hidden = false;
      } else {
        photo.hidden = true;
        photo.removeAttribute("src");
      }
      art.classList.toggle("cc-photo-ready", ready);
      upload.hidden = ready;
      if (name.value !== profileName.value) name.value = profileName.value;
      message.textContent = profileError?.textContent || "";
    }
    new MutationObserver(mirror).observe(mainPhoto, {
      attributes: true,
      attributeFilter: ["src", "hidden"],
    });
    if (profileError)
      new MutationObserver(mirror).observe(profileError, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    const reference = () =>
      [...document.querySelectorAll("#characters-grid .person-card")]
        .filter((n) => n !== card)
        .map((n) => n.querySelector(".portrait"))
        .find(Boolean);
    function matchGeometry() {
      const ref = reference();
      if (!ref) return;
      const rect = ref.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      art.style.setProperty(
        "--cc-gallery-ratio",
        `${rect.width} / ${rect.height}`,
      );
      const ownWidth = art.getBoundingClientRect().width;
      if (ownWidth > 0)
        art.style.setProperty(
          "--cc-gallery-height",
          `${(ownWidth * rect.height) / rect.width}px`,
        );
      const otherFrame = ref.querySelector(".portrait-frame");
      if (otherFrame) {
        const fr = otherFrame.getBoundingClientRect();
        if (fr.width > 0 && fr.height > 0) {
          frame.style.left = `${((fr.left - rect.left) / rect.width) * 100}%`;
          frame.style.top = `${((fr.top - rect.top) / rect.height) * 100}%`;
          frame.style.width = `${(fr.width / rect.width) * 100}%`;
          frame.style.height = `${(fr.height / rect.height) * 100}%`;
          if (otherFrame.currentSrc || otherFrame.src)
            frame.src = otherFrame.currentSrc || otherFrame.src;
        }
      }
      const article = ref.closest(".person-card");
      const otherOpen = article?.querySelector(
        'a.image-button[href^="#character/"]',
      );
      if (open && otherOpen) {
        const w = otherOpen.getBoundingClientRect().width;
        if (w > 0) open.style.setProperty("--cc-open-width", `${w}px`);
      }
    }
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(matchGeometry);
      const ref = reference();
      if (ref) observer.observe(ref);
      observer.observe(card);
    }
    window.addEventListener("resize", matchGeometry);
    window.addEventListener("hashchange", () =>
      requestAnimationFrame(matchGeometry),
    );
    document.addEventListener(
      "load",
      (event) => {
        if (
          event.target instanceof HTMLImageElement &&
          event.target.closest("#characters-grid") &&
          !card.contains(event.target)
        )
          matchGeometry();
      },
      true,
    );
    matchGeometry();
    mirror();
  })();
  (() => {
    const card = document.querySelector("#cc-card");
    if (!card) return;
    let scheduled = false;
    function set(element, property, value) {
      element.style.setProperty(property, value, "important");
    }
    function alignCard() {
      scheduled = false;
      const grid = card.closest("#characters-grid");
      if (!grid || !card.getBoundingClientRect().width) return;
      const reference = [...grid.querySelectorAll(".person-card")]
        .filter((item) => item !== card)
        .reverse()
        .find((item) => item.getBoundingClientRect().width > 0);
      if (!reference) return;
      const referenceName = reference.querySelector("h2");
      const heading = card.querySelector(".cc-name-heading");
      const input = card.querySelector(".cc-gallery-name");
      const button = card.querySelector(".cc-card-open");
      const referenceButton = [...reference.querySelectorAll("a")].find(
        (link) =>
          !link.classList.contains("portrait") &&
          link.getAttribute("href")?.startsWith("#character/"),
      );
      if (!referenceName || !heading || !input || !button || !referenceButton) {
        return;
      }
      const nameStyle = getComputedStyle(referenceName);
      const nameRect = referenceName.getBoundingClientRect();
      const buttonRect = referenceButton.getBoundingClientRect();
      if (!nameRect.height || !buttonRect.width || !buttonRect.height) {
        return;
      }
      set(heading, "display", "block");
      set(heading, "box-sizing", "border-box");
      set(heading, "height", `${nameRect.height}px`);
      set(heading, "min-height", "0");
      set(heading, "padding", "0");
      set(heading, "border", "0");
      set(heading, "margin-top", nameStyle.marginTop);
      set(heading, "margin-bottom", nameStyle.marginBottom);
      set(heading, "font-family", nameStyle.fontFamily);
      set(heading, "font-size", nameStyle.fontSize);
      set(heading, "font-weight", nameStyle.fontWeight);
      set(heading, "line-height", nameStyle.lineHeight);
      set(input, "display", "block");
      set(input, "box-sizing", "border-box");
      set(input, "width", "100%");
      set(input, "height", "100%");
      set(input, "min-height", "0");
      set(input, "margin", "0");
      set(input, "padding", "0");
      set(input, "border", "0");
      set(input, "font", "inherit");
      set(input, "line-height", nameStyle.lineHeight);
      set(button, "display", "block");
      set(button, "box-sizing", "border-box");
      set(button, "width", `${buttonRect.width}px`);
      set(button, "height", `${buttonRect.height}px`);
      set(button, "min-height", "0");
      set(button, "margin", "0");
      set(button, "padding", "0");
      set(button, "border", "0");
      const buttonImage = button.querySelector("img");
      if (buttonImage) {
        set(buttonImage, "display", "block");
        set(buttonImage, "width", "100%");
        set(buttonImage, "height", "100%");
        set(buttonImage, "object-fit", "contain");
      }
      set(heading, "position", "relative");
      set(heading, "top", "0px");
      set(button, "position", "relative");
      set(button, "top", "0px");
      const referenceTop = reference.getBoundingClientRect().top;
      const cardTop = card.getBoundingClientRect().top;
      const nameOffset =
        referenceName.getBoundingClientRect().top -
        referenceTop -
        (heading.getBoundingClientRect().top - cardTop);
      set(heading, "top", `${nameOffset}px`);
      const buttonOffset =
        referenceButton.getBoundingClientRect().top -
        referenceTop -
        (button.getBoundingClientRect().top - cardTop);
      set(button, "top", `${buttonOffset}px`);
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(alignCard);
    }
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    document.addEventListener(
      "load",
      (event) => {
        if (
          event.target instanceof HTMLImageElement &&
          event.target.closest("#characters-grid")
        ) {
          schedule();
        }
      },
      true,
    );
    if ("ResizeObserver" in window) {
      const grid = card.closest("#characters-grid");
      if (grid) {
        const observer = new ResizeObserver(schedule);
        observer.observe(grid);
      }
    }
    if (document.fonts?.ready) {
      document.fonts.ready.then(schedule);
    }
    schedule();
  })();
  (() => {
    if (document.querySelector("#cc-open-color-filters")) return;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.id = "cc-open-color-filters";
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.cssText =
      "position:absolute;width:0;height:0;" +
      "overflow:hidden;pointer-events:none;";
    const defs = document.createElementNS(NS, "defs");
    function addColorFilter(id, color) {
      const filter = document.createElementNS(NS, "filter");
      filter.id = id;
      filter.setAttribute("x", "0%");
      filter.setAttribute("y", "0%");
      filter.setAttribute("width", "100%");
      filter.setAttribute("height", "100%");
      filter.setAttribute("color-interpolation-filters", "sRGB");
      const flood = document.createElementNS(NS, "feFlood");
      flood.setAttribute("flood-color", color);
      flood.setAttribute("flood-opacity", "1");
      flood.setAttribute("result", "buttonColor");
      const composite = document.createElementNS(NS, "feComposite");
      composite.setAttribute("in", "buttonColor");
      composite.setAttribute("in2", "SourceAlpha");
      composite.setAttribute("operator", "in");
      filter.append(flood, composite);
      defs.append(filter);
    }
    addColorFilter("cc-open-normal-color", "#FFFFFF");
    addColorFilter("cc-open-hover-color", "#5D6444");
    svg.append(defs);
    document.body.append(svg);
  })();
  ("use strict");
  (() => {
    const page = document.querySelector("#custom-character");
    const canvas = page?.querySelector(".cc-canvas");
    if (!page || !canvas || document.querySelector("#cc-profile-polish-styles"))
      return;
    const heading = page.querySelector("#cc-title");
    if (heading) heading.textContent = "Персонажи";
    page.classList.add("character-page");
    const note = page.querySelector(".cc-note");
    if (note) note.hidden = true;
    const tools = page.querySelector(".cc-tools");
    if (tools) tools.hidden = true;
    const border = new Image();
    border.alt = "";
    border.draggable = false;
    border.className = "cc-profile-border";
    border.src = "assets/frames/character-sheet.webp";
    canvas.append(border);
    const error = page.querySelector(".cc-error");
    if (error) page.append(error);
    const statImages = [...page.querySelectorAll(".cc-stat-art")];
    function setRatio(img) {
      if (img.naturalWidth && img.naturalHeight)
        img.parentElement.style.setProperty(
          "--cc-stat-ratio",
          `${img.naturalWidth} / ${img.naturalHeight}`,
        );
    }
    function fitStats() {
      const stats = page.querySelector(".cc-stats");
      if (!stats || !canvas.getBoundingClientRect().width) return;
      const cr = canvas.getBoundingClientRect();
      const maxHeight = cr.height * 0.37;
      let width = cr.width * 0.255;
      const ratios = statImages.map((img) =>
        img.naturalWidth && img.naturalHeight
          ? img.naturalHeight / img.naturalWidth
          : 0.25,
      );
      const sum = ratios.reduce((a, b) => a + b, 0);
      const gap = cr.width * 0.018;
      const space = gap * Math.max(0, ratios.length - 1);
      if (sum && width * sum + space > maxHeight)
        width = Math.max(1, (maxHeight - space) / sum);
      stats.style.width = `${width}px`;
      stats.style.gap = `${gap}px`;
    }
    statImages.forEach((img) => {
      if (img.complete) setRatio(img);
      img.addEventListener("load", () => {
        setRatio(img);
        fitStats();
      });
    });
    function matchHeading() {
      const ref =
        document.querySelector("#character > h1") ||
        document.querySelector("#characters > h1");
      if (!ref || !heading) return;
      const cs = getComputedStyle(ref);
      for (const p of [
        "font-family",
        "font-size",
        "font-weight",
        "line-height",
        "letter-spacing",
        "text-transform",
        "color",
        "margin-top",
        "margin-bottom",
      ])
        heading.style.setProperty(p, cs.getPropertyValue(p));
    }
    const secondary = page.querySelector(".cc-secondary");
    const photo = secondary?.querySelector(".cc-secondary-photo");
    function syncPhoto() {
      if (!secondary || !photo) return;
      const ready = Boolean(photo.getAttribute("src") && !photo.hidden);
      secondary.classList.toggle("cc-photo-movable", ready);
      if (ready) {
        photo.draggable = false;
        secondary.tabIndex = 0;
        secondary.setAttribute("role", "group");
      } else {
        secondary.removeAttribute("tabindex");
        secondary.removeAttribute("role");
        secondary.removeAttribute("aria-label");
        secondary.classList.remove("cc-dragging");
      }
    }
    if (secondary && photo) {
      new MutationObserver(syncPhoto).observe(photo, {
        attributes: true,
        attributeFilter: ["src", "hidden"],
      });
      syncPhoto();
    }
    function update() {
      matchHeading();
      fitStats();
    }
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", () => requestAnimationFrame(update));
    if ("ResizeObserver" in window)
      new ResizeObserver(fitStats).observe(canvas);
    if (document.fonts?.ready) document.fonts.ready.then(update);
    update();
  })();
  ("use strict");
  (() => {
    const page = document.querySelector("#custom-character");
    const canvas = page?.querySelector(".cc-canvas");
    const secondary = page?.querySelector(".cc-secondary");
    const button = secondary?.querySelector(".cc-upload");
    const fields = page?.querySelector(".cc-data");
    const C = window.LIMB_CUSTOM_CHARACTER;
    if (
      !canvas ||
      !secondary ||
      !button ||
      !fields ||
      !C ||
      document.querySelector("#cc-panel-button-styles")
    )
      return;
    let panel = canvas.querySelector(".cc-separate-panel");
    if (!panel) {
      panel = new Image();
      panel.alt = "";
      panel.draggable = false;
      panel.className = "cc-separate-panel";
      panel.src = "assets/sozdai-sebya/Rectangle%2016.webp";
      canvas.append(panel);
    }
    const base = C.base.replace(/\/?$/, "/");
    function picture(file, cls) {
      const img = new Image();
      img.alt = "";
      img.className = cls;
      img.draggable = false;
      img.src = base + file;
      return img;
    }
    const normal = picture(C.assets.upload, "cc-normal");
    const hover = picture(C.assets.uploadHover, "cc-hover");
    button.classList.remove("cc-live-upload");
    button.classList.add("cc-image-upload");
    button.replaceChildren(normal, hover);
    hover.addEventListener(
      "error",
      () => {
        hover.src = normal.src;
        hover.style.filter = "brightness(.7)";
      },
      {
        once: true,
      },
    );
  })();
  ("use strict");
  (() => {
    const page = document.querySelector("#custom-character");
    const canvas = page?.querySelector(".cc-canvas");
    const panel = page?.querySelector(".cc-separate-panel");
    const fields = page?.querySelector(".cc-data");
    const holder = page?.querySelector(".cc-secondary");
    const photo = holder?.querySelector(".cc-secondary-photo");
    if (
      !canvas ||
      !panel ||
      !fields ||
      !holder ||
      !photo ||
      page.dataset.ccPhotoSizing
    )
      return;
    page.dataset.ccPhotoSizing = "true";
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    let source = "",
      position = null,
      zoom = 1,
      drag = null,
      queued = false;
    const handles = [];
    for (const corner of ["nw", "ne", "sw", "se"]) {
      const span = document.createElement("span");
      span.className = "cc-photo-corner";
      span.dataset.corner = corner;
      span.tabIndex = -1;
      span.setAttribute("role", "slider");
      span.setAttribute(
        "aria-label",
        "Размер фото: потяни угол или используй стрелки",
      );
      span.setAttribute("aria-valuemin", "25");
      span.setAttribute("aria-valuemax", "200");
      holder.append(span);
      handles.push(span);
    }
    function rects() {
      const c = canvas.getBoundingClientRect(),
        p = panel.getBoundingClientRect(),
        f = fields.getBoundingClientRect();
      if (!c.width || !c.height || !p.width) return null;
      return {
        c,
        p,
        f,
        gap: Math.max(0, f.left - p.left),
      };
    }
    function geometry(nw, nh, aw, ah, z) {
      const base = Math.min(1, Math.max(1, aw) / nw, Math.max(1, ah) / nh);
      return {
        width: nw * base * z,
        height: nh * base * z,
      };
    }
    function update() {
      queued = false;
      const r = rects();
      if (!r) return;
      const { c, p, f, gap } = r;
      const current = photo.getAttribute("src") || "";
      const ready = Boolean(current && !photo.hidden);
      handles.forEach((h) => {
        h.tabIndex = ready ? 0 : -1;
        h.setAttribute("aria-valuenow", String(Math.round(zoom * 100)));
      });
      if (!ready) {
        source = "";
        position = null;
        zoom = 1;
        drag = null;
        holder.classList.remove("cc-dragging");
        holder.style.removeProperty("width");
        holder.style.removeProperty("height");
        const width = holder.getBoundingClientRect().width;
        holder.style.setProperty(
          "left",
          `${p.right - c.left - gap - width}px`,
          "important",
        );
        holder.style.removeProperty("top");
        const last = fields.querySelector("input:last-child");
        if (last) {
          const height = holder.getBoundingClientRect().height;
          holder.style.setProperty(
            "top",
            `${last.getBoundingClientRect().bottom - c.top - height}px`,
            "important",
          );
        }
        return;
      }
      if (!photo.complete || !photo.naturalWidth || !photo.naturalHeight)
        return;
      const left = p.left - c.left,
        right = p.right - c.left,
        top = p.top - c.top,
        bottom = p.bottom - c.top;
      const aw = Math.max(1, p.right - gap - f.right - gap * 0.35),
        ah = Math.max(1, p.height - gap * 2);
      if (source !== current || !position) {
        source = current;
        zoom = 1;
        const initial = geometry(
          photo.naturalWidth,
          photo.naturalHeight,
          aw,
          ah,
          1,
        );
        position = {
          x: (right - gap - initial.width / 2) / c.width,
          y: (top + p.height / 2) / c.height,
        };
      }
      const size = geometry(
        photo.naturalWidth,
        photo.naturalHeight,
        aw,
        ah,
        zoom,
      );
      holder.style.setProperty("width", `${size.width}px`, "important");
      holder.style.setProperty("height", `${size.height}px`, "important");
      const margin = Math.min(gap * 0.4, p.width * 0.03, p.height * 0.03);
      const cx = clamp(position.x * c.width, left + margin, right - margin);
      const cy = clamp(position.y * c.height, top + margin, bottom - margin);
      position = {
        x: cx / c.width,
        y: cy / c.height,
      };
      holder.style.setProperty("left", `${cx - size.width / 2}px`, "important");
      holder.style.setProperty("top", `${cy - size.height / 2}px`, "important");
      holder.tabIndex = 0;
      photo.draggable = false;
      holder.setAttribute(
        "aria-label",
        "Фото: перетаскивай для перемещения, тяни за угол для размера. Стрелки — перемещение, плюс и минус — размер.",
      );
      handles.forEach((h) =>
        h.setAttribute("aria-valuenow", String(Math.round(zoom * 100))),
      );
    }
    function schedule() {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }
    function resizeFactor(w, h, sx, sy, dx, dy) {
      return 1 + (sx * w * dx + sy * h * dy) / (w * w + h * h);
    }
    holder.addEventListener(
      "pointerdown",
      (event) => {
        if (
          !position ||
          event.button !== 0 ||
          event.target.closest("button") ||
          drag
        )
          return;
        const r = rects();
        if (!r) return;
        const corner = event.target.closest(".cc-photo-corner")?.dataset.corner;
        const hr = holder.getBoundingClientRect();
        event.stopImmediatePropagation();
        event.preventDefault();
        drag = {
          id: event.pointerId,
          px: event.clientX,
          py: event.clientY,
          start: {
            ...position,
          },
          zoom,
          c: r.c,
          w: hr.width,
          h: hr.height,
          corner,
        };
        if (corner) {
          drag.sx = corner.includes("e") ? 1 : -1;
          drag.sy = corner.includes("s") ? 1 : -1;
          drag.ax = position.x * r.c.width - (drag.sx * hr.width) / 2;
          drag.ay = position.y * r.c.height - (drag.sy * hr.height) / 2;
        }
        holder.setPointerCapture(event.pointerId);
        holder.classList.add("cc-dragging");
      },
      true,
    );
    holder.addEventListener(
      "pointermove",
      (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        event.stopImmediatePropagation();
        event.preventDefault();
        const dx = event.clientX - drag.px,
          dy = event.clientY - drag.py;
        if (drag.corner) {
          const factor = resizeFactor(drag.w, drag.h, drag.sx, drag.sy, dx, dy);
          zoom = clamp(drag.zoom * factor, 0.25, 2);
          const ratio = zoom / drag.zoom;
          position = {
            x: (drag.ax + (drag.sx * drag.w * ratio) / 2) / drag.c.width,
            y: (drag.ay + (drag.sy * drag.h * ratio) / 2) / drag.c.height,
          };
        } else {
          position = {
            x: drag.start.x + dx / drag.c.width,
            y: drag.start.y + dy / drag.c.height,
          };
        }
        update();
      },
      true,
    );
    function finish(event) {
      if (!drag || drag.id !== event.pointerId) return;
      event.stopImmediatePropagation();
      if (event.type === "pointercancel") {
        position = drag.start;
        zoom = drag.zoom;
      }
      drag = null;
      holder.classList.remove("cc-dragging");
      if (holder.hasPointerCapture(event.pointerId))
        holder.releasePointerCapture(event.pointerId);
      update();
    }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) =>
      holder.addEventListener(type, finish, true),
    );
    holder.addEventListener(
      "keydown",
      (event) => {
        if (!position) return;
        const onHandle = Boolean(event.target.closest(".cc-photo-corner"));
        if (
          onHandle &&
          [
            "ArrowUp",
            "ArrowRight",
            "ArrowDown",
            "ArrowLeft",
            "+",
            "=",
            "-",
          ].includes(event.key)
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
          const increase = ["ArrowUp", "ArrowRight", "+", "="].includes(
            event.key,
          );
          zoom = clamp(zoom + (increase ? 0.05 : -0.05), 0.25, 2);
          update();
          return;
        }
        const delta = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        }[event.key];
        if (delta) {
          const r = rects();
          if (!r) return;
          event.stopImmediatePropagation();
          event.preventDefault();
          const step = event.shiftKey ? 20 : 5;
          position.x += (delta[0] * step) / r.c.width;
          position.y += (delta[1] * step) / r.c.height;
          update();
        } else if (["+", "=", "-"].includes(event.key)) {
          event.stopImmediatePropagation();
          event.preventDefault();
          zoom = clamp(zoom + (event.key === "-" ? -0.05 : 0.05), 0.25, 2);
          update();
        }
      },
      true,
    );
    new MutationObserver(schedule).observe(photo, {
      attributes: true,
      attributeFilter: ["src", "hidden"],
    });
    photo.addEventListener("load", schedule);
    if ("ResizeObserver" in window) {
      const o = new ResizeObserver(schedule);
      o.observe(canvas);
      o.observe(fields);
    }
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    if (document.fonts?.ready) document.fonts.ready.then(schedule);
    schedule();
  })();
})();

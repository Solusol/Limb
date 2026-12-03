"use strict";

(() => {
  if (document.getElementById("duty-schedule")) return;
  const main = document.getElementById("main");
  const menu = document.getElementById("bible-menu");
  if (!main || !menu) return;
  const D = window.LIMB || {};

  // XLSX snapshot: October, November, December. Day = array index + 1.
  // Each row has kitchen|watch|expedition; comma separates people,
  // semicolon preserves expedition groups. The empty dictionary entry is blank.
  const data = {"people":["Йеджи","Чонин","Лиа","Хёнджин","","Джисон","Черён","Чан","Юна","Сынмин","Уджин","Чанбин","Рюджин","Феликс","—","Минхо","Чанб"],"months":[{"name":"Октябрь","days":["0,1|2,3|4","5,6|7,0|4","8,9|1,10|4","7,11|9,5|12,3,13","12,10|6,11|4","13,3|8,12|4","2,1|13,3|4","0,5|2,7|4","6,9|0,10|4","8,7|1,5|4","10,12|6,13|11,8,9","11,3|9,12|4","13,2|11,8|4","1,0|3,2|4","5,6|7,10|4","9,8|0,5|4","7,10|12,3|4","13,5|14|9,1,10","8,2|13,9|4","12,3|5,15|4","11,1|8,2|4","15,0|7,12|4","6,9|15,0|4","7,13|6,11|4","15,2|13,9|4","12,3|15,8|4","11,5|3,2|4","15,8|5,12|4","1,0|15,7|","9,6|0,11|4","15,7|6,13|4"]},{"name":"Ноябрь","days":["2,3|9,8|4","13,12|1,6|4","9,7|2,7|15,13,12,8;11,3,5,0","11,15|1,3|4","5,8|15,12|4","1,0|11,13|4","2,3|9,8|15,7,6,1,5","0,12|1,5|4","6,13|0,15|4","9,7|1,6|4","11,15|7,2|4","8,5|3,12|4","1,2|9,11|4","3,12|8,0|4","6,11|15,1|5,13,3,2","13,0|5,6|4","15,16|13,2|4","9,5|7,3|4","8,2|12,9|4","1,3|11,8|4","12,6|0,15|4","11,13|1,6|4","15,5|13,2|4","7,9|5,3|11,15,0,6","0,2|7,12|4","8,3|9,11|4","1,6|8,15|4","12,13|0,1|4","11,15|13,5|4","7,0|6,3|12,2,9,8"]},{"name":"Декабрь","days":["5,9|2,7|4","3,8|12,9|4","2,1|11,8|4","6,13|15,0|4","12,11|5,13|4","7,9|3,2|15,1,0,6","15,0|1,6|4","5,8|7,12|4","3,1|9,8|4","2,13|11,15|4","6,12|0,13|4","11,7|7,11|15,5,8,2,1","8,0|1,0|12,6,9,3,13","9,3|8,2|7,15,5,13","1,6|3,11|7,5,9,0,12,15,13","15,5|6,12|4","2,13|5,9|4","12,11|15,13|4","7,8|1,5|4","15,0|7,3|4","9,6|0,12|11,2,1,8","3,1|2,8|4","5,13|6,9|4","2,12|15,13|4","11,8|1,5|4","15,7|11,3|4","0,9|7,12|4","1,13|8,2|11,6,3,0","6,3|0,9|4","5,2|6,13|4","12,11|15,5|4"]}]};
  const dateMonths = ["октября", "ноября", "декабря"];
  let monthIndex = 0;
  const pagers = [];
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  function decodeCell(cell) {
    if (!cell) return "";
    return cell.split(";").map(group => group.split(",").map(id => data.people[Number(id)]).join(", ")).join("; ");
  }

  const style = node("style");
  style.id = "duty-schedule-styles";
  style.textContent = `
    #duty-schedule.page { width:100%; max-width:none; padding-inline:0; }
    #duty-schedule > h1, #duty-schedule > h2 { padding-inline:16px; }
    #duty-schedule .ds-panel {
      width:min(1152px,90%); margin-inline:auto;
      padding:clamp(28px,4.5vw,64px);
      background-color:transparent;
      background-image:url("./assets/frames/mirosozdanie.webp");
      background-position:center; background-size:100% 100%;
    }
    #duty-schedule .ds-pager {
      width:min(900px,90%); margin:24px auto;
      display:grid; grid-template-columns:1fr minmax(0,2fr) 1fr;
      align-items:center; gap:16px;
    }
    #duty-schedule .ds-pager button:first-child { justify-self:start; }
    #duty-schedule .ds-pager button:last-child { justify-self:end; }
    #duty-schedule .ds-month { text-align:center; font-size:var(--lg); line-height:1.3; }
    #duty-schedule .ds-note { margin-bottom:24px; font-size:var(--sm); line-height:1.5; }
    #duty-schedule .ds-scroll { overflow-x:auto; }
    #duty-schedule table { width:100%; border-collapse:collapse; table-layout:fixed; font:inherit; line-height:1.5; }
    #duty-schedule th, #duty-schedule td {
      padding:12px 10px; text-align:left; vertical-align:top;
      overflow-wrap:anywhere; border-bottom:1px solid rgb(228 223 205 / 28%);
    }
    #duty-schedule th { font-weight:400; }
    #duty-schedule thead th { border-bottom:2px solid var(--line); font-size:1.05em; }
    #duty-schedule tbody tr:last-child > * { border-bottom:0; }
    #duty-schedule col:first-child { width:18%; }
    #duty-schedule col:nth-child(2) { width:28%; }
    #duty-schedule col:nth-child(3) { width:24%; }
    #duty-schedule col:last-child { width:30%; }
    html.is-touch #duty-schedule > h1 { font-size:calc(var(--title) * 1.6); }
    html.is-touch #duty-schedule > h2 { font-size:calc(var(--subtitle) * 1.7); }
    html.is-touch #duty-schedule .ds-panel { width:94%; padding:48px 40px; font-size:calc(var(--base) * 2); }
    html.is-touch #duty-schedule .ds-note { font-size:inherit; }
    html.is-touch #duty-schedule .ds-month { font-size:calc(var(--lg) * 1.7); }
    html.is-touch #duty-schedule .ds-pager img { width:calc(130px * var(--m2,1.7)); max-width:100%; }
    @media(max-width:700px) {
      #duty-schedule .ds-panel { width:94%; padding:24px 18px; }
      #duty-schedule table { min-width:540px; }
      #duty-schedule th, #duty-schedule td { padding:10px 6px; }
      #duty-schedule .ds-pager { gap:8px; }
      #duty-schedule .ds-pager .image-button { min-width:44px; }
    }
  `;
  document.head.append(style);

  const link = node("a", "menu-row");
  link.href = "#bible/duty";
  const hand = node("img", "hand-icon");
  hand.src = D.ui?.hand || "assets/icons/pointing-hand-active.webp";
  hand.alt = "";
  link.append(hand, node("span", "", "График дежурств"));
  menu.append(link);

  const page = node("section", "page article-page");
  page.id = "duty-schedule";
  page.hidden = true;
  page.setAttribute("aria-labelledby", "ds-heading");
  const heading = node("h2", "", "График дежурств");
  heading.id = "ds-heading";
  page.append(node("h1", "", "Библия"), heading);

  function createPager(live) {
    const pager = node("div", "ds-pager");
    pager.setAttribute("role", "group");
    pager.setAttribute("aria-label", "Выбор месяца");
    const label = node("span", "ds-month");
    if (live) { label.setAttribute("aria-live", "polite"); label.setAttribute("aria-atomic", "true"); }
    function arrow(step) {
      const button = node("button", "image-button");
      button.type = "button";
      button.setAttribute("aria-label", step < 0 ? "Предыдущий месяц" : "Следующий месяц");
      button.setAttribute("aria-controls", "ds-table");
      const image = node("img");
      image.alt = "";
      image.width = 160;
      image.height = 64;
      image.src = (step < 0 ? D.ui?.previous : D.ui?.next) || `assets/buttons/${step < 0 ? "previous" : "next"}.webp`;
      button.append(image);
      button.addEventListener("click", () => {
        const next = monthIndex + step;
        if (next < 0 || next >= data.months.length) return;
        monthIndex = next;
        renderMonth();
        if (!live) {
          page.scrollIntoView({ block:"start", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }
      });
      return button;
    }
    const previous = arrow(-1);
    const next = arrow(1);
    pager.append(previous, label, next);
    pagers.push({ previous, next, label });
    return pager;
  }

  page.append(createPager(true));
  const panel = node("div", "text-panel ds-panel");
  const note = node("p", "ds-note", "Дозор — ночь, которая начинается вечером указанной даты.");
  note.id = "ds-note";
  panel.append(note);
  const scroll = node("div", "ds-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Таблица графика дежурств");
  const table = node("table");
  table.id = "ds-table";
  table.setAttribute("aria-describedby", "ds-note");
  const caption = node("caption", "sr-only");
  const columns = node("colgroup");
  for (let i = 0; i < 4; i++) columns.append(node("col"));
  const thead = node("thead");
  const headerRow = node("tr");
  ["Дата", "Кухня и уборка", "Дозор", "Вылазка"].forEach(text => {
    const th = node("th", "", text);
    th.scope = "col";
    headerRow.append(th);
  });
  thead.append(headerRow);
  const tbody = node("tbody");
  table.append(caption, columns, thead, tbody);
  scroll.append(table);
  panel.append(scroll);
  page.append(panel, createPager(false));
  const back = node("a", "back-link", "Все разделы Библии");
  back.href = "#bible";
  page.append(back);
  main.append(page);

  function renderMonth() {
    const month = data.months[monthIndex];
    caption.textContent = `График дежурств — ${month.name}`;
    const rows = document.createDocumentFragment();
    month.days.forEach((encoded, day) => {
      const row = node("tr");
      const date = node("th", "", `${day + 1} ${dateMonths[monthIndex]}`);
      date.scope = "row";
      row.append(date);
      encoded.split("|").forEach(cell => row.append(node("td", "", decodeCell(cell))));
      rows.append(row);
    });
    tbody.replaceChildren(rows);
    scroll.scrollLeft = 0;
    pagers.forEach(pager => {
      pager.label.textContent = `${month.name} · ${monthIndex + 1} / ${data.months.length}`;
      pager.previous.disabled = monthIndex === 0;
      pager.next.disabled = monthIndex === data.months.length - 1;
    });
  }

  // app.js handles all existing routes first; this module handles only its page.
  function route() {
    const active = location.hash === "#bible/duty" || location.hash === "#bible/duty/";
    page.hidden = !active;
    if (!active) return;
    main.querySelectorAll(".page").forEach(section => { section.hidden = section !== page; });
    document.body.dataset.page = "duty-schedule";
    document.title = `${D.title || "Лимб"} — График дежурств`;
    document.querySelectorAll(".site-header nav a").forEach(item => {
      if (item.hash === "#bible") item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }
  renderMonth();
  window.addEventListener("hashchange", route);
  route();
})();

"use strict";
(() => {
  const base = new URL('.', document.currentScript.src);
  const H = 1331.371394938199;
  function init() {
    const page = document.querySelector('#custom-character');
    if (!page || document.querySelector('#cc-moodboard')) return Boolean(page);
    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text !== undefined) n.textContent = text;
      return n;
    };
    const button = (text, parent, fn, action) => {
      const b = make('button', '', text); b.type = 'button';
      if (action) b.dataset.action = action;
      b.addEventListener('click', fn); parent.append(b); return b;
    };
    const root = make('section'); root.id = 'cc-moodboard';
    root.setAttribute('aria-labelledby', 'cc-moodboard-title');
    const title = make('h2', '', 'Мудборд'); title.id = 'cc-moodboard-title';
    const tools = make('div', 'cm-tools');
    const edit = make('div', 'cm-tools');
    const status = make('p', 'cm-status'); status.setAttribute('role', 'status');
    const stage = make('div', 'cm-stage'); stage.tabIndex = 0;
    stage.setAttribute('aria-label', 'Мудборд персонажа');
    const mat = make('div', 'cm-mat'); mat.append(stage);
    const matImage = new Image(); matImage.src = new URL('assets/sozdai-sebya/new/Group%2069.png', base).href;
    const outerFrame = new Image(); outerFrame.className = 'cm-frame-art'; outerFrame.alt = ''; outerFrame.draggable = false;
    outerFrame.src = new URL('assets/frames/custom-moodboard-aligned.png?v=2', base).href; mat.append(outerFrame);
    const frameReady = Promise.all([matImage.decode(), outerFrame.decode()]); frameReady.catch(() => {});
    const input = make('input'); input.type = 'file'; input.multiple = true;
    input.accept = 'image/jpeg,image/png,image/webp'; input.hidden = true;
    const picker = make('dialog'); picker.id = 'cm-picker';
    picker.setAttribute('aria-label', 'Предметы для мудборда');
    const choices = make('div', 'cm-choices');
    button('Закрыть', picker, () => picker.close()); picker.append(choices);
    document.body.append(picker);
    let items = [], selected = null, drag = null, epoch = 0, catalog = null;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const controls = [];
    function paint() {
      items.forEach((item, index) => {
        item.el.style.left = item.x / 10 + '%';
        item.el.style.top = item.y / H * 100 + '%';
        item.el.style.width = item.w / 10 + '%';
        item.el.style.height = item.h / H * 100 + '%';
        item.el.style.zIndex = String(index + 1);
        item.el.classList.toggle('cm-selected', item === selected);
      });
      controls.forEach(b => { b.disabled = !selected; });
      download.disabled = clear.disabled = !items.length;
    }
    function fit(item) {
      item.x = clamp(item.x, 0, 1000 - item.w);
      item.y = clamp(item.y, 0, H - item.h);
    }
    function resize(item, factor) {
      factor = clamp(factor, Math.max(30 / item.w, 30 / item.h), Math.min(1000 / item.w, H / item.h));
      item.w *= factor; item.h *= factor; fit(item); paint();
    }
    function remove() {
      if (!selected) return;
      const item = selected;
      items = items.filter(x => x !== item); item.el.remove();
      if (item.owned) URL.revokeObjectURL(item.src);
      selected = null; drag = null; paint();
    }
    async function add(src, owned = false) {
      const ticket = epoch;
      const img = new Image(); img.alt = 'Изображение мудборда'; img.draggable = false;
      try {
        if (items.length >= 40) throw Error('На мудборде может быть до 40 изображений.');
        img.src = src; await img.decode();
        if (ticket !== epoch) { if (owned) URL.revokeObjectURL(src); return; }
        if (items.length >= 40) throw Error('На мудборде может быть до 40 изображений.');
        let w = 220, h = w * img.naturalHeight / img.naturalWidth;
        if (h > 320) { w *= 320 / h; h = 320; }
        const el = make('div', 'cm-item'); el.tabIndex = 0;
        el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Картинка: стрелки — перемещение, плюс и минус — размер, Delete — удалить');
        const handle = make('span', 'cm-resize'); handle.setAttribute('aria-hidden', 'true');
        const item = {src, owned, img, el, w, h, x:(1000-w)/2, y:(H-h)/2};
        el.append(img, handle); stage.append(el); items.push(item); selected = item;
        el.addEventListener('pointerdown', e => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.preventDefault(); e.stopPropagation(); selected = item; el.focus({preventScroll:true});
          const box = stage.getBoundingClientRect();
          drag = {item, id:e.pointerId, sx:e.clientX, sy:e.clientY, scale:1000/box.width, x:item.x, y:item.y, w:item.w, h:item.h, resize:e.target === handle};
          el.setPointerCapture(e.pointerId); paint();
        });
        el.addEventListener('pointermove', e => {
          if (!drag || drag.id !== e.pointerId || drag.item !== item) return;
          e.preventDefault();
          const dx = (e.clientX-drag.sx)*drag.scale, dy = (e.clientY-drag.sy)*drag.scale;
          if (drag.resize) {
            item.w = drag.w; item.h = drag.h;
            resize(item, 1 + (dx*drag.w+dy*drag.h)/(drag.w*drag.w+drag.h*drag.h));
          } else { item.x = drag.x+dx; item.y = drag.y+dy; fit(item); paint(); }
        });
        ['pointerup','pointercancel','lostpointercapture'].forEach(type => el.addEventListener(type, e => { if (drag?.id === e.pointerId) drag = null; }));
        el.addEventListener('focus', () => { selected = item; paint(); });
        el.addEventListener('wheel', e => {
          if (selected !== item) return;
          e.preventDefault(); e.stopPropagation(); resize(item, Math.exp(clamp(-e.deltaY*.001, -.5, .5)));
        }, {passive:false});
        el.addEventListener('keydown', e => {
          e.stopPropagation(); selected = item;
          const step = e.shiftKey ? 10 : 2;
          if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); return; }
          if (['+','=','-','_'].includes(e.key)) { e.preventDefault(); resize(item, e.key === '-' || e.key === '_' ? 1/1.1 : 1.1); return; }
          const moves = {ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
          if (moves[e.key]) { e.preventDefault(); item.x += moves[e.key][0]; item.y += moves[e.key][1]; fit(item); paint(); }
        });
        status.textContent = ''; paint();
      } catch (e) {
        if (owned) URL.revokeObjectURL(src);
        if (ticket === epoch) status.textContent = e.message.includes('40') ? e.message : 'Не удалось открыть изображение. Попробуй другой файл.';
      }
    }
    async function loadCatalog() {
      const response = await fetch(new URL('custom-moodboard-items.json', base), {cache:'no-cache'});
      if (!response.ok) throw Error('Каталог недоступен');
      const files = await response.json();
      if (!Array.isArray(files)) throw Error('Неверный каталог');
      const fragment = document.createDocumentFragment();
      files.forEach((file, index) => {
        if (typeof file === 'string' && ["Group 69.png", "Frame 8.png", "#bag #men #fashion-Photoroom 1 1.png"].includes(file.split('/').pop())) return;
        if (typeof file === 'string' && ['Group 69.png','Frame 8.png'].includes(file.split('/').pop())) return;
        if (typeof file !== 'string' || !file.startsWith('assets/sozdai-sebya/new/') || file.split('/').includes('..') || !/\.(png|jpe?g|webp)$/i.test(file)) return;
        const src = new URL(file.split('/').map(encodeURIComponent).join('/'), base).href;
        const b = make('button'); b.type = 'button'; b.setAttribute('aria-label', 'Добавить предмет '+(index+1));
        const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.addEventListener('error', () => b.remove(), {once:true}); img.src = src;
        b.append(img); b.addEventListener('click', () => { picker.close(); void add(src); }); fragment.append(b);
      });
      choices.replaceChildren(fragment);
    }
    button('Выбрать предмет', tools, async () => {
      try {
        if (!catalog) catalog = loadCatalog().catch(e => { catalog = null; throw e; });
        await catalog; if (!picker.open) picker.showModal();
      } catch { status.textContent = 'Не удалось загрузить предметы. Попробуй ещё раз.'; }
    }, 'choose');
    button('Загрузить фото', tools, () => input.click(), 'upload');
    input.addEventListener('change', async () => {
      const files = Array.from(input.files || []), ticket = epoch; input.value = '';
      for (const file of files) {
        if (ticket !== epoch) break;
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15*1024*1024) { status.textContent = 'Выбери JPEG, PNG или WebP размером до 15 МБ.'; continue; }
        await add(URL.createObjectURL(file), true);
      }
    });
    controls.push(button('−', edit, () => selected && resize(selected, 1/1.1), 'smaller'));
    controls.push(button('+', edit, () => selected && resize(selected, 1.1), 'bigger'));
    controls[0].setAttribute('aria-label', 'Уменьшить выбранную картинку');
    controls[1].setAttribute('aria-label', 'Увеличить выбранную картинку');
    controls.push(button('На передний план', edit, () => { if (!selected) return; items = items.filter(x => x !== selected).concat(selected); paint(); }, 'front'));
    controls.push(button('На задний план', edit, () => { if (!selected) return; items = [selected, ...items.filter(x => x !== selected)]; paint(); }, 'back'));
    controls.push(button('Удалить', edit, remove, 'delete'));
    const clear = button('Очистить мудборд', edit, () => {
      if (!window.confirm('Очистить только мудборд? Анкета и портрет останутся.')) return;
      epoch++; items.forEach(item => { item.el.remove(); if (item.owned) URL.revokeObjectURL(item.src); });
      items = []; selected = null; drag = null; status.textContent = ''; paint();
    }, 'clear');
    const download = button('Скачать PNG', tools, async () => {
      if (!items.length) return;
      try {
        await frameReady;
        const exportWidth = 2000, exportHeight = 2560;
        const output = document.createElement('canvas'); output.width = 2080; output.height = 2664;
        const ctx = output.getContext('2d'); ctx.translate(40, 52);
        ctx.drawImage(matImage, 0, 0, exportWidth, exportHeight);
        const area = {x:0.0755*exportWidth, y:0.05859375*exportHeight, w:0.8495*exportWidth, h:0.88359375*exportHeight};
        ctx.save(); ctx.beginPath(); ctx.rect(area.x, area.y, area.w, area.h); ctx.clip();
        items.forEach(item => ctx.drawImage(item.img, area.x+item.x/1000*area.w, area.y+item.y/H*area.h, item.w/1000*area.w, item.h/H*area.h));
        ctx.restore(); ctx.drawImage(outerFrame, -.02*exportWidth, -.02*exportHeight, 1.04*exportWidth, 1.04*exportHeight);
        output.toBlob(blob => {
          if (!blob) { status.textContent = 'Не удалось сохранить изображение.'; return; }
          const url = URL.createObjectURL(blob), link = make('a');
          link.href = url; link.download = 'limb-moodboard.png'; document.body.append(link); link.click(); link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }, 'image/png');
      } catch { status.textContent = 'Не удалось сохранить изображение.'; }
    }, 'download');
    stage.addEventListener('pointerdown', e => { if (e.target === stage) { selected = null; paint(); } });
    root.append(title, tools, edit, status, mat, input); page.append(root); paint();
    const card = document.querySelector('#cc-card');
    if (card && !card.querySelector('.cm-card-link')) {
      const link = make('a', 'cm-card-link', 'Мудборд'); link.href = '#custom-character/moodboard'; card.append(link);
    }
    function route() {
      if (location.hash === '#custom-character/moodboard') requestAnimationFrame(() => root.scrollIntoView({block:'start'}));
      if (location.hash.split('/')[0] !== '#custom-character' && picker.open) picker.close();
    }
    window.addEventListener('hashchange', route); route();
    return true;
  }
  if (!init()) {
    const observer = new MutationObserver(() => { if (init()) observer.disconnect(); });
    observer.observe(document.querySelector('#main') || document.body, {childList:true, subtree:true});
  }
})();

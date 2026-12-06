"use strict";
(() => {
  function init() {
    const editor = document.querySelector("#bn-editor");
    const preview = document.querySelector("#bn-preview");
    const text = document.querySelector("#bn-text");
    const holder = preview?.parentElement;
    if (!editor || !preview || !text || !holder || editor.classList.contains("bn-direct")) return;
    const controls = {
      paper: document.querySelector("#bn-width"),
      text: document.querySelector("#bn-font"),
      sticker: document.querySelector("#bn-sticker-size")
    };
    if (Object.values(controls).some(control => !control)) return;
    const oldParent = text.parentElement;
    const layer = document.createElement("div");
    layer.className = "bn-direct-layer";
    holder.append(text, layer);
    oldParent.hidden = true;
    Object.values(controls).forEach(control => { control.closest("label").hidden = true; });
    editor.classList.add("bn-direct");
    text.classList.add("bn-direct-text");
    text.setAttribute("aria-label", "Текст на бумаге, до 280 символов");
    text.placeholder = "Нажми здесь и пиши…";
    const help = document.createElement("p");
    help.className = "bn-direct-help";
    help.textContent = "Пиши прямо на бумаге — до 280 символов. Тяни за край бумаги, текста или стикера, чтобы изменить размер. На телефоне своди или разводи два пальца на нужном объекте. Текст перемещается за верхний маркер. Маркеры бумаги и текста также работают стрелками клавиатуры.";
    help.id = "bn-direct-help";
    text.setAttribute("aria-describedby", help.id);
    editor.querySelector(".bn-editor-grid").before(help);
    const style = document.createElement("style");
    style.textContent = `
      #bulletin-board #bn-editor.bn-direct .bn-editor-grid {grid-template-columns:minmax(0,1fr);}
      #bulletin-board #bn-editor.bn-direct label[hidden] {display:none!important;}
      #bulletin-board #bn-editor.bn-direct .bn-fields {grid-template-columns:minmax(0,1fr);}
      #bulletin-board #bn-editor.bn-direct #bn-place {transform:none;margin-top:12px;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-help {grid-column:1/-1;font-size:18px;line-height:1.5;margin:0;}
      #bulletin-board #bn-editor.bn-direct #bn-preview {touch-action:none;}
      #bulletin-board #bn-editor.bn-direct #bn-preview .bn-note-text {visibility:hidden;}
      #bulletin-board #bn-editor.bn-direct #bn-text.bn-direct-text {
        position:absolute;z-index:4;display:block;min-height:0;min-width:0;max-width:none;
        margin:0;padding:0;border:0;border-radius:0;background:none!important;box-shadow:none;
        resize:none;outline:none;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;
        color:#292a25;caret-color:#292a25;touch-action:none;box-sizing:border-box;
      }
      #bulletin-board #bn-editor.bn-direct #bn-text::placeholder {color:#625d50;opacity:.7;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-layer {position:absolute;inset:0;pointer-events:none;z-index:6;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-box {position:absolute;pointer-events:none;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge,
      #bulletin-board #bn-editor.bn-direct .bn-direct-move {
        position:absolute;pointer-events:auto;background:transparent;box-shadow:none;border:0;
        padding:0;margin:0;min-width:0;min-height:0;touch-action:none;border-radius:0;
      }
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge::after {content:"";position:absolute;inset:7px;border:1px dashed transparent;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge:hover::after,
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge:focus-visible::after {border-color:#516D79;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="e"] {right:-9px;top:0;width:18px;height:100%;cursor:ew-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="w"] {left:-9px;top:0;width:18px;height:100%;cursor:ew-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="s"] {bottom:-9px;left:0;height:18px;width:100%;cursor:ns-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="n"] {top:-9px;left:0;height:18px;width:100%;cursor:ns-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-move {left:calc(50% - 22px);top:-24px;width:44px;height:24px;cursor:move;color:#516D79;font-size:20px;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-hit {position:absolute;inset:9px;pointer-events:auto;touch-action:none;cursor:move;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge:focus-visible {outline:1px dashed #516D79;}
      @media(pointer:coarse) {#bulletin-board #bn-editor.bn-direct .bn-direct-edge::after {border-color:rgb(81 109 121 / 35%);}}
    `;
    document.head.append(style);
    let frame = 0;
    let gesture = null;
    let proxying = false;
    const points = new Map();
    const keyOf = element => element?.dataset.directKey || (element === text ? "text" : element?.closest(".bn-sticker")?.dataset.part || "paper");
    function object(key) {
      const note = preview.querySelector(".bn-note");
      if (key === "paper") return note;
      if (key === "text") return note?.querySelector(".bn-note-text");
      return Array.from(note?.querySelectorAll(".bn-sticker") || []).find(item => item.dataset.part === key);
    }
    function control(key) { return controls[key === "paper" || key === "text" ? key : "sticker"]; }
    function proxy(type, key, event) {
      const target = object(key);
      if (!target) return;
      proxying = true;
      try {
        target.dispatchEvent(new PointerEvent(type, {bubbles:true, cancelable:true, pointerId:event.pointerId, pointerType:event.pointerType, clientX:event.clientX, clientY:event.clientY, button:0, buttons:type === "pointerdown" ? 1 : 0}));
      } finally { proxying = false; }
    }
    function select(key, event) {
      if (key !== "paper") {
        proxy("pointerdown", key, event);
        proxy("pointerup", key, event);
      }
    }
    function setValue(input, value) {
      if (input.disabled) return;
      input.value = String(Math.max(Number(input.min), Math.min(Number(input.max), value)));
      input.dispatchEvent(new Event("input", {bubbles:true}));
      schedule();
    }
    function finish(cancel = false) {
      if (!gesture) return;
      const g = gesture;
      gesture = null;
      if (cancel) setValue(g.input, g.start);
      g.input.dispatchEvent(new Event("change", {bubbles:true}));
      for (const id of points.keys()) {
        if (holder.hasPointerCapture(id)) holder.releasePointerCapture(id);
      }
      points.clear();
      schedule();
    }
    function distance() {
      const [a,b] = Array.from(points.values());
      return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(sync); }
    function sync() {
      frame = 0;
      const note = object("paper");
      const written = object("text");
      if (editor.hidden || !note || !written) {text.style.display="none";layer.replaceChildren();return;}
      text.style.removeProperty("display");
      const base = holder.getBoundingClientRect();
      if (!base.width || !base.height) return;
      const sx = holder.offsetWidth/base.width;
      const sy = holder.offsetHeight/base.height;
      const rect = written.getBoundingClientRect();
      const font = getComputedStyle(written);
      Object.assign(text.style, {left:`${(rect.left-base.left)*sx}px`,top:`${(rect.top-base.top)*sy}px`,width:`${rect.width*sx}px`,height:`${rect.height*sy}px`,fontFamily:font.fontFamily,fontSize:font.fontSize,fontWeight:font.fontWeight,lineHeight:font.lineHeight,letterSpacing:font.letterSpacing});
      const focused=document.activeElement;
      const focusKey=focused?.dataset.directKey;
      const focusEdge=focused?.dataset.edge;
      layer.replaceChildren();
      const objects = [["paper",note],["text",written],...Array.from(note.querySelectorAll(".bn-sticker")).map(item=>[item.dataset.part,item])];
      for (const [key,item] of objects) {
        const r = item.getBoundingClientRect();
        const box = document.createElement("div");
        box.className="bn-direct-box";
        Object.assign(box.style,{left:`${(r.left-base.left)*sx}px`,top:`${(r.top-base.top)*sy}px`,width:`${r.width*sx}px`,height:`${r.height*sy}px`});
        const name = key === "paper" ? "бумаги" : key === "text" ? "текста" : "стикера";
        if (key !== "paper" && key !== "text") {
          const hit=document.createElement("div");hit.className="bn-direct-hit";hit.dataset.directKey=key;box.append(hit);
        }
        for (const edge of ["e","w","s","n"]) {
          const handle=document.createElement("button");handle.type="button";handle.className="bn-direct-edge";handle.dataset.directKey=key;handle.dataset.edge=edge;
          handle.setAttribute("aria-label",`Изменить размер ${name}`);if(key !== "paper" && key !== "text") handle.tabIndex=-1;box.append(handle);
        }
        if (key === "text") {
          const move=document.createElement("button");move.type="button";move.className="bn-direct-move";move.dataset.directKey=key;move.dataset.move="true";move.textContent="↔";move.setAttribute("aria-label","Переместить текст");box.append(move);
        }
        layer.append(box);
      }
      if(focusEdge && focusKey) Array.from(layer.querySelectorAll("button")).find(button=>button.dataset.directKey===focusKey && button.dataset.edge===focusEdge)?.focus({preventScroll:true});
    }
    holder.addEventListener("pointerdown", event => {
      if (proxying || editor.hidden || (event.pointerType === "mouse" && event.button !== 0)) return;
      if (!preview.contains(event.target) && !layer.contains(event.target) && event.target !== text) return;
      const key = keyOf(event.target);
      if (event.pointerType === "touch") {
        points.set(event.pointerId,{x:event.clientX,y:event.clientY,key});
        if (points.size === 2) {
          const first=Array.from(points.entries())[0];
          proxy("pointercancel",first[1].key,{...first[1],pointerId:first[0],pointerType:"touch",clientX:first[1].x,clientY:first[1].y});
          const chosen=first[1].key;
          select(chosen,event);
          const input=control(chosen);
          if (input.disabled) {points.clear();return;}
          const d=distance();
          gesture={input,start:Number(input.value),distance:Math.max(d,1),pinch:true};
          for (const id of points.keys()) holder.setPointerCapture(id);
          event.preventDefault();event.stopImmediatePropagation();return;
        }
        if (points.size > 2) {event.preventDefault();event.stopImmediatePropagation();return;}
      }
      const handle=event.target.closest(".bn-direct-edge");
      if (handle) {
        select(key,event);
        const input=control(key);
        if (!input.disabled) {
          const rect=object(key).getBoundingClientRect();
          gesture={input,start:Number(input.value),x:event.clientX,y:event.clientY,edge:handle.dataset.edge,width:rect.width,height:rect.height};
          holder.setPointerCapture(event.pointerId);
        }
        event.preventDefault();event.stopImmediatePropagation();return;
      }
      if (event.target.closest(".bn-direct-hit,.bn-direct-move")) {
        proxy("pointerdown",key,event);
        event.preventDefault();event.stopImmediatePropagation();
      }
    },true);
    text.addEventListener("pointerdown",event=>event.stopPropagation());
    holder.addEventListener("pointermove",event=>{
      if (proxying) return;
      if (points.has(event.pointerId)) Object.assign(points.get(event.pointerId),{x:event.clientX,y:event.clientY});
      if (!gesture) return;
      const g=gesture;
      let factor;
      if (g.pinch) factor=distance()/g.distance;
      else {
        const horizontal=g.edge === "e" || g.edge === "w";
        const delta=horizontal ? event.clientX-g.x : event.clientY-g.y;
        factor=1+delta*(g.edge === "w" || g.edge === "n" ? -1 : 1)/Math.max(1,horizontal ? g.width : g.height);
      }
      setValue(g.input,g.start*factor);
      event.preventDefault();event.stopImmediatePropagation();
    },{capture:true,passive:false});
    holder.addEventListener("pointerup",event=>{
      if (proxying) return;
      if (gesture) {finish();event.preventDefault();event.stopImmediatePropagation();}
      else points.delete(event.pointerId);
    },true);
    holder.addEventListener("pointercancel",event=>{
      if (proxying) return;
      if (gesture) {finish(true);event.stopImmediatePropagation();}
      else points.delete(event.pointerId);
    },true);
    holder.addEventListener("lostpointercapture",event=>{
      if (!proxying && gesture && event.target === holder) finish();
    });
    layer.addEventListener("keydown",event=>{
      const handle=event.target.closest(".bn-direct-edge");
      if (!handle || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
      const input=control(handle.dataset.directKey);
      if (input === controls.sticker) return;
      const step=Number(input.step)||1;
      setValue(input,Number(input.value)+step*(["ArrowRight","ArrowUp"].includes(event.key)?1:-1));
      input.dispatchEvent(new Event("change",{bubbles:true}));
      event.preventDefault();
    });
    holder.addEventListener("keydown",event=>{if(event.key === "Escape" && gesture){finish(true);event.preventDefault();}});
    window.addEventListener("blur",()=>{finish();points.clear();});
    window.addEventListener("hashchange",()=>{finish();points.clear();schedule();});
    document.addEventListener("visibilitychange",()=>{if(document.hidden){finish();points.clear();}});
    new MutationObserver(schedule).observe(preview,{childList:true,subtree:true,attributes:true,characterData:true});
    new MutationObserver(schedule).observe(editor,{attributes:true,attributeFilter:["hidden"]});
    new ResizeObserver(schedule).observe(holder);
    preview.addEventListener("load",schedule,true);
    text.addEventListener("input",schedule);
    window.addEventListener("resize",schedule);
    schedule();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();

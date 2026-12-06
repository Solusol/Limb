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
    if (Object.values(controls).some(value => !value)) return;
    const label = text.parentElement;
    const layer = document.createElement("div");
    layer.className = "bn-direct-layer";
    holder.append(text, layer);
    label.hidden = true;
    Object.values(controls).forEach(input => { input.closest("label").hidden = true; });
    editor.classList.add("bn-direct");
    text.classList.add("bn-direct-text");
    text.placeholder = "";
    text.setAttribute("aria-label", "Текст записки, до 280 символов");
    text.removeAttribute("aria-describedby");
    const style = document.createElement("style");
    style.textContent = `
      #bulletin-board #bn-editor.bn-direct {padding-top:clamp(36px,4vw,72px)!important;}
      #bulletin-board #bn-editor.bn-direct .bn-editor-grid {grid-template-columns:minmax(0,1fr);}
      #bulletin-board #bn-editor.bn-direct label[hidden],
      #bulletin-board #bn-editor.bn-direct .bn-direct-help {display:none!important;}
      #bulletin-board #bn-editor.bn-direct .bn-fields {grid-template-columns:minmax(0,1fr);}
      #bulletin-board #bn-editor.bn-direct #bn-place {transform:none;margin-top:12px;}
      #bulletin-board #bn-editor.bn-direct #bn-preview {touch-action:none;}
      #bulletin-board #bn-editor.bn-direct #bn-preview .bn-note-text {visibility:hidden;}
      #bulletin-board #bn-editor.bn-direct #bn-preview .bn-active-part {outline:none!important;box-shadow:none!important;}
      #bulletin-board #bn-editor.bn-direct #bn-text.bn-direct-text {
        position:absolute;z-index:4;display:block;min-height:0;min-width:0;max-width:none;
        margin:0;padding:0;border:1px dashed #516D79;border-radius:0;background:none!important;
        box-shadow:none;resize:none;outline:none!important;overflow:hidden;white-space:pre-wrap;
        overflow-wrap:anywhere;color:#292a25;caret-color:#292a25;touch-action:none;
        box-sizing:border-box;cursor:move;
      }
      #bulletin-board #bn-editor.bn-direct .bn-direct-layer {position:absolute;inset:0;pointer-events:none;z-index:6;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-box {position:absolute;pointer-events:none;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge {
        position:absolute;pointer-events:auto;background:none!important;box-shadow:none!important;
        border:0!important;outline:0!important;padding:0;margin:0;min-width:0;min-height:0;
        touch-action:none;border-radius:0;opacity:1;transform:none;
      }
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge::before,
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge::after {content:none!important;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="e"] {right:-9px;top:9px;bottom:9px;width:18px;cursor:ew-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="w"] {left:-9px;top:9px;bottom:9px;width:18px;cursor:ew-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="s"] {bottom:-9px;left:9px;right:9px;height:18px;cursor:ns-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-edge[data-edge="n"] {top:-9px;left:9px;right:9px;height:18px;cursor:ns-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-corner {width:22px;height:22px;z-index:2;}
      #bulletin-board #bn-editor.bn-direct [data-edge="ne"] {right:-11px;top:-11px;cursor:nesw-resize;}
      #bulletin-board #bn-editor.bn-direct [data-edge="nw"] {left:-11px;top:-11px;cursor:nwse-resize;}
      #bulletin-board #bn-editor.bn-direct [data-edge="se"] {right:-11px;bottom:-11px;cursor:nwse-resize;}
      #bulletin-board #bn-editor.bn-direct [data-edge="sw"] {left:-11px;bottom:-11px;cursor:nesw-resize;}
      #bulletin-board #bn-editor.bn-direct .bn-direct-hit {position:absolute;inset:9px;pointer-events:auto;touch-action:none;cursor:move;}
    `;
    document.head.append(style);
    let frame = 0, gesture = null, textDrag = null, proxying = false, wasOpen = false;
    const points = new Map();
    const keyOf = target => target?.dataset.directKey || (target === text ? "text" : target?.closest(".bn-sticker")?.dataset.part || "paper");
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
        target.dispatchEvent(new PointerEvent(type, {bubbles:true,cancelable:true,pointerId:event.pointerId,pointerType:event.pointerType,clientX:event.clientX,clientY:event.clientY,button:0,buttons:type === "pointerup" || type === "pointercancel" ? 0 : 1}));
      } finally { proxying = false; }
    }
    function select(key,event) {
      if (key !== "paper") {proxy("pointerdown",key,event);proxy("pointerup",key,event);}
    }
    function setValue(input,value) {
      if (input.disabled) return;
      input.value = String(Math.max(Number(input.min),Math.min(Number(input.max),value)));
      input.dispatchEvent(new Event("input",{bubbles:true}));
      schedule();
    }
    function finish(cancel=false) {
      if (!gesture) return;
      const g=gesture;
      gesture=null;
      if(cancel) setValue(g.input,g.start);
      g.input.dispatchEvent(new Event("change",{bubbles:true}));
      for(const id of g.ids) if(holder.hasPointerCapture(id)) holder.releasePointerCapture(id);
      points.clear();
      schedule();
    }
    function distance() {
      const [a,b]=Array.from(points.values());
      return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
    }
    function schedule() {if(!frame) frame=requestAnimationFrame(sync);}
    function sync() {
      frame=0;
      const note=object("paper"), written=object("text");
      if(editor.hidden || !note || !written) {text.style.display="none";layer.replaceChildren();wasOpen=false;return;}
      text.style.removeProperty("display");
      const base=holder.getBoundingClientRect();
      if(!base.width || !base.height) return;
      const sx=holder.offsetWidth/base.width, sy=holder.offsetHeight/base.height;
      const r=written.getBoundingClientRect(), font=getComputedStyle(written);
      Object.assign(text.style,{left:`${(r.left-base.left)*sx}px`,top:`${(r.top-base.top)*sy}px`,width:`${r.width*sx}px`,height:`${r.height*sy}px`,fontFamily:font.fontFamily,fontSize:font.fontSize,fontWeight:font.fontWeight,lineHeight:font.lineHeight,letterSpacing:font.letterSpacing});
      const focused=document.activeElement, focusKey=focused?.dataset.directKey, focusEdge=focused?.dataset.edge;
      layer.replaceChildren();
      const objects=[["paper",note],["text",written],...Array.from(note.querySelectorAll(".bn-sticker")).map(item=>[item.dataset.part,item])];
      for(const [key,item] of objects) {
        const rect=item.getBoundingClientRect(), box=document.createElement("div");
        box.className="bn-direct-box";
        Object.assign(box.style,{left:`${(rect.left-base.left)*sx}px`,top:`${(rect.top-base.top)*sy}px`,width:`${rect.width*sx}px`,height:`${rect.height*sy}px`});
        if(key !== "paper" && key !== "text") {
          const hit=document.createElement("div");hit.className="bn-direct-hit";hit.dataset.directKey=key;box.append(hit);
        }
        for(const edge of ["e","w","s","n","ne","nw","se","sw"]) {
          const handle=document.createElement("button");
          handle.type="button";handle.className="bn-direct-edge"+(edge.length===2 ? " bn-direct-corner" : "");
          handle.dataset.directKey=key;handle.dataset.edge=edge;
          handle.setAttribute("aria-label",`Размер ${key === "paper" ? "бумаги" : key === "text" ? "текста" : "стикера"}`);
          if(key !== "paper" && key !== "text") handle.tabIndex=-1;
          box.append(handle);
        }
        layer.append(box);
      }
      if(focusEdge && focusKey) Array.from(layer.querySelectorAll("button")).find(button=>button.dataset.directKey===focusKey && button.dataset.edge===focusEdge)?.focus({preventScroll:true});
      if(!wasOpen && !matchMedia("(pointer:coarse)").matches) text.focus({preventScroll:true});
      wasOpen=true;
    }
    holder.addEventListener("pointerdown",event=>{
      if(proxying || editor.hidden || (event.pointerType === "mouse" && event.button !== 0)) return;
      if(!preview.contains(event.target) && !layer.contains(event.target) && event.target !== text) return;
      const key=keyOf(event.target);
      if(event.pointerType === "touch") {
        points.set(event.pointerId,{x:event.clientX,y:event.clientY,key});
        if(points.size === 2) {
          textDrag=null;
          const [id,first]=Array.from(points.entries())[0];
          proxy("pointercancel",first.key,{pointerId:id,pointerType:"touch",clientX:first.x,clientY:first.y});
          select(first.key,event);
          const input=control(first.key);
          if(input.disabled) {points.clear();return;}
          gesture={input,start:Number(input.value),distance:Math.max(distance(),1),pinch:true,ids:Array.from(points.keys())};
          for(const pointerId of gesture.ids) holder.setPointerCapture(pointerId);
          event.preventDefault();event.stopImmediatePropagation();return;
        }
        if(points.size>2) {event.preventDefault();event.stopImmediatePropagation();return;}
      }
      const handle=event.target.closest(".bn-direct-edge");
      if(handle) {
        textDrag=null;select(key,event);
        const input=control(key), rect=object(key)?.getBoundingClientRect();
        if(!input.disabled && rect) {
          gesture={input,start:Number(input.value),x:event.clientX,y:event.clientY,edge:handle.dataset.edge,width:rect.width,height:rect.height,ids:[event.pointerId]};
          holder.setPointerCapture(event.pointerId);
        }
        event.preventDefault();event.stopImmediatePropagation();return;
      }
      if(event.target === text) textDrag={pointerId:event.pointerId,pointerType:event.pointerType,clientX:event.clientX,clientY:event.clientY};
      if(event.target.closest(".bn-direct-hit")) {
        proxy("pointerdown",key,event);event.preventDefault();event.stopImmediatePropagation();
      }
    },true);
    text.addEventListener("pointerdown",event=>event.stopPropagation());
    holder.addEventListener("pointermove",event=>{
      if(proxying) return;
      if(points.has(event.pointerId)) Object.assign(points.get(event.pointerId),{x:event.clientX,y:event.clientY});
      if(!gesture && textDrag?.pointerId===event.pointerId && Math.hypot(event.clientX-textDrag.clientX,event.clientY-textDrag.clientY)>6) {
        const start=textDrag;textDrag=null;
        proxy("pointerdown","text",start);proxy("pointermove","text",event);
        event.preventDefault();event.stopImmediatePropagation();return;
      }
      if(!gesture) return;
      const g=gesture;
      let factor;
      if(g.pinch) factor=distance()/g.distance;
      else {
        const dx=(event.clientX-g.x)*(g.edge.includes("w") ? -1 : 1)/Math.max(g.width,1);
        const dy=(event.clientY-g.y)*(g.edge.includes("n") ? -1 : 1)/Math.max(g.height,1);
        factor=1+(g.edge.length===2 ? (dx+dy)/2 : g.edge==="e" || g.edge==="w" ? dx : dy);
      }
      setValue(g.input,g.start*factor);
      event.preventDefault();event.stopImmediatePropagation();
    },{capture:true,passive:false});
    holder.addEventListener("pointerup",event=>{
      if(proxying) return;
      textDrag=null;
      if(gesture) {finish();event.preventDefault();event.stopImmediatePropagation();}
      else points.delete(event.pointerId);
    },true);
    holder.addEventListener("pointercancel",event=>{
      if(proxying) return;
      textDrag=null;
      if(gesture) {finish(true);event.stopImmediatePropagation();}
      else points.delete(event.pointerId);
    },true);
    holder.addEventListener("lostpointercapture",event=>{if(!proxying && gesture && event.target===holder) finish();});
    layer.addEventListener("keydown",event=>{
      const handle=event.target.closest(".bn-direct-edge");
      if(!handle || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
      const input=control(handle.dataset.directKey);
      if(input===controls.sticker) return;
      setValue(input,Number(input.value)+(Number(input.step)||1)*(["ArrowRight","ArrowUp"].includes(event.key) ? 1 : -1));
      input.dispatchEvent(new Event("change",{bubbles:true}));event.preventDefault();
    });
    holder.addEventListener("keydown",event=>{if(event.key==="Escape" && gesture){finish(true);event.preventDefault();}});
    const clear=()=>{finish();points.clear();textDrag=null;};
    window.addEventListener("blur",clear);
    window.addEventListener("pointerup",()=>{textDrag=null;points.clear();});
    window.addEventListener("hashchange",()=>{clear();schedule();});
    document.addEventListener("visibilitychange",()=>{if(document.hidden) clear();});
    new MutationObserver(schedule).observe(preview,{childList:true,subtree:true,attributes:true,characterData:true});
    new MutationObserver(schedule).observe(editor,{attributes:true,attributeFilter:["hidden"]});
    new ResizeObserver(schedule).observe(holder);
    preview.addEventListener("load",schedule,true);
    text.addEventListener("input",schedule);
    window.addEventListener("resize",schedule);
    schedule();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();

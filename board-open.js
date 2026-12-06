"use strict";
(() => {
 const C=window.LIMB_BOARD, page=document.querySelector('#bulletin-board'), world=document.querySelector('#bn-world');
 if(!C||!page||!world||document.querySelector('#bn-open-tools'))return;
 const rows=new Map(), dirty=new Set();
 let active=false,busy=false,loading=false,selected=null,drag=null;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const tools=document.createElement('div');tools.id='bn-open-tools';tools.hidden=true;
 tools.innerHTML='<span role="status"></span><button type="button" data-edit>Редактировать</button><button type="button" data-save>Сохранить</button><button type="button" data-exit>Выйти</button>';
 page.querySelector('#bn-board-view').prepend(tools);
 const label=tools.querySelector('span'), save=tools.querySelector('[data-save]'), edit=tools.querySelector('[data-edit]');
 const css=document.createElement('style');css.textContent=`#bn-open-tools{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:16px;background:#516d79;color:white}#bn-open-tools[hidden]{display:none}#bn-open-tools button{padding:10px 16px;cursor:pointer}#bn-world.bn-open-mode .bn-note[data-id]{cursor:grab;touch-action:none}#bn-world.bn-open-mode .bn-note.bn-open-selected{outline:2px dashed #516d79;outline-offset:4px}#bn-open-dialog{max-width:90vw;width:440px;padding:24px}#bn-open-dialog form{display:grid;gap:14px}#bn-open-dialog label{display:grid;gap:6px}#bn-open-dialog textarea{min-height:180px;width:100%;box-sizing:border-box}#bn-open-dialog menu{display:flex;gap:12px;padding:0}`;document.head.append(css);
 const dialog=document.createElement('dialog');dialog.id='bn-open-dialog';
 dialog.innerHTML='<form><h2>Редактировать записку</h2><label>Текст<textarea name="text" maxlength="280"></textarea></label><label>Ширина бумаги<input name="width" type="number" min="120" max="420" step="10" required></label><label>Размер текста<input name="font" type="number" min="3" max="8" step="0.25" required></label><menu><button type="submit">Применить</button><button type="button" data-cancel>Отмена</button></menu><p>«Применить» меняет предпросмотр. Для публикации нажми «Сохранить» над доской.</p></form>';document.body.append(dialog);
 const form=dialog.querySelector('form');let dialogId=null;
 dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
 async function api(path,body){
  const response=await fetch(C.supabaseUrl.replace(/\/+$/,'')+'/rest/v1/'+path,{method:body?'POST':'GET',headers:{apikey:C.publicKey,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
  const data=await response.json();if(!response.ok)throw Error(data.message||'Не удалось обратиться к базе.');return data;
 }
 async function load(){
  const loaded=[];let offset=0,part;
  do{part=await api('limb_board_notes?select=*&is_visible=eq.true&order=id&limit=1000&offset='+offset);loaded.push(...part);offset+=part.length;}while(part.length===1000);
  rows.clear();for(const row of loaded)rows.set(row.id,row);
 }
 function sync(message){
  label.textContent=message||('Режим управления · несохранённых записок: '+dirty.size);
  save.disabled=busy||!dirty.size;edit.disabled=busy||!selected;tools.querySelector('[data-exit]').disabled=busy;
 }
 function paint(){
  for(const note of world.querySelectorAll('.bn-note[data-id]')){
   const row=rows.get(note.dataset.id);if(!row)continue;
   note.classList.toggle('bn-open-selected',active&&selected===row.id);
   note.style.left=(row.x/12)+'%';note.style.top=(row.y/48)+'%';note.style.width=(row.width/12)+'%';
   note.style.setProperty('--bn-font',row.payload.font);
   const text=note.querySelector('.bn-note-text');
   if(text){const value=row.payload.text||'';if(text.textContent!==value)text.textContent=value;text.style.left=(row.payload.tx*100)+'%';text.style.top=(row.payload.ty*100)+'%';}
  }
 }
 new MutationObserver(paint).observe(world,{childList:true,subtree:true});
 function noteAt(event){const note=event.target.closest?.('.bn-note[data-id]');return note&&world.contains(note)&&rows.has(note.dataset.id)?note:null;}
 function openEdit(){
  const row=rows.get(selected);if(!row||busy)return;
  if(row.payload.kind!=='note'){sync('У этой старой наклейки можно изменить только положение.');return;}
  dialogId=row.id;form.elements.namedItem('text').value=row.payload.text||'';form.elements.namedItem('width').value=row.width;form.elements.namedItem('font').value=row.payload.font;dialog.showModal();
 }
 edit.onclick=openEdit;
 form.onsubmit=event=>{
  event.preventDefault();const row=rows.get(dialogId);if(!row)return;
  row.payload.text=form.elements.namedItem('text').value;row.payload.font=Number(form.elements.namedItem('font').value);row.width=Number(form.elements.namedItem('width').value);
  row.x=clamp(row.x,0,1200-row.width);row.y=clamp(row.y,0,4800-row.width*row.payload.ratio);dirty.add(row.id);dialog.close();paint();sync();
 };
 world.addEventListener('pointerdown',event=>{
  if(!active)return;const note=noteAt(event);if(!note)return;event.stopImmediatePropagation();
  if(busy||event.button!==0||drag)return;
  selected=note.dataset.id;const row=rows.get(selected),rect=world.getBoundingClientRect();
  drag={id:selected,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,x:row.x,y:row.y,sx:1200/rect.width,sy:4800/rect.height,moved:false};
  note.setPointerCapture(event.pointerId);event.preventDefault();paint();sync();
 },true);
 world.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.pointer)return;event.stopImmediatePropagation();event.preventDefault();
  if(!drag.moved&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<4)return;drag.moved=true;
  const row=rows.get(drag.id);row.x=clamp(drag.x+(event.clientX-drag.startX)*drag.sx,0,1200-row.width);row.y=clamp(drag.y+(event.clientY-drag.startY)*drag.sy,0,4800-row.width*row.payload.ratio);paint();
 },true);
 function endDrag(event){
  if(!drag||event.pointerId!==drag.pointer)return;event.stopImmediatePropagation();
  const row=rows.get(drag.id);if(event.type==='pointercancel'){row.x=drag.x;row.y=drag.y;}else if(drag.moved)dirty.add(drag.id);
  drag=null;paint();sync();
 }
 world.addEventListener('pointerup',endDrag,true);world.addEventListener('pointercancel',endDrag,true);world.addEventListener('lostpointercapture',endDrag,true);
 for(const name of ['click','dblclick','contextmenu'])world.addEventListener(name,event=>{
  if(!active)return;const note=noteAt(event);if(!note)return;event.stopImmediatePropagation();event.preventDefault();selected=note.dataset.id;paint();sync();if(name==='dblclick')openEdit();
 },true);
 save.onclick=async()=>{
  if(busy||drag||!dirty.size)return;busy=true;sync('Сохраняю…');
  try{for(const id of [...dirty]){const row=rows.get(id);const updated=await api('rpc/limb_board_open_save',{p_id:id,p_version:row.version,p_patch:{x:row.x,y:row.y,width:row.width,payload:row.payload}});rows.set(id,updated);dirty.delete(id);}paint();sync('Все изменения сохранены.');}
  catch(error){sync('Не всё сохранено: '+error.message+' Несохранённых записок: '+dirty.size);}
  finally{busy=false;save.disabled=!dirty.size;edit.disabled=!selected;tools.querySelector('[data-exit]').disabled=false;}
 };
 async function exit(){
  if(busy||drag)return;if(dirty.size&&!confirm('Выйти и отменить несохранённые изменения?'))return;
  if(dirty.size){try{await load();}catch(error){sync(error.message);return;}}
  dirty.clear();selected=null;active=false;tools.hidden=true;world.classList.remove('bn-open-mode');paint();
 }
 tools.querySelector('[data-exit]').onclick=exit;
 document.addEventListener('keydown',async event=>{
  if(event.code!=='KeyE'||!event.ctrlKey||!event.altKey||!event.shiftKey||event.repeat||page.hidden)return;
  event.preventDefault();event.stopImmediatePropagation();if(dialog.open||loading||busy)return;if(active){await exit();return;}
  loading=true;tools.hidden=false;sync('Загружаю записки…');
  try{await load();active=true;world.classList.add('bn-open-mode');paint();sync();}catch(error){sync(error.message);}finally{loading=false;}
 },true);
 window.addEventListener('beforeunload',event=>{if(dirty.size){event.preventDefault();event.returnValue='';}});
})();

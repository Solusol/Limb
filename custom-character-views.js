"use strict";
(() => {
  function init() {
    const page=document.querySelector('#custom-character'), mood=document.querySelector('#cc-moodboard'), profile=page?.querySelector('.cc-canvas');
    if(!page||!mood||!profile)return false;
    if(document.querySelector('#cc-view-pager'))return true;
    const ui=window.LIMB?.ui;
    if(!ui?.activeDot||!ui?.inactiveDot)return false;
    document.querySelectorAll('#cc-card .cm-card-link').forEach(n=>n.remove());
    const heading=mood.querySelector('h2');if(heading)heading.hidden=true;
    const pager=document.createElement('div');pager.id='cc-view-pager';pager.className='character-pager';
    const dots=document.createElement('div');dots.className='view-dots';dots.setAttribute('role','group');dots.setAttribute('aria-label','Профайл или мудборд своего персонажа');
    const buttons=[];
    function select(view,preserve=false) {
      const top=pager.getBoundingClientRect().top;
      const isMood=view==='mood';
      profile.hidden=isMood;mood.hidden=!isMood;
      profile.style.setProperty('display',isMood?'none':'block','important');
      mood.style.setProperty('display',isMood?'block':'none','important');
      buttons.forEach(({button,img,key})=>{const active=key===view;button.setAttribute('aria-pressed',String(active));img.src=active?ui.activeDot:ui.inactiveDot;});
      if(!isMood){const picker=document.querySelector('#cm-picker');if(picker?.open)picker.close();}
      if(preserve)requestAnimationFrame(()=>window.scrollBy({top:pager.getBoundingClientRect().top-top,behavior:'instant'}));
    }
    for(const [key,label] of [['profile','Профайл'],['mood','Мудборд']]) {
      const button=document.createElement('button');button.type='button';button.dataset.customView=key;button.setAttribute('aria-label',label);button.setAttribute('aria-controls',key==='mood'?'cc-moodboard':'cc-profile-panel');
      const img=new Image();img.alt='';img.width=40;img.height=40;img.draggable=false;button.append(img);dots.append(button);buttons.push({button,img,key});
      button.addEventListener('click',()=>{select(key,true);history.replaceState(history.state,'',key==='mood'?'#custom-character/moodboard':'#custom-character');});
    }
    profile.id=profile.id||'cc-profile-panel';buttons[0].button.setAttribute('aria-controls',profile.id);
    pager.append(dots);page.append(pager);
    const style=document.createElement('style');style.id='cc-view-pager-styles';
    style.textContent='#custom-character #cc-view-pager{display:flex;justify-content:center;margin:24px auto 48px;position:relative;}#cc-view-pager .view-dots{display:flex;align-items:center;justify-content:center;gap:12px;}#cc-view-pager button{display:block;width:40px;height:40px;border:0;padding:0;background:none;cursor:pointer;}#cc-view-pager button img{display:block;width:100%;height:100%;object-fit:contain;}#cc-view-pager button:focus-visible{outline:2px solid #eee7d5;outline-offset:4px;}#custom-character #cc-moodboard{box-sizing:border-box;margin:0 auto 30px;}#custom-character #cc-moodboard>h2[hidden]{display:none!important;}';
    document.head.append(style);
    function route(){select(/\/mood(?:board)?$/.test(location.hash)?'mood':'profile');}
    window.addEventListener('hashchange',route);route();return true;
  }
  if(!init()){const observer=new MutationObserver(()=>{if(init())observer.disconnect();});observer.observe(document.querySelector('#main')||document.body,{childList:true,subtree:true});}
})();

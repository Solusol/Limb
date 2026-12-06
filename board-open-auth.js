"use strict";
{
 const installed=Symbol.for('limb.board.openAuth.v1');
 if(!window[installed]){
  const C=window.LIMB_BOARD;
  if(!C?.supabaseUrl||!C.publicKey)throw Error('Не настроено подключение доски.');
  const root=C.supabaseUrl.replace(/\/+$/,'');
  const target=root+'/rest/v1/rpc/limb_board_open_save';
  const original=window.fetch.bind(window);
  let session=null,pending=null;
  async function authenticate(){
   if(session&&session.expiresAt>Date.now()+60000)return session.token;
   if(!pending)pending=(async()=>{
    const refresh=Boolean(session?.refreshToken);
    if(!refresh&&C.captchaSiteKey)throw Error('Для подключения нужна проверка CAPTCHA в редакторе.');
    const response=await original(root+(refresh?'/auth/v1/token?grant_type=refresh_token':'/auth/v1/signup'),{method:'POST',headers:{apikey:C.publicKey,'Content-Type':'application/json'},body:JSON.stringify(refresh?{refresh_token:session.refreshToken}:{data:{}}),signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    if(!response.ok)throw Error(data.msg||data.message||data.error_description||'Не удалось подключиться к базе.');
    if(!data.access_token||!data.user?.id||!Number.isFinite(Number(data.expires_in)))throw Error('Сервер не подтвердил подключение.');
    session={token:data.access_token,refreshToken:data.refresh_token,expiresAt:Date.now()+Number(data.expires_in)*1000};
    return session.token;
   })().finally(()=>{pending=null;});
   return pending;
  }
  window.fetch=async function(input,init){
   const request=input instanceof Request?input:null;
   const url=new URL(request?request.url:String(input),location.href);
   const method=String(init?.method||request?.method||'GET').toUpperCase();
   if(url.href!==target||method!=='POST')return original(input,init);
   const headers=new Headers(init?.headers??request?.headers);
   if(!headers.has('Authorization'))headers.set('Authorization','Bearer '+await authenticate());
   return original(input,{...init,headers});
  };
  window[installed]=true;
 }
}

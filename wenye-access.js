/* One challenge per request; no token persistence. Developer mode is opt-in via ?dev=1. */
(function(root){
 const config=root.PLANNER_CONFIG||{};
 const dev=new URLSearchParams(location.search).get('dev')==='1';
 const host=document.getElementById('wenye-access');
 const developer=document.getElementById('wenye-developer');
 const input=document.getElementById('ti-token');
 if(developer)developer.hidden=!dev;
 if(dev&&input){input.value='';input.autocomplete='off';}
 let pending=false,loader=null;
 function load(){
  if(root.turnstile)return Promise.resolve(root.turnstile);
  if(loader)return loader;
  loader=new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;
   const timer=setTimeout(()=>{s.remove();reject(Error('验证组件加载超时，请重试。'));},15000);
   s.onload=()=>{clearTimeout(timer);root.turnstile?resolve(root.turnstile):reject(Error('验证组件不可用。'));};
   s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('无法加载人机验证，请检查网络。'));};
   document.head.append(s);
  }).catch(e=>{loader=null;throw e});
  return loader;
 }
 async function headers(signal){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  const key=dev?input?.value.trim():'';
  if(key)return {'Content-Type':'application/json','Authorization':'Bearer '+key};
  if(!config.turnstileSiteKey)throw Error('公开访问尚未配置，请使用开发测试入口。');
  if(pending)throw Error('已有验证正在进行，请先完成或取消。');
  pending=true;
  let widget=null,api=null;
  try{
   api=await load();
   if(signal?.aborted)throw new DOMException('Aborted','AbortError');
   if(!host)throw Error('验证区域不可用。');
   host.hidden=false;
   const container=host.querySelector('.wenye-challenge');
   container.replaceChildren();
   host.scrollIntoView({block:'nearest',behavior:'smooth'});
   const token=await new Promise((resolve,reject)=>{
    let done=false,timer;
    const finish=(e,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);host.querySelector('button').onclick=null;e?reject(e):resolve(value);};
    const abort=()=>finish(new DOMException('Aborted','AbortError'));
    signal?.addEventListener('abort',abort,{once:true});
    host.querySelector('button').onclick=abort;
    timer=setTimeout(()=>finish(Error('验证超时，请重试。')),120000);
    try{widget=api.render(container,{sitekey:config.turnstileSiteKey,action:'wenye_request',theme:'light',size:'flexible',callback:t=>finish(null,t),'error-callback':()=>finish(Error('人机验证失败，请重试。')),'expired-callback':()=>finish(Error('验证已过期，请重试。')),'timeout-callback':()=>finish(Error('验证超时，请重试。'))});}catch(e){finish(e);}
   });
   return {'Content-Type':'application/json','X-Turnstile-Token':token};
  }finally{
   if(widget!==null&&api)try{api.remove(widget)}catch{}
   if(host)host.hidden=true;
   pending=false;
  }
 }
 root.WenyeAccess={headers};
})(window);

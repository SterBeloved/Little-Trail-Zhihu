/* Local clock only. No location access, requests, or theme preference storage. */
(function(root){
 function phase(hour){
  if(hour>=5&&hour<9)return {id:'dawn',label:'清晨山色'};
  if(hour>=9&&hour<16)return {id:'day',label:'午间清风'};
  if(hour>=16&&hour<19)return {id:'dusk',label:'暮色将至'};
  if(hour>=19)return {id:'night',label:'夜色渐深'};
  return {id:'blue',label:'蓝调时刻'};
 }
 root.WenyeSky={phase};
 if(typeof document==='undefined')return;
 const clock=document.getElementById('wenye-clock');
 const hero=document.createElement('div');hero.id='wenye-global-sky';hero.setAttribute('aria-hidden','true');document.body.prepend(hero);
 let current='',timer,layer;
 function tick(){
  const now=new Date(),p=phase(now.getHours());
  const time=[now.getHours(),now.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':');
  if(clock)clock.textContent=time+' · '+p.label;
  if(p.id!==current){
   // Preserve the outgoing computed background before applying the new palette.
   if(layer)layer.style.background=getComputedStyle(layer).backgroundImage;
   document.body.dataset.sky=p.id;
   const next=document.createElement('div');next.className='wenye-sky-layer';next.setAttribute('aria-hidden','true');
   if(layer)next.classList.add('incoming');
   hero.prepend(next);
   const previous=layer;layer=next;
   if(previous){
    // New layer must paint above the outgoing layer.
    hero.insertBefore(next,previous.nextSibling);
    requestAnimationFrame(()=>requestAnimationFrame(()=>next.classList.remove('incoming')));
    setTimeout(()=>previous.remove(),1600);
   }
   current=p.id;
  }
  clearTimeout(timer);
  timer=setTimeout(tick,60000-(now.getSeconds()*1000+now.getMilliseconds())+40);
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
 window.addEventListener('pageshow',tick);
 tick();
})(typeof window==='undefined'?globalThis:window);


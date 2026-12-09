/* Editorial inspiration only. Starting a route creates a new local draft, never submits an API request. */
(async()=>{
'use strict';
const next=document.querySelector('#ui-next');if(!next)return;
const create=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const symbols={mountain:'m2 20 7-13 4 7 3-5 6 11H2m4-7 3 2 2-2',pack:'M7 7V5a5 5 0 0 1 10 0v2M5 8h14v13H5zM8 14h8v5H8z',compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m4 6-3 5-5 3 3-5 5-3'};
function sticker(key){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('ui-sticker');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',symbols[key]);svg.append(p);return svg;}
document.querySelectorAll('.ui-home-quick button').forEach((b,i)=>b.prepend(sticker(['mountain','pack','compass'][i%3])));
const section=create('section',undefined,'ui-inspiration');section.id='ui-inspiration';section.dataset.uiView='home';section.setAttribute('aria-labelledby','ui-inspiration-title');
const head=create('div',undefined,'ui-inspiration-head'),copy=create('div');copy.append(create('p','A LITTLE FURTHER','ui-eyebrow'));const title=create('h2','下一片山野');title.id='ui-inspiration-title';copy.append(title);
const shuffle=create('button','换一批 ↻','ui-glass-button');shuffle.type='button';shuffle.disabled=true;head.append(copy,shuffle);
const rail=create('div',undefined,'ui-scenic-rail');rail.setAttribute('aria-label','国内徒步路线灵感');rail.tabIndex=0;
const status=create('p','正在打开山野灵感…','ui-inspiration-caption');status.setAttribute('role','status');section.append(head,rail,status);next.after(section);
if(document.body.dataset.uiView!=='home')section.classList.add('ui-view-hidden');
const dialog=create('dialog',undefined,'ui-scenic-dialog');dialog.setAttribute('aria-labelledby','ui-scenic-title');document.body.append(dialog);
dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
try{
 const response=await fetch('trail-catalog.json?v='+window.WenyeUI.release);if(!response.ok)throw Error('catalog');const routes=await response.json();let cursor=0;
 function detail(route){
  dialog.replaceChildren();const close=create('button','×','ui-scenic-close');close.type='button';close.setAttribute('aria-label','关闭路线详情');close.onclick=()=>dialog.close();
  const image=create('img');image.src='assets/trails/'+route.id+'.webp';image.alt=route.region+'目的地风景参考';
  const body=create('div',undefined,'ui-scenic-body'),label=create('p',route.region+' · '+route.landscape,'ui-eyebrow'),h=create('h2',route.name);h.id='ui-scenic-title';
  body.append(label,h,create('p',route.description),create('h3','为什么推荐'),create('p',route.why),create('h3','强度参考 · '+route.effort),create('p',route.notice));
  const source=create('a','查看景区／地方资料 ↗');source.href=route.source;source.target='_blank';source.rel='noopener noreferrer';body.append(source);
  const note=create('p','看山精选灵感，基于公开资料与模型知识整理；不是亲历测评或实时路况。距离与耗时取决于实际选段，规划时再确认。','ui-inspiration-caption');body.append(note);
  const credit=create('p',undefined,'ui-photo-credit'),link=create('a','图片：'+(route.credit?.author||'Wikimedia Commons')+' · '+(route.credit?.license||'查看原图许可'));link.href=route.credit?.url||'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(route.file);link.target='_blank';link.rel='noopener noreferrer';credit.append(link);if(route.credit?.licenseUrl){const license=create('a','许可条款');license.href=route.credit.licenseUrl;license.target='_blank';license.rel='noopener noreferrer';credit.append(document.createTextNode(' · '),license);}credit.append(document.createTextNode(' · 已缩放、展示时裁切；衍生图沿用原许可。目的地参考图，非实时路况。'));body.append(credit);
  const start=create('button','用这条路线开始规划 ↗','ui-scenic-start');start.type='button';const feedback=create('p');feedback.setAttribute('role','status');
  start.onclick=()=>{try{if(window.TrailSafety&&!TrailSafety.allowLeave())return;const data=TrailTrips.read();if(data.trips.length>=100)throw Error('已保存100个行程，请先整理档案后再新建。');const trip={id:crypto.randomUUID(),title:route.name,fields:{destination:route.region.replace(' · ','')+' '+route.name,preferred_route:route.name},food:'',water:'',gear:'',status:'preparing',created:Date.now()};TrailTrips.write({...data,active:trip.id,trips:[trip,...data.trips]});window.restorePlannerTrip?.();document.dispatchEvent(new CustomEvent('trail-trip-change'));dialog.close();window.WenyeUI.showView('itinerary',true);location.hash='itinerary';document.querySelector('#destination')?.focus();}catch(error){feedback.textContent='没有创建行程：'+error.message;}};
  body.append(start,feedback);dialog.append(image,close,body);dialog.showModal();
 }
 function render(){rail.replaceChildren();for(let i=0;i<4;i++){const route=routes[(cursor+i)%routes.length];const card=create('button',undefined,'ui-scenic-card');card.type='button';card.dataset.route=route.id;card.setAttribute('aria-label','查看'+route.name+'路线详情');const img=create('img');img.src='assets/trails/'+route.id+'.webp';img.alt=route.region+' · '+route.landscape;img.loading='lazy';img.width=800;img.height=600;const text=create('div',undefined,'ui-scenic-copy');text.append(create('span',route.region,'ui-scenic-region'),create('h3',route.name));const meta=create('p',undefined,'ui-scenic-meta');meta.append(sticker('mountain'),document.createTextNode(route.landscape+' · '+route.effort));text.append(meta);card.append(img,text);card.onclick=()=>detail(route);rail.append(card);}rail.scrollLeft=0;status.textContent='看山精选 · '+routes.length+' 条国内路线灵感 · 左右滑动看看风景';}
 shuffle.disabled=false;shuffle.onclick=()=>{cursor=(cursor+4)%routes.length;render();};render();
}catch{status.textContent='路线灵感暂时未能加载。';shuffle.disabled=false;shuffle.textContent='重新加载 ↻';shuffle.onclick=()=>location.reload();}
})();

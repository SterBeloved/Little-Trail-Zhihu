/* Wenye shell: presentation over existing planners, records and APIs. No data migration. */
(()=>{
'use strict';
const RELEASE='app20261211-1', $=s=>document.querySelector(s), main=$('main');
if(!main)return;
const isPlanner=!!$('#plan-form'), isJournal=!!$('#walks'), isTrip=!!$('#departure-content');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const iconPaths={profile:'M19 21v-2a7 7 0 0 0-14 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',teams:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',explore:'m15 9-2 4-4 2 2-4 4-2M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',itinerary:'M7 3h10v18H7zM10 7h4M10 11h4M10 15h4',archive:'M4 4h16v16H4zM4 15l5-5 4 4 3-3 4 4M15 8h.01'};
function icon(key){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','nav-icon');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',iconPaths[key]);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.6');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');svg.append(p);return svg;}
const nav=$('.bottom-tabs')||el('nav',undefined,'bottom-tabs');
const teamBadge=nav.querySelector('.team-badge');
nav.replaceChildren();nav.setAttribute('aria-label','主要导航');
const destinations=[['explore','探索','index.html#explore'],['itinerary','行程','index.html#itinerary'],['home','首页','index.html#home'],['teams','队伍','teams.html'],['archive','档案','journal.html']];
for(const [key,label,href]of destinations){const a=el('a');a.href=href;a.dataset.uiNav=key;a.append(icon(key),el('span',label));nav.append(a);}
if(!nav.isConnected)document.body.append(nav);
document.body.classList.add('wenye-nav-ready','wenye-redesign');
document.documentElement.dataset.uiRelease=RELEASE;
window.WenyePageURL=href=>{const u=new URL(href,location.href);u.searchParams.set('v',RELEASE);if(u.pathname.endsWith('/index.html')||u.pathname.endsWith('/')){if(u.hash==='#planner'||(!u.hash&&u.searchParams.has('plan')))u.hash='itinerary';else if(!u.hash)u.hash='home';}return u.href;};
// Version internal documents too: / and index.html otherwise keep independent HTTP caches.
const pageRoot=new URL('./',location.href);
function versionLink(a){try{const u=new URL(a.getAttribute('href'),location.href);if(u.origin!==pageRoot.origin||!u.pathname.startsWith(pageRoot.pathname))return;const name=u.pathname.slice(pageRoot.pathname.length);if(!['','index.html','journal.html','trip.html','teams.html','backup.html'].includes(name))return;if(a.getAttribute('href')?.startsWith('#'))return;u.searchParams.set('v',RELEASE);a.href=u.href;}catch{}}
document.querySelectorAll('a[href]').forEach(versionLink);
document.addEventListener('click',event=>{const a=event.target.closest('a[href]');if(a)versionLink(a);},true);

const top=$('body>header');
if(top){
 const brand=top.querySelector('.brand');if(brand){brand.replaceChildren(el('span','问野','ui-brand-cn'),el('span','little trail','ui-brand-en'));brand.setAttribute('aria-label','问野 Little Trail 首页');}
 const utility=el('div',undefined,'ui-utilities');const avatar=el('a',undefined,'ui-avatar');avatar.href='journal.html#profile';avatar.setAttribute('aria-label','我的资料管理');avatar.title='我的资料管理';avatar.append(icon('profile'));utility.append(avatar);top.querySelector('.ui-utilities')?.remove();top.append(utility);
 // Legacy text navigation is replaced by the five destinations and avatar.
 top.querySelectorAll('.toplinks>a').forEach(a=>a.remove());const examples=top.querySelector('.toplinks');if(examples){examples.classList.add('ui-planner-examples');main.prepend(examples);}
}
if(teamBadge)nav.querySelector('[data-ui-nav=teams]').append(teamBadge);
// Portal the companion panel out of the hero stacking context, above scenic cards.
const chatPanel=$('#ks-panel');if(chatPanel){document.body.append(chatPanel);chatPanel.addEventListener('keydown',event=>{if(event.key==='Escape')chatPanel.querySelector('.ks-close').click();});}
function markNav(key){for(const a of nav.querySelectorAll('a')){if(a.dataset.uiNav===key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
function trips(){try{return window.TrailTrips?.read().trips||[];}catch{return [];}}
function notes(t){const raw=t.trailNotes??t.companionWalk?.notes;return Array.isArray(raw)?raw.filter(n=>n&&typeof n==='object'):[];}
function photo(t){const n=notes(t).find(n=>typeof n.photo==='string'&&n.photo.length<=150000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(n.photo));return n?.photo||'';}
function tripName(t){return t.title||t.fields?.preferred_route||t.fields?.destination||'尚未命名的行程';}
function art(t){const media=el('div',undefined,'ui-route-image');const src=photo(t);if(src){const img=el('img');img.src=src;img.alt=tripName(t)+' · 我的山野随记';img.loading='lazy';media.append(img);}else{media.classList.add('ui-mountains');media.setAttribute('aria-label','山野插画，占位图并非路线实景');media.append(el('span','山野插画 · 非路线实景','ui-image-caption'));}return media;}
function routeLink(t){return 'index.html#itinerary/'+encodeURIComponent(t.id);}
function metrics(t){const r=t.workflow?.route||{};const out=[];if(typeof t.gpx?.distanceKm==='number')out.push(t.gpx.distanceKm.toFixed(1)+' km · GPX');else if(typeof r.distanceKm==='number')out.push(r.distanceKm+' km');if(typeof r.ascentM==='number')out.push(r.ascentM+' m 爬升');const hours=r.hours??t.departure?.expectedHours;if(typeof hours==='number')out.push(hours+' h');return out;}
function routeCard(t){const a=el('a',undefined,'ui-route-card');a.href='index.html#explore/trip/'+encodeURIComponent(t.id);a.append(art(t));const content=el('div',undefined,'ui-route-copy');content.append(el('small',t.status==='completed'?'走过的山野':'我的路线'),el('h3',tripName(t)),el('p',t.fields?.destination||t.fields?.preferred_route||'路线待补充'));const row=el('div',undefined,'ui-route-metrics');for(const value of metrics(t))row.append(el('span',value));content.append(row,el('span','查看行程 ↗','ui-card-action'));a.append(content);return a;}
let refreshHome=()=>{},refreshExplore=()=>{},showView=()=>{};
if(isPlanner){
 if(!location.hash&&!new URLSearchParams(location.search).has('plan'))history.replaceState(null,'',location.pathname+location.search+'#home');
 document.body.classList.add('ui-planner-page');
 const hero=$('.wenye-hero'),insights=$('#trail-insights');
 for(const child of main.children)child.dataset.uiView=child===hero?'home':child===insights?'explore':child.tagName==='FOOTER'?'all':'itinerary';
 hero.id='wenye-home';hero.setAttribute('aria-label','徒步规划首页');
 hero.classList.add('ui-home-hero');
 const title=$('#wenye-title');title.textContent='今天想去哪里？';
 const oldEnglish=hero.querySelector('.wenye-english');oldEnglish.textContent='WITH KANSHAN · LITTLE TRAIL';
 const greeting=hero.querySelector('.wenye-tagline');greeting.id='ui-greeting';
 const companion=$('#wenye-kanshan');if(companion){hero.insertBefore(companion,hero.querySelector('.wenye-hero-content'));companion.classList.add('ui-hero-companion');}
 const compose=el('form',undefined,'ui-home-compose');compose.id='ui-home-compose';
 const input=el('textarea');input.id='ui-home-message';input.rows=1;input.maxLength=1200;input.placeholder='告诉看山你的出行计划…';input.setAttribute('aria-label','告诉看山你的出行计划');input.required=true;
 const send=el('button','↗');send.type='submit';send.setAttribute('aria-label','和看山聊聊出行计划');compose.append(input,send);
 const privacy=el('p','发送后将使用现有看山对话服务；修改行程前仍需你确认。','ui-home-privacy');
 const quick=el('div',undefined,'ui-home-quick');quick.setAttribute('aria-label','快捷建议');
 function talk(text,submit=false){if(submit&&!TrailTrips.active()){TrailTrips.create();window.restorePlannerTrip?.();}const launch=$('#wenye-kanshan .ks-launch'),entry=$('#ks-panel .ks-compose input'),form=$('#ks-panel .ks-compose');if(!launch||!entry||!form)return;if(launch.getAttribute('aria-expanded')!=='true')launch.click();entry.value=text;entry.dispatchEvent(new Event('input',{bubbles:true}));if(submit)form.requestSubmit();else entry.focus();}
 compose.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())talk(input.value.trim(),true);});
 function renderQuick(){quick.replaceChildren();const t=window.TrailTrips?.active();const configured=!!(t?.fields?.destination||t?.workflow?.route?.name);const actions=configured?[['装备准备',()=>{location.hash='itinerary';window.TrailWorkflow?.setStage('prepare');document.querySelector('#wf-supplies')?.scrollIntoView({block:'start'})}],['推荐周末徒步路线',()=>talk('请推荐周末徒步路线，先结合当前资料确认出发地、时间与体能。',true)]]:[['推荐周末徒步路线',()=>talk('请推荐周末徒步路线，先确认我的出发地、时间与体能。',true)],['帮我规划一次徒步',()=>talk('请帮我规划一次徒步，使用当前行程资料，先确认缺少的信息。',true)]];for(const [label,fn]of actions){const b=el('button',label);b.type='button';b.onclick=fn;quick.append(b)}}renderQuick();

 hero.append(compose,privacy,quick);
 const next=el('section',undefined,'ui-next-section');next.id='ui-next';next.dataset.uiView='home';next.append(el('p','YOUR NEXT LITTLE ADVENTURE','ui-eyebrow'),el('h2','我的下一站'));const nextContent=el('div');next.append(nextContent);hero.after(next);
 const explore=el('section',undefined,'ui-explore-section');explore.id='wenye-explore';explore.dataset.uiView='explore';explore.append(el('h1','探索路线'));
 const tools=el('div',undefined,'ui-explore-tools');const search=el('input');search.type='search';search.placeholder='搜索已保存的目的地或路线';search.setAttribute('aria-label','搜索已保存路线');tools.append(search);const newPlan=el('a','＋ 规划新路线','ui-link-button');newPlan.href='#itinerary';tools.append(newPlan);explore.append(tools);
 const cards=el('div',undefined,'ui-route-grid');cards.setAttribute('aria-live','polite');explore.append(cards);insights.before(explore);
 refreshExplore=()=>{const query=search.value.trim().toLowerCase();cards.replaceChildren();const rows=trips().filter(t=>t.fields?.preferred_route||t.fields?.destination||t.plan?.text).filter(t=>(tripName(t)+' '+(t.fields?.destination||'')).toLowerCase().includes(query));for(const t of rows)cards.append(routeCard(t));if(!rows.length){const empty=el('div',undefined,'ui-empty');empty.append(el('h3',query?'还没找到这条路线':'暂无已保存路线'));const action=el('a',query?'清除搜索':'浏览推荐路线');action.href='#explore';action.className='ux-list-link';action.onclick=e=>{e.preventDefault();if(query){search.value='';refreshExplore()}else document.querySelector('#ux-explore-routes')?.scrollIntoView({block:'start'})};empty.append(action);cards.append(empty);}};
 search.oninput=refreshExplore;
 refreshHome=()=>{renderQuick();let nickname='',personal='';try{const p=JSON.parse(localStorage.getItem('little-trail-journal-v1')||'{}').profile;nickname=typeof p?.nickname==='string'?p.nickname.slice(0,60):'';if(window.WenyeMemory?.enabled())personal=WenyeMemory.greeting(WenyeMemory.context());}catch{}
 const hour=new Date().getHours();const hello=hour<5||hour>=23?'夜深了':hour<11?'早上好':hour<18?'午后好':'晚上好';greeting.textContent=personal||hello+(nickname?'，'+nickname:'')+'。';
 const t=(()=>{try{return TrailTrips.active();}catch{return null;}})();nextContent.replaceChildren();
 if(t&&((t.title&&!/^未命名行程 \d+$/.test(t.title))||Object.values(t.fields||{}).some(v=>String(v||'').trim()&&!['1','公共交通'].includes(String(v))))){const link=el('a',undefined,'ui-continue-card');link.href=routeLink(t);link.append(art(t));const copy=el('div');copy.append(el('small','继续上次行程'),el('h3',tripName(t)),el('p',[t.fields?.hike_date||'日期待定',t.fields?.preferred_route||t.fields?.destination||'路线待定'].join(' · ')),el('span','路线 · 装备 · 出发准备 →','ui-card-action'));link.append(copy);nextContent.append(link);}else{const a=el('a',undefined,'ui-start-card');a.href='#itinerary';a.onclick=()=>{window.TrailWorkflow?.create()};a.append(el('span','↗','ui-empty-symbol'),el('h3','创建第一条行程'));nextContent.append(a);}};
 let current='';
 showView=(view,focus=false)=>{if(!['home','explore','itinerary'].includes(view))view='home';current=view;document.body.dataset.uiView=view;if(companion){if(view==='home'){hero.insertBefore(companion,hero.querySelector('.wenye-hero-content'));companion.classList.add('ui-hero-companion');}else{document.body.append(companion);companion.classList.remove('ui-hero-companion');}}for(const child of main.children){const key=child.dataset.uiView;if(key)child.classList.toggle('ui-view-hidden',key!=='all'&&key!==view);}markNav(view);if(view==='home')refreshHome();if(view==='explore')refreshExplore();if(focus){const target=view==='home'?title:view==='explore'?explore.querySelector('h1'):$('#planner h2');if(target){target.tabIndex=-1;target.focus({preventScroll:true});}window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}};
 function hashView(){const h=location.hash.slice(1);return h==='explore'||h.startsWith('explore/')||h==='trail-insights'?'explore':h==='itinerary'||h.startsWith('itinerary/')||h==='planner'||h.startsWith('plan-section-')||h==='shopping-checklists'?'itinerary':new URLSearchParams(location.search).has('plan')?'itinerary':'home';}
 window.addEventListener('hashchange',()=>showView(hashView(),true));
 document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;if(b.id==='preview'||b.id==='fill-sample'||b.closest('#plan-form')||b.dataset.target==='plan-form')showView('itinerary');if(b.id==='ti-run'||b.dataset.target==='trail-insights')showView('explore');},true);
 document.addEventListener('submit',e=>{if(e.target.id==='plan-form')showView('itinerary');},true);
 document.addEventListener('trail-recommendation-rendered',()=>{showView('itinerary');refreshExplore();});
 let debounce;$('#plan-form').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{if(current==='home')refreshHome();},180);});
 document.addEventListener('trail-trip-change',()=>{refreshHome();refreshExplore();});
 showView(hashView());refreshExplore();
 // Keep the original planner in place; its existing step validation remains authoritative.
 const teamChoice=el('aside',undefined,'ui-team-choice');teamChoice.append(el('p','Solo 或朋友同行，可以直接规划；加入队伍不是必选项。'));const link=el('a','加入队伍，选择队内路线 →');link.href='teams.html';teamChoice.append(link);$('#plan-form').before(teamChoice);teamChoice.dataset.uiView='itinerary';
 const formTitle=el('div',undefined,'ui-planner-heading');formTitle.append(el('h1','行程'));formTitle.dataset.uiView='itinerary';$('#planner').before(formTitle);showView(hashView());
 function timeline(){for(const section of document.querySelectorAll('#plan-content>.plan-section')){if(section.dataset.uiTimeline)return;section.dataset.uiTimeline='true';const heading=section.querySelector('h3');if(!heading)continue;const details=el('details');details.open=true;details.className='ui-plan-module';const summary=el('summary',heading.textContent);summary.setAttribute('aria-label','展开或收起：'+heading.textContent);details.append(summary);for(const child of [...section.childNodes])if(child!==heading)details.append(child);heading.remove();section.append(details);}}
 new MutationObserver(timeline).observe($('#plan-content'),{childList:true});timeline();
}else{markNav(isJournal?'archive':isTrip?'itinerary':location.pathname.endsWith('teams.html')?'teams':'archive');}
if(isTrip){
 const content=$('#departure-content');content.classList.add('ui-trip-timeline');const overview=$('#departure-title')?.closest('section');if(overview)content.prepend(overview);
 for(const section of [...content.children]){if(section.tagName!=='SECTION'||section.id==='wenye-walk'||section.classList.contains('finish-trip'))continue;const h=section.querySelector('h2,h3');if(!h)continue;const details=el('details');details.open=!!section.querySelector('#departure-title');details.className='ui-trip-module';const summary=el('summary',h.textContent||'行程模块');details.append(summary);for(const n of [...section.childNodes])details.append(n);section.append(details);}
}
function revealModules(target){for(let n=target?.parentElement;n;n=n.parentElement)if(n.matches('details.ui-trip-module,details.ui-plan-module'))n.open=true;}
document.addEventListener('click',e=>{const control=e.target.closest('button,a');if(!control)return;if(['show-needed','show-unpacked','show-all-packing'].includes(control.id))revealModules($('#shopping-checklists'));if(control.getAttribute('href')?.startsWith('#')){const target=document.getElementById(control.getAttribute('href').slice(1));revealModules(target);}},true);
if(isJournal){
 const backupNote=$('.storage-note');if(backupNote)main.append(backupNote);
 document.body.classList.add('ui-archive-page');
 const fold=$('.profile-fold');if(fold){const profileDialog=el('dialog',undefined,'ui-profile-dialog');profileDialog.id='ui-profile-dialog';profileDialog.setAttribute('aria-label','我的资料管理');const close=el('button','×','ui-profile-close');close.type='button';close.setAttribute('aria-label','关闭资料管理');const closeProfile=()=>{const form=$('#profile');if(!window.TrailSafety||TrailSafety.allowFormClose(form)){if(profileDialog.classList.contains('is-closing'))return;const finish=()=>{profileDialog.close();profileDialog.classList.remove('is-closing');document.body.classList.remove('ui-profile-open');if(location.hash==='#profile')history.replaceState(null,'',location.pathname+location.search);};if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();}else{profileDialog.classList.add('is-closing');setTimeout(finish,280);}}};close.onclick=closeProfile;profileDialog.addEventListener('cancel',event=>{event.preventDefault();closeProfile();});const heading=el('h2','我的资料管理');fold.open=true;fold.querySelector('summary')?.remove();const content=el('div',undefined,'ui-profile-content');while(fold.firstChild)content.append(fold.firstChild);fold.remove();profileDialog.append(close,heading,content);document.body.append(profileDialog);let swipe=null;profileDialog.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('input,textarea,select,button,a'))swipe={x:e.touches[0].clientX,y:e.touches[0].clientY};else swipe=null;},{passive:true});profileDialog.addEventListener('touchend',e=>{if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;swipe=null;if(dx>85&&Math.abs(dy)<45)closeProfile();},{passive:true});profileDialog.addEventListener('click',e=>{if(e.target!==profileDialog)return;const r=profileDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)closeProfile();});function openProfile(){if(location.hash==='#profile'&&!profileDialog.open){document.body.classList.add('ui-profile-open');profileDialog.showModal();}}window.addEventListener('hashchange',openProfile);openProfile();}

 const moments=el('section',undefined,'ui-moments-section');moments.id='ui-moments';moments.append(el('h2','山野随记'));const gallery=el('div',undefined,'ui-photo-timeline');moments.append(gallery);$('#wenye-passport').before(moments);
 const renderMoments=()=>{gallery.replaceChildren();const rows=trips().flatMap(t=>notes(t).map(n=>({t,n}))).filter(({n})=>typeof n.text==='string'||n.photo).sort((a,b)=>(Number(b.n.time)||0)-(Number(a.n.time)||0)).slice(0,50);for(const {t,n}of rows){const card=el('article',undefined,'ui-moment');const src=typeof n.photo==='string'&&n.photo.length<=150000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(n.photo)?n.photo:'';if(src){const img=el('img');img.src=src;img.alt=tripName(t)+' · 山野随记';img.loading='lazy';card.append(img);}const copy=el('div');const time=el('time',Number(n.time)>0&&Number.isFinite(Number(n.time))?new Date(n.time).toLocaleDateString('zh-CN'):'日期未记录');copy.append(time,el('h3',tripName(t)));if(n.text)copy.append(el('p',String(n.text).slice(0,300)));const link=el('a','回到这段行程 ↗');link.href=routeLink(t);copy.append(link);card.append(copy);gallery.append(card);}if(!rows.length){const empty=el('div',undefined,'ui-empty');empty.append(el('span','✧','ui-empty-symbol'),el('h3','暂无随记'),el('p',''));const link=el('a','记录第一次徒步');link.href='#record';link.onclick=e=>{e.preventDefault();document.querySelector('#new-walk')?.click()};empty.append(link);gallery.append(empty);}};
 const decorateRecords=()=>{for(const record of $('#walks').querySelectorAll('.walk')){if(record.dataset.uiDecorated)continue;record.dataset.uiDecorated='true';const t=trips().find(t=>t.recordId===record.dataset.recordId);if(t&&photo(t))record.prepend(art(t));record.classList.add('ui-record-card');}};
 new MutationObserver(decorateRecords).observe($('#walks'),{childList:true});decorateRecords();renderMoments();
 window.addEventListener('storage',renderMoments);document.addEventListener('trail-local-restored',renderMoments);
}
// Visible release diagnostics; no credentials, records or request bodies are displayed.
const release=el('details',undefined,'ui-release');release.append(el('summary','问野 · '+RELEASE));const info=el('p','正在检查离线资源版本…');release.append(info);main.append(release);
async function inspectCache(){if(!('serviceWorker'in navigator)){info.textContent='界面 '+RELEASE+' · 当前浏览器不支持离线缓存';return;}try{const reg=await navigator.serviceWorker.getRegistration(new URL('./',location.href));if(!reg){info.textContent='界面 '+RELEASE+' · 当前未启用离线缓存';return;}await reg.update();const active=reg.active;if(!active){info.textContent='界面 '+RELEASE+' · 离线资源正在更新';return;}const channel=new MessageChannel();const result=await new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),3500);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data);};active.postMessage({type:'GET_VERSION'},[channel.port2]);});info.textContent='界面 '+RELEASE+' · 离线缓存 '+(result?.version||'旧版本正在更新，联网后刷新可同步');}catch{info.textContent='界面 '+RELEASE+' · 暂时无法检查离线缓存';}}
inspectCache();window.WenyeUI={release:RELEASE,refresh(){refreshHome();refreshExplore();},showView};
})();

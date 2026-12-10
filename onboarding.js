(()=>{
'use strict';
const C=window.WenyeOnboardingCore;if(!C)return;
const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,action)=>{const e=n('button',text);e.type='button';if(action)e.dataset.action=action;e.onclick=fn;return e};
let saved;try{saved=C.state(JSON.parse(localStorage.getItem(C.KEY)||'{}'))}catch{saved=C.state()}
let card=null,tour=null,tourStep=0,returnFocus=null;
const status=n('p',undefined,'ux-status');status.role='status';status.setAttribute('aria-live','polite');
function write(){try{localStorage.setItem(C.KEY,JSON.stringify(saved));return true}catch{status.textContent='引导状态未能保存，下次打开可能再次显示。';return false}}
function data(){let trips=[],journal={};try{trips=window.TrailTrips?.read().trips||[]}catch{}try{journal=JSON.parse(localStorage.getItem('little-trail-journal-v1')||'{}')}catch{}return C.progress(trips,saved,journal)}
function record(key){if(saved.evidence[key]||!C.TASKS.some(([k])=>k===key))return;saved.evidence[key]=true;write();render()}
function gotoTask(view,target,focus=false){location.hash=view;window.WenyeUI?.showView(view);requestAnimationFrame(()=>requestAnimationFrame(()=>{const el=document.querySelector(target);el?.scrollIntoView({block:'start',behavior:'instant'});if(focus)el?.focus({preventScroll:true})}))}
function navigate(task){if(window.WenyeApp){window.WenyeApp.onboarding(task);return}
 if(task==='explore')return gotoTask('explore','#ux-explore-routes');
 if(task==='community')return gotoTask('explore','#ti-route',true);
 if(task==='trip'){window.TrailWorkflow?.create();return gotoTask('itinerary','#trip-workspace')}
 window.TrailWorkflow?.setStage(task==='check'?'check':'prepare');gotoTask('itinerary',task==='supplies'?'#wf-supplies':'#trip-workspace');
}

function render(){if(!card)return;const p=data();card.hidden=saved.hidden||p.complete;card.replaceChildren();if(card.hidden)return;
 const h=n('h2','开始使用问野');h.id='ux-start-title';const close=btn('×',()=>{saved.hidden=true;write();render()},'quiet');close.className='ux-task-close';close.setAttribute('aria-label','隐藏开始使用卡片');
 const text=n('p','已完成 '+p.count+' / '+p.total,'ux-task-progress');text.setAttribute('aria-live','polite');const meter=n('progress');meter.max=p.total;meter.value=p.count;meter.setAttribute('aria-label','开始使用问野完成进度');
 const list=n('ol');for(const task of p.tasks){const row=n('li');row.dataset.done=String(task.done);row.append(n('span',task.done?'✓':'—'),n('span',task.label+(task.done?'（已完成）':'')));list.append(row)}
 const labels={explore:'探索徒步路线',community:'搜索知友经验',trip:'创建第一次行程',supplies:'准备装备与路餐',check:'完成行前检查'};const next=btn(labels[p.next],()=>navigate(p.next),'primary');next.className='ux-task-next';card.append(close,h,text,meter,list,next,status);
}
const next=document.querySelector('#ui-next');
if(next){card=n('section',undefined,'ux-task-card');card.id='ux-getting-started';card.dataset.uiView='home';card.setAttribute('aria-labelledby','ux-start-title');next.before(card);if(document.body.dataset.uiView!=='home')card.classList.add('ui-view-hidden');render()}
function finishTour(kind){saved.tour=kind;write();if(tour){tour.close();tour.remove();tour=null}window.removeEventListener('resize',position);window.visualViewport?.removeEventListener('resize',position);returnFocus?.focus?.({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});render()}
const steps=[['#ui-home-compose','和刘看山聊聊','输入目的地或出行想法，开始规划。'],['.bottom-tabs [data-ui-nav=explore]','探索路线','在探索中查看路线、知友经验与 AI 总结。'],['.bottom-tabs [data-ui-nav=itinerary]','准备行程','在行程中管理装备、路餐和行前检查。']];
function position(){if(!tour?.open)return;const target=document.querySelector(steps[tourStep][0]);if(!target)return;const r=target.getBoundingClientRect(),spot=tour.querySelector('.ux-tour-spot'),panel=tour.querySelector('.ux-tour-panel');const vw=window.visualViewport?.width||innerWidth,vh=window.visualViewport?.height||innerHeight;
 Object.assign(spot.style,{left:Math.max(4,r.left-5)+'px',top:Math.max(4,r.top-5)+'px',width:Math.min(vw-8,r.width+10)+'px',height:r.height+10+'px'});
 const ph=panel.getBoundingClientRect().height,pw=panel.getBoundingClientRect().width;let y=r.bottom+18;if(y+ph>vh-12)y=r.top-ph-18;y=Math.max(12,Math.min(y,vh-ph-12));Object.assign(panel.style,{left:Math.max(16,Math.min(r.left,vw-pw-16))+'px',top:y+'px'});
}
function drawTour(){const target=document.querySelector(steps[tourStep][0]);if(!target){finishTour('skipped');return}target.scrollIntoView({block:'center',behavior:'instant'});tour.replaceChildren();const spot=n('div',undefined,'ux-tour-spot');spot.setAttribute('aria-hidden','true');const panel=n('section',undefined,'ux-tour-panel'),heading=n('h2',steps[tourStep][1]);heading.id='ux-tour-title';const close=btn('×',()=>finishTour('skipped'),'quiet');close.className='ux-tour-close';close.setAttribute('aria-label','关闭新手引导');panel.append(close,n('p',(tourStep+1)+' / 3','ux-tour-step'),heading,n('p',steps[tourStep][2]));const controls=n('div',undefined,'ux-tour-actions');const back=btn('上一步',()=>{tourStep--;drawTour()});back.disabled=tourStep===0;controls.append(back,btn('跳过',()=>finishTour('skipped'),'quiet'),btn(tourStep===2?'完成':'下一步',()=>{if(tourStep===2)finishTour('completed');else{tourStep++;drawTour()}},'primary'));panel.append(controls);tour.append(spot,panel);position();requestAnimationFrame(position);controls.lastChild.focus({preventScroll:true});}
function startTour(){
 if(!next){location.href=window.WenyePageURL('index.html?guide=restart#home');return}
 document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==tour)d.close()});document.body.classList.remove('ui-profile-open');document.querySelector('#ks-panel .ks-close')?.click();location.hash='home';window.WenyeUI?.showView('home');returnFocus=document.activeElement;tourStep=0;
 if(tour){tour.close();tour.remove()}tour=n('dialog',undefined,'ux-tour');tour.setAttribute('aria-labelledby','ux-tour-title');tour.setAttribute('aria-label','问野首次使用引导');tour.addEventListener('cancel',e=>{e.preventDefault();finishTour('skipped')});document.body.append(tour);tour.showModal();drawTour();window.addEventListener('resize',position);window.visualViewport?.addEventListener('resize',position);
}
const profile=document.querySelector('.ui-profile-content');if(profile){const section=n('section');section.append(n('h3','使用引导'),btn('重新开启新手引导',startTour),btn('显示开始使用卡片',()=>{saved.hidden=false;write();render();location.href=window.WenyePageURL('index.html#home')}));profile.append(section)}
document.addEventListener('trail-onboarding-evidence',e=>record(e.detail?.task));
for(const event of ['trail-trip-change','trail-workflow-change','trail-checklist-updated','trail-local-restored'])document.addEventListener(event,render);
document.querySelector('#plan-form')?.addEventListener('change',render);
window.addEventListener('storage',e=>{if(e.key===C.KEY){try{saved=C.state(JSON.parse(e.newValue||'{}'))}catch{}}render()});
const feedback=n('div',undefined,'ux-snackbar');feedback.role='status';feedback.setAttribute('aria-live','polite');feedback.hidden=true;document.body.append(feedback);let feedbackTimer;
function announce(text){if(!text)return;feedback.textContent=text;feedback.hidden=false;clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.hidden=true,4500)}
const observed=document.querySelectorAll('#wf-status,#message,#departure-status,#team-status');for(const el of observed)new MutationObserver(()=>announce(el.textContent)).observe(el,{childList:true,subtree:true,characterData:true});
window.WenyeOnboarding={start:startTour,progress:data,record,showCard(){saved.hidden=false;write();render()}};
if(next){const params=new URLSearchParams(location.search),restart=params.get('guide')==='restart';if(restart){params.delete('guide');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+'#home')}if(restart||saved.tour==='new')requestAnimationFrame(()=>requestAnimationFrame(startTour))}
})();

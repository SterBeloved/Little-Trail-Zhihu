/* Zhihu edition: optional, trip-scoped community knowledge. No embedded credentials. */
(()=>{
 const host=document.getElementById('trail-insights');if(!host)return;
 const endpoint="https://little-trail-zhihu-api.shianqi1116.workers.dev/analyze";
 const $=id=>document.getElementById(id), results=$('ti-results'),status=$('ti-status'),go=$('ti-run'),route=$('ti-route'),profile=$('ti-profile');
 let controller=null,version=0,summaryReady=false;const markViewed=()=>{if(!summaryReady||document.body.dataset.uiView!=='explore')return;const r=results.getBoundingClientRect();if(r.top<innerHeight-60&&r.bottom>60)document.dispatchEvent(new CustomEvent('trail-onboarding-evidence',{detail:{task:'community'}}))};if('IntersectionObserver'in window)new IntersectionObserver(markViewed,{threshold:[0,.05,.2]}).observe(results);window.addEventListener('hashchange',()=>requestAnimationFrame(markViewed));window.addEventListener('scroll',markViewed,{passive:true});
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const val=id=>$(id)?.value?.trim()||'';
 function current(){try{return TrailTrips.active()?.id||null}catch{return null}}
 function setStatus(s){status.textContent=s}
 function safeLink(s){try{const u=new URL(s);return u.protocol==='https:'&&(u.hostname==='zhihu.com'||u.hostname.endsWith('.zhihu.com'))&&!u.username&&!u.password?u.href:''}catch{return ''}}
 function sync(){route.value=[val('destination'),val('preferred_route')].filter(Boolean).join(' ').slice(0,150);profile.value=[document.querySelector('[name=last_hike_effort]:checked')?.value,val('exercise_habits'),val('preferences_requests'),val('gear_details')].filter(Boolean).join('；').slice(0,500)}
 function reset(){summaryReady=false;version++;controller?.abort();controller=null;go.disabled=false;results.replaceChildren();setStatus('');sync()}
 function addTask(item,tripId,query,button){
  if(!tripId||current()!==tripId){setStatus('行程已切换，请重新分析。');return}
  try{
   const state=TrailTrips.read(),trip=state.trips.find(t=>t.id===tripId);
   if(!trip)throw Error();
   const tasks=Array.isArray(trip.communityTasks)?trip.communityTasks:[];
   if(tasks.length>=50){setStatus('每次行程最多50项社区准备事项。');return}
   const title=String(item.title||'').slice(0,150);
   if(tasks.some(t=>t.title===title&&t.query===query)){button.textContent='已加入';button.disabled=true;return}
   tasks.push({id:crypto.randomUUID(),title,advice:String(item.advice||'').slice(0,600),query,done:false,source:safeLink(item.evidence?.[0]?.url),verification:item.verification});
   trip.communityTasks=tasks;TrailTrips.write(state);renderTasks();button.textContent='已加入';button.disabled=true;
  }catch{setStatus('未能保存准备事项。')}
 }
 function renderTasks(){
  const box=$('ti-tasks');box.replaceChildren();let trip;try{trip=TrailTrips.active()}catch{return}
  const tasks=trip?.communityTasks||[];box.hidden=!tasks.length;if(!tasks.length)return;
  box.append(el('h3','本次行程 · 社区准备事项'));
  for(const task of tasks){
   const row=el('div','','ti-task'),label=el('label'),check=el('input');check.type='checkbox';check.checked=!!task.done;
   label.append(check,document.createTextNode(task.title));check.onchange=()=>changeTask(task.id,check.checked,false);
   const del=el('button','移除','text-button');del.type='button';del.onclick=()=>changeTask(task.id,false,true);
   row.append(label,del);box.append(row);
   if(task.advice)box.append(el('p',task.advice,'ti-muted'));
  }
 }
 function changeTask(id,done,remove){try{const v=TrailTrips.read(),t=v.trips.find(t=>t.id===v.active);if(!t)return;t.communityTasks=(t.communityTasks||[]).filter(x=>!remove||x.id!==id).map(x=>x.id===id?{...x,done}:x);TrailTrips.write(v);renderTasks()}catch{setStatus('未能保存修改。')}}
 function render(data,tripId,query){
  results.replaceChildren();
summaryReady=entries.length>0;const apply=el('button','应用到行程');apply.dataset.action='primary';apply.disabled=!entries.length;apply.type='button';apply.onclick=()=>window.TrailWorkflow?.applyRoute({name:query,origin:'知乎社区经验',community:(data.insights||[]).map(i=>i.title+'：'+i.advice+(i.condition?'（'+i.condition+'）':'')).join('\n'),sources:(data.insights||[]).flatMap(i=>(i.evidence||[]).filter(e=>safeLink(e.url)).map(e=>({url:e.url,title:e.title,kind:'community'})))});results.append(apply);

  results.append(el('p','参考 '+(data.postCount||0)+' 篇攻略、'+(data.commentSampleCount||0)+' 条评论样本。评论并非完整讨论串。','ti-muted'));
  if(data.stages?.some(s=>s.status==='failed'))results.append(el('p','部分分析未完成，以下仅显示成功的结果。','ti-warning'));
  for(const [name,subset] of [['攻略经验',entries.filter(x=>x.relation!=='supplement')],['评论区补充',entries.filter(x=>x.relation==='supplement')]]){
   const section=el('section','','ti-group');section.append(el('h3',name));
   if(!subset.length)section.append(el('p',name==='评论区补充'?'目前沒有通过校验的新增评论经验。':'暂无通过校验的攻略经验。','ti-muted'));
   for(const item of subset){
    const card=el('article','','ti-card');card.append(el('h4',item.title),el('p',item.advice));
    if(item.condition)card.append(el('p','适用：'+item.condition,'ti-muted'));
    if(item.verification==='needs_official_check')card.append(el('p','出发前須核实最新官方信息及个人适用性。','ti-warning'));
    const detail=el('details'),summary=el('summary','查看原文证据 · '+(item.evidence?.length||0));detail.append(summary);
    for(const e of item.evidence||[]){const quote=el('blockquote',e.quote);detail.append(quote);const url=safeLink(e.url);if(url){const a=el('a',(e.kind==='comment'?'评论所在文章：':'攻略：')+(e.title||'知乎原文'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';detail.append(a)}}
    card.append(detail);const add=el('button','＋ 加入准备事项','ti-add');add.type='button';add.disabled=!tripId;add.onclick=()=>addTask(item,tripId,query,add);card.append(add);section.append(card);
   }results.append(section);
  }requestAnimationFrame(markViewed);
 }
 $('ti-sync').onclick=sync;
 go.onclick=async()=>{if(go.disabled)return;
  const query=route.value.trim(),p=profile.value.trim();
  if(!query){setStatus('请先輸入想查詢的路线。');return}
  const tripId=current(),id=++version;controller?.abort();controller=new AbortController();const signal=controller.signal;
  summaryReady=false;go.disabled=true;go.setAttribute('aria-busy','true');results.replaceChildren();setStatus('正在搜索知乎攻略与评论，并整理原文证据…');
  let timeout;
  try{
   const headers=await window.WenyeAccess.headers(signal);timeout=setTimeout(()=>controller?.abort(),70000);
   const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({query:query.slice(0,150),profile:p.slice(0,500),count:3}),signal});
   if(id!==version)return;
   if(!res.ok)throw Error(res.status===401?'访问验证失败，请重试。':'分析服务暂时无法使用（'+res.status+'）。');
   const data=await res.json();if(id!==version)return;render(data,tripId,query);setStatus((data.insights||[]).length?'分析完成。':'没有找到通过核验的结果，请修改关键词后重新搜索。');if(!(data.insights||[]).length){const retry=el('button','修改关键词并重新搜索');retry.onclick=()=>{route.focus();route.select()};results.append(retry)}
  }catch(e){if(id===version)setStatus(signal.aborted?'分析逾时或已取消，请重試。':e.message==='Failed to fetch'?'无法连接分析服务，请檢查部署与跨域设定。':e.message||'分析失敗。');if(id===version){const retry=el('button','重试搜索');retry.onclick=()=>go.click();results.append(retry)}}
  finally{clearTimeout(timeout);if(id===version){go.disabled=false;controller=null;go.removeAttribute('aria-busy')}}
 };
 document.addEventListener('trail-trip-change',()=>{reset();renderTasks()});
 sync();renderTasks();
})();

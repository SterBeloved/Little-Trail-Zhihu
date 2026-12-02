/* Zhihu edition: optional, trip-scoped community knowledge. No embedded credentials. */
(()=>{
 const host=document.getElementById('trail-insights');if(!host)return;
 const endpoint="https://little-trail-zhihu-api.shianqi1116.workers.dev/analyze";
 const $=id=>document.getElementById(id), results=$('ti-results'),status=$('ti-status'),go=$('ti-run'),route=$('ti-route'),profile=$('ti-profile'),token=$('ti-token');
 let controller=null,version=0;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const val=id=>$(id)?.value?.trim()||'';
 function current(){try{return TrailTrips.active()?.id||null}catch{return null}}
 function setStatus(s){status.textContent=s}
 function safeLink(s){try{const u=new URL(s);return u.protocol==='https:'&&(u.hostname==='zhihu.com'||u.hostname.endsWith('.zhihu.com'))&&!u.username&&!u.password?u.href:''}catch{return ''}}
 function sync(){route.value=[val('destination'),val('preferred_route')].filter(Boolean).join(' ').slice(0,150);profile.value=[document.querySelector('[name=last_hike_effort]:checked')?.value,val('exercise_habits'),val('preferences_requests'),val('gear_details')].filter(Boolean).join('；').slice(0,500)}
 function reset(){version++;controller?.abort();controller=null;go.disabled=false;results.replaceChildren();setStatus('');sync()}
 function addTask(item,tripId,query,button){
  if(!tripId||current()!==tripId){setStatus('行程已切換，請重新分析。');return}
  try{
   const state=TrailTrips.read(),trip=state.trips.find(t=>t.id===tripId);
   if(!trip)throw Error();
   const tasks=Array.isArray(trip.communityTasks)?trip.communityTasks:[];
   if(tasks.length>=50){setStatus('每次行程最多50項社區準備事項。');return}
   const title=String(item.title||'').slice(0,150);
   if(tasks.some(t=>t.title===title&&t.query===query)){button.textContent='已加入';button.disabled=true;return}
   tasks.push({id:crypto.randomUUID(),title,advice:String(item.advice||'').slice(0,600),query,done:false,source:safeLink(item.evidence?.[0]?.url),verification:item.verification});
   trip.communityTasks=tasks;TrailTrips.write(state);renderTasks();button.textContent='已加入';button.disabled=true;
  }catch{setStatus('未能儲存準備事項。')}
 }
 function renderTasks(){
  const box=$('ti-tasks');box.replaceChildren();let trip;try{trip=TrailTrips.active()}catch{return}
  const tasks=trip?.communityTasks||[];box.hidden=!tasks.length;if(!tasks.length)return;
  box.append(el('h3','本次行程 · 社區準備事項'));
  for(const task of tasks){
   const row=el('div','','ti-task'),label=el('label'),check=el('input');check.type='checkbox';check.checked=!!task.done;
   label.append(check,document.createTextNode(task.title));check.onchange=()=>changeTask(task.id,check.checked,false);
   const del=el('button','移除','text-button');del.type='button';del.onclick=()=>changeTask(task.id,false,true);
   row.append(label,del);box.append(row);
   if(task.advice)box.append(el('p',task.advice,'ti-muted'));
  }
 }
 function changeTask(id,done,remove){try{const v=TrailTrips.read(),t=v.trips.find(t=>t.id===v.active);if(!t)return;t.communityTasks=(t.communityTasks||[]).filter(x=>!remove||x.id!==id).map(x=>x.id===id?{...x,done}:x);TrailTrips.write(v);renderTasks()}catch{setStatus('未能儲存修改。')}}
 function render(data,tripId,query){
  results.replaceChildren();
  const entries=Array.isArray(data.insights)?data.insights:[];
  results.append(el('p','參考 '+(data.postCount||0)+' 篇攻略、'+(data.commentSampleCount||0)+' 條評論樣本。評論並非完整討論串。','ti-muted'));
  if(data.stages?.some(s=>s.status==='failed'))results.append(el('p','部分分析未完成，以下僅顯示成功的結果。','ti-warning'));
  for(const [name,subset] of [['攻略經驗',entries.filter(x=>x.relation!=='supplement')],['評論區補充',entries.filter(x=>x.relation==='supplement')]]){
   const section=el('section','','ti-group');section.append(el('h3',name));
   if(!subset.length)section.append(el('p',name==='評論區補充'?'目前沒有通過校驗的新增評論經驗。':'暫無通過校驗的攻略經驗。','ti-muted'));
   for(const item of subset){
    const card=el('article','','ti-card');card.append(el('h4',item.title),el('p',item.advice));
    if(item.condition)card.append(el('p','適用：'+item.condition,'ti-muted'));
    if(item.verification==='needs_official_check')card.append(el('p','出發前須核實最新官方資訊及個人適用性。','ti-warning'));
    const detail=el('details'),summary=el('summary','查看原文證據 · '+(item.evidence?.length||0));detail.append(summary);
    for(const e of item.evidence||[]){const quote=el('blockquote',e.quote);detail.append(quote);const url=safeLink(e.url);if(url){const a=el('a',(e.kind==='comment'?'評論所在文章：':'攻略：')+(e.title||'知乎原文'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';detail.append(a)}}
    card.append(detail);const add=el('button','＋ 加入準備事項','ti-add');add.type='button';add.disabled=!tripId;add.onclick=()=>addTask(item,tripId,query,add);card.append(add);section.append(card);
   }results.append(section);
  }
 }
 $('ti-sync').onclick=sync;
 go.onclick=async()=>{
  const query=route.value.trim(),p=profile.value.trim(),key=token.value.trim();
  if(!query){setStatus('請先輸入想查詢的路線。');return}
  if(!key){setStatus('目前是受保護的測試版，請輸入本次測試存取碼。');return}
  const tripId=current(),id=++version;controller?.abort();controller=new AbortController();const signal=controller.signal;
  go.disabled=true;results.replaceChildren();setStatus('正在搜尋知乎攻略與評論，並整理原文證據…');
  const timeout=setTimeout(()=>controller?.abort(),70000);
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({query:query.slice(0,150),profile:p.slice(0,500),count:3}),signal});
   if(id!==version)return;
   if(!res.ok)throw Error(res.status===401?'存取碼不正確。':'分析服務暫時無法使用（'+res.status+'）。');
   const data=await res.json();if(id!==version)return;render(data,tripId,query);setStatus('分析完成。');
  }catch(e){if(id===version)setStatus(signal.aborted?'分析逾時或已取消，請重試。':e.message==='Failed to fetch'?'無法連接分析服務，請檢查部署與跨域設定。':e.message||'分析失敗。')}
  finally{clearTimeout(timeout);if(id===version){go.disabled=false;controller=null}}
 };
 document.addEventListener('trail-trip-change',()=>{reset();renderTasks()});
 sync();renderTasks();
})();

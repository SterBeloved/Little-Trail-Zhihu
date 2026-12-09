(()=> {
"use strict";
const files={idle:"待机_5秒_320x320_20fps_透明.gif",hello:"打招呼_4秒_320x320_20fps_透明.gif",work:"电脑_6秒_320x320_20fps_透明.gif",wander:"晃悠_320x320_3秒_20fps_透明.gif",sleep:"瞌睡_5秒_320x320_20fps_透明.gif",play:"运球_4秒_320x320_20fps_透明.gif"};
const root=document.createElement("aside");root.id="wenye-kanshan";root.setAttribute("aria-label","看山陪伴");
root.innerHTML='<button type="button" class="ks-launch" aria-label="打开看山陪伴" aria-expanded="false" aria-controls="ks-panel"><img alt="" decoding="async"><span class="ks-name">看山</span></button><section id="ks-panel" hidden><header class="ks-head"><div><strong>看山</strong><small>你的山野旅伴</small></div><button type="button" class="ks-close" aria-label="收起聊天">×</button></header><div class="ks-messages" role="log" aria-live="polite"></div><div class="ks-quick"><button type="button" data-target="plan-form">规划徒步</button><button type="button" data-target="trail-insights">知友经验</button><a href="journal.html">徒步档案</a></div><p class="ks-note">发送消息会将当前规划表、最多60项清单、最近对话及已开启的记忆传至模型服务，请勿填写敏感信息。</p><form class="ks-compose"><input maxlength="1200" autocomplete="off" placeholder="告诉看山你想做什么" aria-label="给看山留言"><button type="submit">发送</button></form><label class="ks-motion"><input type="checkbox">减少动画</label></section>';
document.body.append(root);
const launch=root.querySelector(".ks-launch"),img=launch.querySelector("img"),panel=root.querySelector("#ks-panel"),log=root.querySelector(".ks-messages"),motion=root.querySelector(".ks-motion input");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");motion.checked=reduced.matches;
let state="",timer=0,lastAction=Date.now(),open=false;
const status=document.createElement("span");status.className="ks-status";status.textContent="看山";launch.append(status);
function busy(){return !!requestController||!!document.querySelector("#run-panel:not([hidden])")||!!document.querySelector("#ti-run:disabled");}
function rest(){const h=new Date().getHours();return h<5||h>=23||Date.now()-lastAction>180000?"sleep":"idle";}
function show(s,ms=0){clearTimeout(timer);if(busy())s="work";if(motion.checked){img.hidden=true;status.hidden=false;}else{status.hidden=true;img.hidden=false;if(state!==s||!img.getAttribute("src"))img.src=encodeURIComponent(files[s]);}state=s;if(ms)timer=setTimeout(()=>show(rest()),ms);}
function add(t,role="assistant"){const p=document.createElement("p");p.className="ks-"+role;p.textContent=t;log.append(p);log.scrollTop=log.scrollHeight;}
function greeting(){try{const personalized=memory?.greeting(memorySnapshot());if(personalized)return personalized;}catch{}const h=new Date().getHours();return h<5||h>=23?"夜深了，今天也可以慢慢计划下一次出发。":h<11?"早上好，今天想去哪里走走？":h<18?"今天想探索哪一片山野？":"晚上好，一起准备下一次出发吧。";}
function toggle(v){open=v;panel.hidden=!v;launch.setAttribute("aria-expanded",String(v));launch.setAttribute("aria-label",v?"收起看山陪伴":"打开看山陪伴");lastAction=Date.now();if(v){if(!log.childElementCount)add(greeting());show("hello",4000);panel.querySelector(".ks-close").focus();}else{show(rest());launch.focus();}}
launch.addEventListener("click",()=>toggle(!open));root.querySelector(".ks-close").addEventListener("click",()=>toggle(false));
root.addEventListener("keydown",e=>{if(e.key==="Escape"&&open){e.stopPropagation();toggle(false);}});

const labels={destination:"目的地",preferred_route:"徒步路线",departure_point:"出发城市或车站",hike_date:"出行日期",hike_days:"徒步天数",available_hours:"每日徒步时间",trip_budget:"每人出行预算（元）",gear_budget:"装备预算（元）",transport_mode:"交通方式",hiking_party:"同行方式",last_hike:"上次徒步",exercise_habits:"运动习惯",gear_details:"装备需求",preferences_requests:"风景偏好与要求"};
const numeric={hike_days:[1,14,1],available_hours:[1,16,.5],trip_budget:[1,100000,1],gear_budget:[0,100000,1]};
const form=document.getElementById("plan-form"),compose=root.querySelector(".ks-compose"),entry=compose.querySelector("input"),send=compose.querySelector("button");
let history=[],requestController=null,pendingPatch=null,revision=0;
function snapshot(){const out={};for(const k of Object.keys(labels)){const el=form.elements.namedItem(k);if(!el||el.value==="")continue;out[k]=Object.hasOwn(numeric,k)?Number(el.value):el.value;}return out;}
function tripId(){try{return window.TrailTrips.active()?.id||null;}catch{return null;}}
function clearPatch(){pendingPatch?.remove();pendingPatch=null;}
form.addEventListener("input",()=>revision++);
form.addEventListener("change",()=>revision++);
document.addEventListener("trail-trip-change",()=>{revision++;history=[];clearPatch();requestController?.abort();log.replaceChildren();if(open)add("我们换到新的行程啦。想从哪里开始？");});
function valid(k,v){if(!Object.hasOwn(labels,k))return false;const el=form.elements.namedItem(k);if(!el)return false;
 if(Object.hasOwn(numeric,k)){const [lo,hi,step]=numeric[k];return typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi&&Number.isInteger(v/step);}
 if(typeof v!=="string"||!v.trim())return false;
 if(k==="hike_date")return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(k==="transport_mode")return Array.from(el.options).some(o=>o.value===v);
 if(k==="hiking_party")return Array.from(form.querySelectorAll('input[name="hiking_party"]')).some(o=>o.value===v);
 return el.maxLength>0&&v.length<=el.maxLength;
}
function display(k,v){if(k==="hiking_party"&&typeof v==="string")return v.startsWith("Solo")?"独自出行":"结伴同行";return String(v??"未填写");}

const actionLabels={plan:"生成徒步计划",search:"检索当前路线的知友经验",checklist:"查看准备清单",trip:"查看当前行程"};
function offerAction(action){
 if(!Object.hasOwn(actionLabels,action))return;
 const id=tripId(),rev=revision,base=JSON.stringify(snapshot());
 clearPatch();const box=document.createElement("div");box.className="ks-patch";const title=document.createElement("strong");title.textContent=actionLabels[action];box.append(title);
 const note=document.createElement("p");note.textContent=action==="plan"||action==="search"?"确认后将调用现有服务，并使用当前行程资料。":"确认后打开现有页面。";box.append(note);
 const buttons=document.createElement("div");buttons.className="ks-patch-actions";const yes=document.createElement("button"),no=document.createElement("button");yes.type=no.type="button";yes.textContent="确认执行";no.textContent="取消";buttons.append(yes,no);box.append(buttons);log.append(box);pendingPatch=box;log.scrollTop=log.scrollHeight;
 no.onclick=()=>{clearPatch();add("好，这次先不执行。");};
 yes.onclick=()=>{
 if(id!==tripId()||rev!==revision||JSON.stringify(snapshot())!==base||busy()){clearPatch();add("行程已变化或正在执行任务，请重新确认。");return;}
 clearPatch();
 if(action==="plan"){toggle(false);form.requestSubmit();return;}
 if(action==="search"){if(!snapshot().destination&&!snapshot().preferred_route){add("请先告诉我目的地或路线。");return;}const sync=document.getElementById("ti-sync"),run=document.getElementById("ti-run");if(!sync||!run||run.disabled){add("检索暂不可用。");return;}sync.click();toggle(false);document.getElementById("trail-insights").scrollIntoView({block:"start"});run.click();return;}
 if(action==="checklist"){if(!id){add("请先创建行程。");return;}const link=document.getElementById("open-trip-checklist");if(link&&!link.hidden){toggle(false);link.click();}else{add("当前首页没有可打开的准备清单，请先生成并保存计划，或进入徒步档案查看。");}return;}
 if(action==="trip"){toggle(false);document.querySelector(".trip-manager")?.scrollIntoView({block:"start"});}
 };
}



const memory=window.WenyeMemory;
const memoryBox=document.createElement("details");memoryBox.className="ks-memory";const memoryTitle=document.createElement("summary");memoryTitle.textContent="看山的记忆本";memoryBox.append(memoryTitle);
const memoryBody=document.createElement("div");memoryBox.append(memoryBody);panel.querySelector(".ks-note").before(memoryBox);
function renderMemory(){
 memoryBody.replaceChildren();
 if(!memory){memoryBody.textContent="记忆模块不可用。";return;}
 try{
 const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.checked=memory.enabled();label.append(check,document.createTextNode("允许看山引用长期偏好与近期徒步经历"));memoryBody.append(label);
 check.onchange=()=>{try{memory.setEnabled(check.checked);clearPatch();history=[];requestController?.abort();log.replaceChildren();renderMemory();add(check.checked?"以后聊天时，我可以参考你允许使用的徒步记忆。":"已关闭记忆引用，并清空本次对话上下文。原档案仍在本机。");}catch{renderMemory();add("未能保存记忆设置。");}};
 const note=document.createElement("p");note.textContent="与徒步档案共享。本次需求优先。开启后，发送消息时会将以下偏好及最近三次允许引用的记录摘要发送给模型。关闭不会删除原档案。";memoryBody.append(note);
 const base=memory.profile();const editor=document.createElement("form");editor.className="ks-memory-editor";
 for(const [key,labelText] of Object.entries(memory.labels)){const field=document.createElement("label");field.textContent=labelText;const input=document.createElement("textarea");input.name=key;input.maxLength=memory.limits[key];input.rows=2;input.value=base[key];field.append(input);editor.append(field);}
 const save=document.createElement("button");save.type="submit";save.textContent="保存偏好";editor.append(save);editor.onsubmit=e=>{e.preventDefault();try{memory.update(base,Object.fromEntries(new FormData(editor)));clearPatch();history=[];requestController?.abort();renderMemory();add("长期偏好已保存到本地徒步档案。");}catch(err){add(err.message);}};memoryBody.append(editor);
 const data=memory.context();const list=document.createElement("div");if(data){const heading=document.createElement("strong");heading.textContent="本次允许引用的历史经历";list.append(heading);for(const w of data.walks){const p=document.createElement("p");p.textContent=[w.date,w.route,Number.isFinite(w.distance)?w.distance+"公里":null,Number.isFinite(w.hours)?w.hours+"小时":null,w.effort?"吃力程度 "+w.effort+"/5":null].filter(Boolean).join(" · ");list.append(p);}if(!data.walks.length)list.append(document.createTextNode("暂无允许引用的经历。"));}memoryBody.append(list);
 const link=document.createElement("a");link.href="journal.html";link.textContent="管理历史记录及引用权限";memoryBody.append(link);
 }catch{memoryBody.textContent="无法读取本地记忆，请检查徒步档案。";}
}
memoryBox.addEventListener("toggle",()=>{if(memoryBox.open)renderMemory();});
function memorySnapshot(){try{return memory?.context()||null;}catch{return null;}}

function checklistSnapshot(){try{return window.TrailChecklist?.companionRead()||null;}catch{return null;}}
const statusLabels={owned:"已有",needed:"待买",bought:"已买",packed:"已装包",unpacked:"未装包"};
function offerChecklist(expected,changes,next){
 if(!Array.isArray(changes)||!changes.length){next();return;}
 if(!expected||!Array.isArray(expected.items)||JSON.stringify(checklistSnapshot())!==JSON.stringify(expected)){add("清单已变化或暂不可读取，请重新告诉我需要修改的物品。");return;}
 const keys=new Set();
 if(changes.length>10||!changes.every(c=>{if(!c||keys.has(c.key)||!Object.hasOwn(statusLabels,c.status)||!expected.items.some(i=>i.key===c.key))return false;keys.add(c.key);return true;})){add("无法确认清单物品或状态，未修改。");return;}
 clearPatch();const box=document.createElement("div");box.className="ks-patch";
 const title=document.createElement("strong");title.textContent="看山建议更新准备清单";box.append(title);
 for(const c of changes){const i=expected.items.find(i=>i.key===c.key),row=document.createElement("p");row.textContent=i.list+" · "+i.name+(i.quantity?"（"+i.quantity+"）":"")+"："+statusLabels[i.availability]+" / "+(i.packed?"已装包":"未装包")+" → "+statusLabels[c.status]+(c.status==="packed"&&i.availability==="needed"?"（同时标为已有）":c.status==="needed"?"（同时取消装包）":"");box.append(row);}
 const buttons=document.createElement("div");buttons.className="ks-patch-actions";const yes=document.createElement("button"),no=document.createElement("button");yes.type=no.type="button";yes.textContent="确认修改清单";no.textContent="暂不修改";buttons.append(yes,no);box.append(buttons);log.append(box);pendingPatch=box;log.scrollTop=log.scrollHeight;
 no.onclick=()=>{clearPatch();add("好，清单保持原样。");};
 yes.onclick=()=>{
  if(busy()||tripId()!==expected.tripId){clearPatch();add("正在执行其他任务或已切换行程，请重新确认。");return;}
  const result=window.TrailChecklist?.companionApply(expected,changes);
  clearPatch();if(!result?.ok){add(result?.error||"清单服务不可用，未修改。");return;}
  add("已更新 "+result.count+" 项准备事项，原清单也已同步。");
  history.push({role:"assistant",content:"用户已确认更新 "+result.count+" 项准备事项。"});history=history.slice(-8);next();
 };
}


function offerMemory(expected,patch,next){
 const changes=Object.entries(patch||{});if(!changes.length){next();return;}
 if(!expected||!memory||!memory.enabled()||JSON.stringify(memorySnapshot())!==JSON.stringify(expected)){add("记忆设置或内容已改变，请重新确认。");return;}
 if(!changes.every(([k,v])=>Object.hasOwn(memory.limits,k)&&typeof v==="string"&&v.length<=memory.limits[k])){add("记忆建议格式无效，未保存。");return;}
 const edits=changes.filter(([k,v])=>expected.profile[k]!==v);if(!edits.length){next();return;}
 clearPatch();const box=document.createElement("div");box.className="ks-patch";
 const title=document.createElement("strong");title.textContent="看山建议记住";box.append(title);
 for(const [k,v] of edits){const row=document.createElement("p");row.textContent=memory.labels[k]+"："+(expected.profile[k]||"未记录")+" → "+(v||"清除");box.append(row);}
 const buttons=document.createElement("div");buttons.className="ks-patch-actions";const yes=document.createElement("button"),no=document.createElement("button");yes.type=no.type="button";yes.textContent="确认记住";no.textContent="不保存";buttons.append(yes,no);box.append(buttons);log.append(box);pendingPatch=box;log.scrollTop=log.scrollHeight;
 no.onclick=()=>{clearPatch();add("好，长期偏好不变。");};
 yes.onclick=()=>{if(busy()||!memory.enabled()||JSON.stringify(memorySnapshot())!==JSON.stringify(expected)){clearPatch();add("记忆已变化，请重新确认。");return;}try{memory.update(expected.profile,Object.fromEntries(edits));clearPatch();if(memoryBox.open)renderMemory();history=[];add("已保存到本地记忆本。下次仍以你的当次需求为准。");next();}catch(err){clearPatch();add(err.message||"未能保存记忆。");}};
}

function propose(patch,base,rev,id,action,expected,checklistChanges,memoryContext,memoryPatch){
 const next=()=>offerChecklist(expected,checklistChanges,()=>offerMemory(memoryContext,memoryPatch,()=>offerAction(action)));
 const changes=Object.entries(patch||{}).filter(([k,v])=>valid(k,v)&&base[k]!==v);
 if(!changes.length){next();return;}
 clearPatch();const box=document.createElement("div");box.className="ks-patch";
 const title=document.createElement("strong");title.textContent="看山建议修改";box.append(title);
 for(const [k,v] of changes){const row=document.createElement("p");row.textContent=labels[k]+"："+display(k,base[k])+" → "+display(k,v);box.append(row);}
 const actions=document.createElement("div");actions.className="ks-patch-actions";
 const yes=document.createElement("button"),no=document.createElement("button");yes.type=no.type="button";yes.textContent="应用到规划表";no.textContent="暂不修改";actions.append(yes,no);box.append(actions);log.append(box);pendingPatch=box;log.scrollTop=log.scrollHeight;
 no.addEventListener("click",()=>{clearPatch();add("好，原来的资料保持不变。");});
 yes.addEventListener("click",()=>{
  if(revision!==rev||tripId()!==id||JSON.stringify(snapshot())!==JSON.stringify(base)||document.querySelector("#run-panel:not([hidden])")){clearPatch();add("这次行程的资料已经变化，我没有覆盖它。请重新告诉我想修改什么。");return;}
  if(!changes.every(([k,v])=>valid(k,v))){clearPatch();add("有些内容已不符合表单要求，未修改。");return;}
  for(const [k,v] of changes){form.elements.namedItem(k).value=String(v);}
  // Existing form listeners persist the draft and update derived state.
  for(const [k] of changes){const el=k==="hiking_party"?form.querySelector('input[name="hiking_party"]:checked'):form.elements.namedItem(k);el?.dispatchEvent(new Event("input",{bubbles:true}));el?.dispatchEvent(new Event("change",{bubbles:true}));}
  clearPatch();add("已将这些内容填入原规划表，你仍然可以手动调整。请查看页面的行程保存提示。");
  history.push({role:"assistant",content:"用户已确认并应用本次表单修改。"});next();
 });
}
compose.addEventListener("submit",async e=>{
 e.preventDefault();const message=entry.value.trim();if(!message||requestController)return;
 if(document.querySelector("#run-panel:not([hidden])")){add("正在生成行程，完成后我们再聊。");return;}
 clearPatch();const base=snapshot(),rev=revision,id=tripId(),previous=history.slice(-8),checklist=checklistSnapshot(),memoryContext=memorySnapshot();
 const controller=new AbortController();requestController=controller;entry.value="";send.disabled=true;entry.disabled=true;add(message,"user");show("work");
 let timeout;
 try{
  const endpoint=new URL(window.PLANNER_CONFIG.endpoint);endpoint.pathname=endpoint.pathname.replace(/\/plan\/?$/,"/chat");
  if(!endpoint.pathname.endsWith("/chat"))throw Error("对话服务地址尚未配置");
  const headers=await window.WenyeAccess.headers(controller.signal);
  timeout=setTimeout(()=>controller.abort(),45000);
  const r=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({workflow:window.TrailWorkflow?.context(),message,current:base,history:previous,memory:memoryContext,checklist:checklist?.items.slice(0,60).map(i=>({key:i.key,list:String(i.list||"").slice(0,100),name:String(i.name||"").slice(0,100),quantity:String(i.quantity||"").slice(0,40),availability:i.availability,packed:i.packed}))||[]}),signal:controller.signal});
  const data=await r.json();if(!r.ok)throw Error(data.error||"对话服务暂时不可用");
  if(controller.signal.aborted||tripId()!==id||JSON.stringify(memorySnapshot())!==JSON.stringify(memoryContext))return;
  if(typeof data.reply!=="string")throw Error("没有收到有效回复");
  add(data.reply);history.push({role:"user",content:message},{role:"assistant",content:data.reply});history=history.slice(-8);
  if(revision===rev&&JSON.stringify(snapshot())===JSON.stringify(base))propose(data.patch,base,rev,id,data.action,checklist,data.checklistChanges,memoryContext,data.memoryPatch);
  else if(Object.keys(data.patch||{}).length||data.checklistChanges?.length||Object.keys(data.memoryPatch||{}).length||data.action!=="none")add("你在等待期间修改了表单，我没有覆盖这些内容。");
 }catch(err){if(tripId()===id){add(err.name==="AbortError"?"这次对话已停止。":("暂时无法回复："+err.message));if(!entry.value)entry.value=message;}}
 finally{clearTimeout(timeout);requestController=null;entry.disabled=false;send.disabled=false;show(rest());if(open)entry.focus();}
});

motion.addEventListener("change",()=>show(state||rest()));reduced.addEventListener("change",e=>{motion.checked=e.matches;show(state||rest());});
root.querySelectorAll("[data-target]").forEach(b=>b.addEventListener("click",()=>{const target=document.getElementById(b.dataset.target);if(target){toggle(false);target.scrollIntoView({behavior:motion.checked?"auto":"smooth",block:"center"});add("你可以继续在原来的页面操作。");}}));
document.addEventListener("pointerdown",()=>{lastAction=Date.now();},{passive:true});
const observer=new MutationObserver(()=>{if(busy()&&state!=="work")show("work");else if(!busy()&&state==="work")show(rest());});
for(const el of [document.querySelector("#run-panel"),document.querySelector("#ti-run")])if(el)observer.observe(el,{attributes:true,attributeFilter:["hidden","disabled"]});
setInterval(()=>{if(document.hidden||busy()||open||motion.checked)return;if(rest()==="sleep"){if(state!=="sleep")show("sleep");return;}if(state==="sleep")show("idle");else if(state==="idle"){const s=Math.random()<.5?"wander":"play";show(s,s==="wander"?3000:4000);}},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)show(rest());});
img.addEventListener("error",()=>{img.hidden=true;status.hidden=false;});
show(rest());
})();
(()=> {
"use strict";
const files={idle:"待机_5秒_320x320_20fps_透明.gif",hello:"打招呼_4秒_320x320_20fps_透明.gif",work:"电脑_6秒_320x320_20fps_透明.gif",wander:"晃悠_320x320_3秒_20fps_透明.gif",sleep:"瞌睡_5秒_320x320_20fps_透明.gif",play:"运球_4秒_320x320_20fps_透明.gif"};
const root=document.createElement("aside");root.id="wenye-kanshan";root.setAttribute("aria-label","看山陪伴");
root.innerHTML='<button type="button" class="ks-launch" aria-label="打开看山陪伴" aria-expanded="false" aria-controls="ks-panel"><img alt="" decoding="async"><span class="ks-name">看山</span></button><section id="ks-panel" hidden><header class="ks-head"><div><strong>看山</strong><small>你的山野旅伴</small></div><button type="button" class="ks-close" aria-label="收起聊天">×</button></header><div class="ks-messages" role="log" aria-live="polite"></div><div class="ks-quick"><button type="button" data-target="plan-form">规划徒步</button><button type="button" data-target="trail-insights">知友经验</button><a href="journal.html">徒步档案</a></div><p class="ks-note">陪伴界面预览 · 自然语言 Agent 尚未接入</p><form class="ks-compose"><input disabled placeholder="聊天功能暂未开放" aria-label="给看山留言"><button type="submit" disabled>发送</button></form><label class="ks-motion"><input type="checkbox">减少动画</label></section>';
document.body.append(root);
const launch=root.querySelector(".ks-launch"),img=launch.querySelector("img"),panel=root.querySelector("#ks-panel"),log=root.querySelector(".ks-messages"),motion=root.querySelector(".ks-motion input");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");motion.checked=reduced.matches;
let state="",timer=0,lastAction=Date.now(),open=false;
const status=document.createElement("span");status.className="ks-status";status.textContent="看山";launch.append(status);
function busy(){return !!document.querySelector("#run-panel:not([hidden])")||!!document.querySelector("#ti-run:disabled");}
function rest(){const h=new Date().getHours();return h<5||h>=23||Date.now()-lastAction>180000?"sleep":"idle";}
function show(s,ms=0){clearTimeout(timer);if(busy())s="work";if(motion.checked){img.hidden=true;status.hidden=false;}else{status.hidden=true;img.hidden=false;if(state!==s||!img.getAttribute("src"))img.src=encodeURIComponent(files[s]);}state=s;if(ms)timer=setTimeout(()=>show(rest()),ms);}
function add(t){const p=document.createElement("p");p.textContent=t;log.append(p);log.scrollTop=log.scrollHeight;}
function greeting(){const h=new Date().getHours();return h<5||h>=23?"夜深了，今天也可以慢慢计划下一次出发。":h<11?"早上好，今天想去哪里走走？":h<18?"今天想探索哪一片山野？":"晚上好，一起准备下一次出发吧。";}
function toggle(v){open=v;panel.hidden=!v;launch.setAttribute("aria-expanded",String(v));launch.setAttribute("aria-label",v?"收起看山陪伴":"打开看山陪伴");lastAction=Date.now();if(v){if(!log.childElementCount)add(greeting());show("hello",4000);panel.querySelector(".ks-close").focus();}else{show(rest());launch.focus();}}
launch.addEventListener("click",()=>toggle(!open));root.querySelector(".ks-close").addEventListener("click",()=>toggle(false));
root.addEventListener("keydown",e=>{if(e.key==="Escape"&&open){e.stopPropagation();toggle(false);}});
root.querySelector(".ks-compose").addEventListener("submit",e=>e.preventDefault());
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
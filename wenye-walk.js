/* Local foreground companion. No GPS, background alerts or medical monitoring. */
(function(root){
"use strict";
function elapsed(s,now){return Math.max(0,(s.ended||now)-s.started);}
function moving(s,now){return Math.max(0,elapsed(s,now)-s.restTotal-(s.restStart?Math.max(0,(s.ended||now)-s.restStart):0));}
function transition(s,action,now){
 if(action==="start"&&!s)return {started:now,ended:0,restStart:0,restTotal:0,lastWater:now,notes:[]};
 if(!s||s.ended)return s;
 if(action==="rest"&&!s.restStart)return {...s,restStart:now};
 if(action==="resume"&&s.restStart)return {...s,restTotal:s.restTotal+Math.max(0,now-s.restStart),restStart:0};
 if(action==="water")return {...s,lastWater:now};
 if(action==="finish")return {...s,ended:now,restTotal:s.restTotal+(s.restStart?Math.max(0,now-s.restStart):0),restStart:0};
 return s;
}
root.WenyeWalk={elapsed,moving,transition};
if(typeof document==="undefined")return;
const host=document.getElementById("wenye-walk");if(!host)return;
const id=new URLSearchParams(location.search).get("id");
const $=x=>document.getElementById(x);
function trip(){return TrailTrips.read().trips.find(t=>t.id===id);}
function read(){return trip()?.companionWalk||null;}
function mutate(fn){const data=TrailTrips.read(),t=data.trips.find(t=>t.id===id);if(!t||t.status==="completed")throw Error("行程不可修改。");t.companionWalk=fn(t.companionWalk||null);TrailTrips.write(data);render();}
function act(a){try{mutate(s=>transition(s,a,Date.now()));$("walk-status").textContent="已保存到本机。";}catch(e){$("walk-status").textContent=e.message;}}
function clock(ms){const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(x=>String(x).padStart(2,"0")).join(":");}
function tick(){try{const s=read(),now=Date.now();$("walk-clock").textContent=s?clock(elapsed(s,now)):"00:00:00";$("walk-moving").textContent=s?clock(moving(s,now)):"00:00:00";$("walk-reminder").textContent=s&&!s.ended&&now-s.lastWater>=45*60000?"已过45分钟，方便时检查饮水和休息需求。":"按个人需要饮水和休息。";}catch{$("walk-status").textContent="无法读取本地记录。";}}
function render(){const t=trip();host.hidden=!t;if(!t)return;const s=t.companionWalk,active=!!s&&!s.ended&&t.status!=="completed";$("walk-start").hidden=!!s||t.status==="completed";$("walk-controls").hidden=!active;$("walk-note-form").hidden=!active;$("walk-rest").textContent=s?.restStart?"继续行走":"开始休息";$("walk-phase").textContent=t.status==="completed"?"已完成徒步":s?.ended?"计时已结束，可填写反馈":s?.restStart?"休息中":active?"徒步进行中":"准备出发";const list=$("walk-notes");list.replaceChildren();for(const n of s?.notes||[]){const li=document.createElement("li");li.textContent=new Date(n.time).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+" · "+n.text;list.append(li);}tick();}
$("walk-start").onclick=()=>act("start");$("walk-rest").onclick=()=>act(read()?.restStart?"resume":"rest");$("walk-water").onclick=()=>act("water");
$("walk-stop").onclick=()=>{if(confirm("结束本次计时？结束后仍需自行填写徒步反馈。"))act("finish");};
$("walk-note-form").onsubmit=e=>{e.preventDefault();const input=$("walk-note"),text=input.value.trim();if(!text)return;try{mutate(s=>{if(!s||s.ended)throw Error("计时尚未开始或已结束。");if(s.notes.length>=50)throw Error("最多保存50条随手记录。");return {...s,notes:[...s.notes,{time:Date.now(),text:text.slice(0,300)}]};});input.value="";$("walk-status").textContent="随手记录已保存。";}catch(e){$("walk-status").textContent=e.message;}};
window.addEventListener("storage",()=>{try{render();}catch{}});try{render();setInterval(tick,1000);}catch{$("walk-status").textContent="无法读取行程。";}
})(typeof window==="undefined"?globalThis:window);

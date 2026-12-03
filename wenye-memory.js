/* Local companion memory. Existing journal is the source of truth; no automatic upload. */
(function(root){
"use strict";
const KEY="little-trail-journal-v1",OPT="wenye-companion-memory-v1";
const limits={exercise:180,preferences:300,gear:300,food:200};
const labels={exercise:"运动习惯",preferences:"风景与强度偏好",gear:"已有装备",food:"饮食偏好"};
function read(){const raw=localStorage.getItem(KEY);const data=raw?JSON.parse(raw):{version:1,profile:{},walks:[]};if(data.version!==1||!Array.isArray(data.walks)||!data.profile||typeof data.profile!=="object")throw Error("无法读取徒步档案");return data;}
function enabled(){return localStorage.getItem(OPT)==="yes";}
function setEnabled(value){localStorage.setItem(OPT,value?"yes":"no");}
function profile(){const p=read().profile;return Object.fromEntries(Object.entries(limits).map(([k,n])=>[k,typeof p[k]==="string"?p[k].slice(0,n):""]));}
function context(){if(!enabled())return null;const d=read(),p=profile();const walks=d.walks.filter(w=>w?.use===true&&typeof w.route==="string"&&typeof w.date==="string").sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).map(w=>{
 const out={route:w.route.slice(0,180),date:w.date.slice(0,10)};
 for(const k of ["distance","ascent","hours"])if(typeof w[k]==="number"&&Number.isFinite(w[k]))out[k]=w[k];
 if(["1","2","3","4","5"].includes(w.effort))out.effort=w.effort;
 return out;
 });return {profile:p,walks};}
function update(expected,patch){const old=profile();if(JSON.stringify(old)!==JSON.stringify(expected))throw Error("偏好已变化，请重新确认。");const d=read();
 for(const [k,v] of Object.entries(patch)){if(!Object.hasOwn(limits,k)||typeof v!=="string"||v.length>limits[k])throw Error("记忆字段无效");}
 d.profile={...d.profile,...patch};localStorage.setItem(KEY,JSON.stringify(d));return profile();}

function greeting(data,now=new Date()){
 if(!data)return "";
 const w=data.walks?.[0],p=data.profile||{};
 if(w&&typeof w.route==="string"&&w.route.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(w.date)){
 const time=Date.parse(w.date+"T00:00:00Z"),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 const days=Math.floor((today-time)/86400000);
 if(Number.isFinite(days)&&days>=0&&days<=14){
 const route=w.route.trim().slice(0,60),distance=typeof w.distance==="number"&&w.distance>0&&w.distance<=200?"，记录了"+w.distance+"公里":"";
 if(["4","5"].includes(w.effort))return "你在记忆本里记录了「"+route+"」"+distance+"，吃力程度比较高。下次想安排轻松一些，还是先聊聊新的目标？";
 return "还记得你记录的「"+route+"」"+distance+"。下一次想探索新地方，还是沿着喜欢的路线继续走？";
 }
 }
 if(typeof p.preferences==="string"&&p.preferences.trim())return "你的记忆本里有风景与强度偏好。今天想沿用这些偏好，还是换一种体验？";
 if(typeof p.gear==="string"&&p.gear.trim())return "记忆本里已经记录了你的装备。今天想准备新行程，还是先检查装备？";
 return "";
}

root.WenyeMemory={labels,limits,enabled,setEnabled,profile,context,update,greeting};
})(window);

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
root.WenyeMemory={labels,limits,enabled,setEnabled,profile,context,update};
})(window);

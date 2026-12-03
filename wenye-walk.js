/* Local trail notes. No timer, GPS, reminders, or upload. */
(function(root){
"use strict";
const MAX_PHOTO=150000;
function cleanNotes(raw){
 return (Array.isArray(raw)?raw:[]).slice(0,50).flatMap((n,i)=>{
 if(!n||typeof n!=="object")return [];
 const text=typeof n.text==="string"?n.text.trim().slice(0,300):"";
 const photo=typeof n.photo==="string"&&n.photo.length<=MAX_PHOTO&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(n.photo)?n.photo:"";
 if(!text&&!photo)return [];
 return [{id:typeof n.id==="string"&&/^[a-zA-Z0-9-]{1,80}$/.test(n.id)?n.id:"legacy-"+i,time:typeof n.time==="number"&&Number.isFinite(n.time)&&n.time>=0&&n.time<=8640000000000000?n.time:0,text,photo}];
 });
}
root.WenyeWalk={cleanNotes};
if(typeof document==="undefined")return;
const host=document.getElementById("wenye-walk");if(!host)return;
const id=new URLSearchParams(location.search).get("id"),$=x=>document.getElementById(x);
function trip(){return TrailTrips.read().trips.find(t=>t.id===id);}
function notes(t){return cleanNotes(t?.trailNotes??t?.companionWalk?.notes);}
function mutate(fn){const data=TrailTrips.read(),t=data.trips.find(t=>t.id===id);if(!t)throw Error("找不到行程。");t.trailNotes=fn(notes(t));delete t.companionWalk;TrailTrips.write(data);render();}
function render(){const t=trip();host.hidden=!t;if(!t)return;const list=$("walk-notes");list.replaceChildren();const rows=notes(t);if(!rows.length){const p=document.createElement("p");p.textContent="不必记录每一步，遇到想留下的瞬间再来这里。";list.append(p);}
 for(const n of rows){const card=document.createElement("article");card.className="walk-note-card";const time=document.createElement("small");time.textContent=n.time?new Date(n.time).toLocaleString():"时间未记录";card.append(time);
 if(n.photo){const img=document.createElement("img");img.src=n.photo;img.alt="本次徒步随记照片";img.loading="lazy";card.append(img);}
 if(n.text){const p=document.createElement("p");p.textContent=n.text;card.append(p);}
 const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="删除随记";del.onclick=()=>{if(!confirm("删除这条随记？"))return;try{mutate(items=>items.filter(i=>i.id!==n.id));$("walk-status").textContent="随记已删除。";}catch(e){$("walk-status").textContent=e.message;}};card.append(del);list.append(card);}
}
async function compress(file){if(!file)return "";if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)throw Error("请选择12MB以内的 JPG、PNG 或 WebP 图片。");
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error("图片尺寸过大。");
 const canvas=document.createElement("canvas");let scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
 for(let attempt=0;attempt<5;attempt++){canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const photo=canvas.toDataURL("image/jpeg",.7);if(photo.length<=MAX_PHOTO)return photo;scale*=.72;}throw Error("照片压缩后仍然过大。");
 }finally{URL.revokeObjectURL(url);}}
$("walk-note-form").onsubmit=async e=>{e.preventDefault();const input=$("walk-note"),file=$("walk-photo"),button=e.currentTarget.querySelector("button[type=submit]"),text=input.value.trim(),selected=file.files[0];if(!text&&!selected){$("walk-status").textContent="写下一句话或选一张照片即可。";return;}button.disabled=true;
 try{const photo=await compress(selected);mutate(items=>{if(items.length>=50)throw Error("每次行程最多保存50条随记。");if(photo&&items.filter(n=>n.photo).length>=5)throw Error("每次行程最多保存5张照片。");return [...items,{id:crypto.randomUUID(),time:Date.now(),text:text.slice(0,300),photo}];});input.value="";file.value="";$("walk-status").textContent="已保存到本机。";}
 catch(e){$("walk-status").textContent=e.name==="QuotaExceededError"?"本地空间不足，请减少照片或先备份。":e.message||"未能保存随记。";}finally{button.disabled=false;}};
window.addEventListener("storage",()=>{try{render();}catch{}});try{render();}catch{$("walk-status").textContent="无法读取行程。";}
})(typeof window==="undefined"?globalThis:window);

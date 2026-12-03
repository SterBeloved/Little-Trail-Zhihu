/* Passport is a derived view of the local journal; no new persistent travel records. */
(function(root){
"use strict";
function stamps(walks,today=new Date()){
 const date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,"0"),String(today.getDate()).padStart(2,"0")].join("-");
 const seen=new Set();
 return (Array.isArray(walks)?walks:[]).filter(w=>{
 if(!w||typeof w.id!=="string"||seen.has(w.id)||typeof w.route!=="string"||!w.route.trim()||typeof w.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(w.date)||!Number.isFinite(Date.parse(w.date))||new Date(w.date).toISOString().slice(0,10)!==w.date||w.date>date)return false;
 seen.add(w.id);return true;
 }).map(w=>({id:w.id,route:w.route.trim().slice(0,180),date:w.date,distance:typeof w.distance==="number"&&Number.isFinite(w.distance)&&w.distance>=0&&w.distance<=200?w.distance:null,ascent:typeof w.ascent==="number"&&Number.isFinite(w.ascent)&&w.ascent>=0&&w.ascent<=15000?w.ascent:null})).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).map((s,i)=>({...s,number:i+1}));
}
function totals(items){return {count:items.length,distance:Math.round(items.reduce((sum,s)=>sum+(s.distance??0),0)*100)/100,measured:items.filter(s=>s.distance!==null).length};}
root.WenyePassport={stamps,totals};
if(typeof document==="undefined")return;
const host=document.getElementById("wenye-passport");if(!host)return;
const $=(id)=>document.getElementById(id);
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
let items=[],page=0;const pageSize=6;
function render(){
 const list=$("passport-stamps"),nav=$("passport-nav");list.replaceChildren();nav.replaceChildren();
 const t=totals(items);$("passport-count").textContent=String(t.count);$("passport-distance").textContent=t.measured?t.distance+" km":"—";$("passport-distance-note").textContent="有距离数据的 "+t.measured+" 次记录";
 if(!items.length){list.append(node("p","第一枚印章，留给你的第一次山野归来。保存一条已经完成的徒步记录，就会在这里出现。","passport-empty"));return;}
 const pages=Math.ceil(items.length/pageSize);page=Math.min(page,pages-1);
 for(const s of [...items].reverse().slice(page*pageSize,(page+1)*pageSize)){
 const card=node("article",undefined,"passport-stamp-card");card.append(node("span","No. "+String(s.number).padStart(3,"0"),"passport-number"));
 const seal=node("div",undefined,"passport-seal");seal.dataset.variant=String((s.number-1)%3);
 const ns="http://www.w3.org/2000/svg";const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 100 58");svg.setAttribute("aria-hidden","true");const path=document.createElementNS(ns,"path");path.setAttribute("d",["M5 51 33 13 48 35 62 6 95 51M25 24l8-11 8 12","M6 52 24 30 39 43 63 9 95 52M55 22l8-13 10 14","M8 52 34 18 47 34 59 23 92 52M27 27l7-9 8 11"][((s.number-1)%3)]);path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","2");path.setAttribute("stroke-linejoin","round");svg.append(path);seal.append(node("span","WENYE · TRAIL"),svg,node("span",s.date));card.append(seal,node("h3",s.route),node("p",[s.distance!==null?s.distance+" km":null,s.ascent!==null?"累计爬升 "+s.ascent+" m":null].filter(Boolean).join(" · ")||"未记录距离与爬升"));
 const link=node("a","查看徒步记录");link.href="#walks";link.onclick=()=>{const target=[...document.querySelectorAll("#walks [data-record-id]")].find(n=>n.dataset.recordId===s.id);if(target){requestAnimationFrame(()=>target.scrollIntoView({block:"center",behavior:"auto"}));}};card.append(link);list.append(card);
 }
 if(pages>1){const prev=node("button","上一页"),next=node("button","下一页");prev.type=next.type="button";prev.disabled=page===0;next.disabled=page===pages-1;prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};nav.append(prev,node("span",(page+1)+" / "+pages),next);}
}
root.WenyePassport.refresh=walks=>{items=stamps(walks);page=0;render();};
})(typeof window==="undefined"?globalThis:window);

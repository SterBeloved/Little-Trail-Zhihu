/* Pure evidence-based onboarding progress. An empty automatic draft is not a completed task. */
((root)=>{
'use strict';
const KEY='wenye-onboarding-v1';
const TASKS=[['explore','探索一条徒步路线'],['community','查看知友经验与 AI 总结'],['trip','创建第一次徒步行程'],['supplies','准备装备与路餐'],['check','完成行前检查']];
function state(raw={}){return {version:1,tour:['completed','skipped'].includes(raw.tour)?raw.tour:'new',hidden:raw.hidden===true,evidence:Object.fromEntries(TASKS.map(([key])=>[key,raw.evidence?.[key]===true]))}}
function progress(trips=[],saved={},journal={}){const s=state(saved),rows=Array.isArray(trips)?trips:[],walks=Array.isArray(journal.walks)?journal.walks:[];
 const meaningful=t=>Boolean(t.workflow?.route?.name||t.fields?.preferred_route||t.fields?.destination||t.plan?.text||t.departure?.route||t.recordId);
 const done={...s.evidence};
 done.explore ||= rows.some(meaningful)||walks.some(w=>w.route);
 done.community ||= rows.some(t=>Boolean(t.workflow?.route?.community?.trim()||t.communityTasks?.length));
 done.trip ||= rows.some(meaningful)||walks.length>0;
 done.supplies ||= rows.some(t=>{const items=(t.checklists||[]).flatMap(l=>l.items||[]).filter(i=>i.name&&Number(i.nutrition?.quantity??i.quantity??1)>0);return items.some(i=>i.category==='food')&&items.some(i=>i.category==='gear')||Boolean(t.food?.trim()&&t.gear?.trim())});
 done.check ||= rows.some(t=>{const w=t.workflow||{};return ['during','summary'].includes(w.stage)||(w.tasks?.length>0&&w.tasks.every(x=>['done','ignored'].includes(x.state)))||t.status==='completed'});
 const tasks=TASKS.map(([key,label])=>({key,label,done:!!done[key]})),count=tasks.filter(t=>t.done).length;
 return {tasks,count,total:TASKS.length,next:tasks.find(t=>!t.done)?.key||null,complete:count===TASKS.length};
}
root.WenyeOnboardingCore={KEY,TASKS,state,progress};
})(typeof window==='undefined'?globalThis:window);

/* Separate trip drafts; historical measurements stay in the journal. */
window.TrailTrips=(()=>{
 const key='little-trail-trips-v2';
 function read(){const raw=localStorage.getItem(key);if(!raw)return {version:2,active:null,trips:[]};const v=JSON.parse(raw);if(v.version!==2||!Array.isArray(v.trips))throw Error('Invalid trip data');return v}
 function write(v){localStorage.setItem(key,JSON.stringify(v))}
 function create(){const v=read();if(v.trips.length>=100)throw Error('最多保存100个行程');const trip={id:crypto.randomUUID(),title:'未命名行程 '+(1+Math.max(0,...v.trips.map(t=>Number(/^未命名行程 (\d+)$/.exec(t.title||'')?.[1]||0)))),fields:{},food:'',water:'',gear:'',status:'preparing',created:Date.now()};v.trips.unshift(trip);v.active=trip.id;write(v);return trip}
 function active(){const v=read();return v.trips.find(t=>t.id===v.active)||null}
 function update(patch){const v=read(),t=v.trips.find(t=>t.id===v.active);if(!t)throw Error('请先选择行程');Object.assign(t,patch);write(v);return t}
 function select(id){const v=read();if(!v.trips.some(t=>t.id===id))throw Error('找不到行程');v.active=id;write(v)}
 function updateById(id,patch){const v=read(),t=v.trips.find(t=>t.id===id);if(!t)throw Error('找不到行程');Object.assign(t,patch);write(v);return t}
 function remove(id){const v=read(),t=v.trips.find(t=>t.id===id);if(!t)return;v.trips=v.trips.filter(t=>t.id!==id);if(v.active===id)v.active=v.trips[0]?.id||null;write(v);return t}
 return {read,write,create,active,update,updateById,remove,select};
})();

/* Team persistence in a dedicated Durable Object instance, isolated from paid-model quotas. */
const teamReply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const teamText=(v,n)=>typeof v==='string'&&v.trim().length<=n?v.trim():'';
export async function handleWenyeTeams(state,request){
 const path=new URL(request.url).pathname,method=request.method;
 if(!['GET','POST'].includes(method))return teamReply({error:'不支持此方法'},405);
 const sql=state.storage.sql;
 sql.exec('CREATE TABLE IF NOT EXISTS wenye_teams (id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, body TEXT NOT NULL)');
 sql.exec('CREATE TABLE IF NOT EXISTS wenye_team_limits (k TEXT PRIMARY KEY,n INTEGER,expires INTEGER)');
 if(path==='/teams/health')return teamReply({available:true,version:'teams-v2',features:['approval','routes','invitations','multi-team']});
 const token=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(!/^[A-Za-z0-9_-]{43}$/.test(token))return teamReply({error:'请先建立队伍身份'},401);
 const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
 const hash=await digest(token),ip=await digest(request.headers.get('CF-Connecting-IP')||'unknown');
 let body={};if(method==='POST'){const raw=await request.text();if(raw.length>12000)return teamReply({error:'内容过长'},413);try{body=JSON.parse(raw)}catch{return teamReply({error:'数据格式错误'},400)}if(!body||typeof body!=='object'||Array.isArray(body))return teamReply({error:'数据格式错误'},400);}
 return state.storage.transactionSync(()=>{
  const now=Date.now(),minute=Math.floor(now/60000),key=ip+':'+minute,limit=method==='POST'?40:180;
  sql.exec('DELETE FROM wenye_team_limits WHERE expires<?',now);const used=sql.exec('SELECT n FROM wenye_team_limits WHERE k=?',key).toArray()[0]?.n||0;
  if(used>=limit)return teamReply({error:'操作太频繁，请稍后重试'},429);
  sql.exec('INSERT INTO wenye_team_limits(k,n,expires) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1',key,now+120000);
  const save=t=>sql.exec('INSERT INTO wenye_teams(id,code,body) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET code=excluded.code,body=excluded.body',t.id,t.code,JSON.stringify(t));
  const parse=row=>row?JSON.parse(row.body):null;
  const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
  if(path==='/teams/create'&&method==='POST'){
   const name=teamText(body.name,80),nickname=teamText(body.nickname,40);if(!name||!nickname)return teamReply({error:'请填写队名和昵称'},400);
   const all=sql.exec('SELECT body FROM wenye_teams').toArray().map(parse),existing=all.find(t=>t.members.some(m=>m.hash===hash));
   if(existing)return teamReply({team_id:existing.id,role:'captain'});
   if(all.length>=2000)return teamReply({error:'队伍服务暂达容量上限'},409);
   let c=code();while(sql.exec('SELECT id FROM wenye_teams WHERE code=?',c).toArray().length)c=code();
   const t={id:crypto.randomUUID(),code:c,name,created_at:now,members:[{id:crypto.randomUUID(),hash,nickname,role:'captain',status:'active',last_read:0}],routes:[],notices:[]};save(t);return teamReply({team_id:t.id,role:'captain'},201);
  }
  if(path==='/teams/join'&&method==='POST'){
   const c=teamText(body.code,12).replace(/[\s-]/g,'').toUpperCase(),nickname=teamText(body.nickname,40);if(!/^[A-HJ-NP-Z2-9]{8}$/.test(c)||!nickname)return teamReply({error:'请填写8位邀请编号和昵称'},400);
   const t=parse(sql.exec('SELECT body FROM wenye_teams WHERE code=?',c).toArray()[0]);if(!t)return teamReply({error:'邀请编号无效或已更换'},404);
   let me=t.members.find(m=>m.hash===hash);if(me?.status==='rejected')return teamReply({error:'此申请未获批准，请联系队长'},403);
   if(!me){if(t.members.length>=200)return teamReply({error:'此队伍人数已达上限'},409);me={id:crypto.randomUUID(),hash,nickname,role:'member',status:'pending',last_read:0};t.members.push(me);save(t);}
   return teamReply({team_id:t.id,role:me.role,status:me.status},201);
  }
  const match=path.match(/^\/teams\/([a-f0-9-]{36})(?:\/(members|routes|notices|read|invite|leave)(?:\/([a-f0-9-]{36}))?)?$/);if(!match)return teamReply({error:'找不到此功能'},404);
  const [,id,action,itemId]=match,t=parse(sql.exec('SELECT body FROM wenye_teams WHERE id=?',id).toArray()[0]);if(!t)return teamReply({error:'队伍不存在'},404);
  const me=t.members.find(m=>m.hash===hash);if(!me||me.status==='rejected')return teamReply({error:'没有此队伍的访问权限'},403);
  const captain=me.role==='captain'&&me.status==='active',publicMember=m=>({id:m.id,nickname:m.nickname,role:m.role,status:m.status,last_read:m.last_read});
  if(method==='GET'&&!action){if(me.status==='pending')return teamReply({team:{id:t.id,name:t.name},me:publicMember(me),members:[],routes:[],notices:[],unread:0});return teamReply({team:{id:t.id,name:t.name,...(captain?{join_code:t.code}:{})},me:publicMember(me),members:t.members.filter(m=>m.status==='active'||captain&&m.status==='pending').map(publicMember),routes:t.routes,notices:t.notices.map(n=>({...n,read_count:t.members.filter(m=>m.status==='active'&&m.last_read>=n.id).length})),unread:t.notices.filter(n=>n.id>me.last_read).length});}
  if(method!=='POST')return teamReply({error:'不支持此方法'},405);
  if(action==='leave'){if(captain)return teamReply({error:'队长请保留管理身份'},409);t.members=t.members.filter(m=>m!==me);for(const r of t.routes)r.participants=r.participants.filter(x=>x!==me.id);save(t);return teamReply({ok:true});}
  if(me.status!=='active')return teamReply({error:'请等待队长批准入队'},403);
  if(action==='read'){const n=Number(body.notice_id);if(!Number.isSafeInteger(n)||!t.notices.some(x=>x.id===n))return teamReply({error:'通知不存在'},404);me.last_read=Math.max(me.last_read,n);save(t);return teamReply({ok:true});}
  if(action==='routes'&&itemId&&body.action==='participate'){const route=t.routes.find(r=>r.id===itemId);if(!route)return teamReply({error:'路线不存在'},404);if(!route.participants.includes(me.id))route.participants.push(me.id);save(t);return teamReply({route});}
  if(!captain)return teamReply({error:'只有此队伍的队长可以管理'},403);
  if(action==='members'&&itemId){const member=t.members.find(m=>m.id===itemId);if(!member||member.role==='captain')return teamReply({error:'申请或队员不存在'},404);if(body.action==='approve'&&member.status==='pending')member.status='active';else if(body.action==='reject'&&member.status==='pending')member.status='rejected';else if(body.action==='remove'&&member.status==='active'){member.status='rejected';for(const r of t.routes)r.participants=r.participants.filter(x=>x!==member.id);}else return teamReply({error:'此操作与当前申请状态不符'},409);save(t);return teamReply({ok:true});}
  if(action==='routes'){
   const fields={};for(const [key,max] of Object.entries({destination:180,preferred_route:200,hike_date:10,departure_point:200}))if(typeof body.fields?.[key]==='string')fields[key]=teamText(body.fields[key],max);
   const title=teamText(body.title,180);if(!title||!fields.destination)return teamReply({error:'请填写路线名字与目的地'},400);
   let route=itemId?t.routes.find(r=>r.id===itemId):null;if(itemId&&!route)return teamReply({error:'路线不存在'},404);
   if(!route){if(t.routes.length>=30)return teamReply({error:'每个队伍最多管理30条路线'},409);route={id:crypto.randomUUID(),participants:[],created_at:now};t.routes.push(route);}
   Object.assign(route,{title,fields,description:teamText(body.description,2000),updated_at:now});save(t);return teamReply({route},201);
  }
  if(action==='invite'){let c=code();while(sql.exec('SELECT id FROM wenye_teams WHERE code=?',c).toArray().length)c=code();t.code=c;save(t);return teamReply({join_code:c});}
  if(action==='notices'){const title=teamText(body.title,100),content=teamText(body.body,2000),rid=teamText(body.request_id,36);if(!title||!content||!/^[a-f0-9-]{36}$/.test(rid))return teamReply({error:'通知内容无效'},400);if(!t.notices.some(n=>n.request_id===rid)){t.notices.unshift({id:Math.max(now,(t.notices[0]?.id||0)+1),title,body:content,author:me.nickname,request_id:rid,created_at:now});t.notices=t.notices.slice(0,100);}save(t);return teamReply({ok:true},201);}
  return teamReply({error:'找不到此功能'},404);
 });
}

// Run with Node 20+: node --test zhihu-backend/worker.test.mjs
// No real network requests or production secrets.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("./worker.js",import.meta.url),"utf8");
const worker=(await import("./worker.js")).default;
const quota={idFromName:name=>name,get:()=>({fetch:async()=>Response.json({allowed:true})})};
const env={WENYE_QUOTA:quota,ZHIHU_SECRET:"fake",ZHIHU_TEST_TOKEN:"test",LLM_PROVIDER:"qwen",LLM_MODEL:"qwen3.8-flash",LLM_API_KEY:"fake",LLM_BASE_URL:"https://fixture.cn-beijing.maas.aliyuncs.com/compatible-mode/v1"};
const post="测试攻略：上坡路段没有补给，需要提前检查饮用水。";
const comment="我们走完以后发现手套可以减少登山杖摩擦。";
const fixture={Code:0,Data:{Items:[{ContentID:"1",Title:"测试攻略",Url:"https://zhuanlan.zhihu.com/p/1",ContentText:post,CommentInfoList:[{Content:comment}]}]}};
const candidate=(relation,sourceId,quote,category="equipment")=>({title:relation,advice:"出发前检查装备。",condition:"仅供参考",category,relation,evidence:[{sourceId,quote}]});
const goodPost=candidate("advice","S1","上坡路段没有补给","food_water");
const goodComment=candidate("supplement","S1C1","手套可以减少登山杖摩擦");
const invalidComment=candidate("supplement","S1C1","这句话并不存在于评论原文");
const mockResponse=insights=>Response.json({choices:[{message:{content:JSON.stringify({insights})},finish_reason:"stop"}],usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15}});
async function request(path="/analyze",body={query:"测试路线",count:1},token="test",method="POST"){
 const res=await worker.fetch(new Request("https://test.example"+path,{method,headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},...(method==="GET"?{}:{body:JSON.stringify(body)})}),env);
 return {status:res.status,data:await res.json()};
}
async function mocked(t,fn,source=fixture){
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  if(String(url).includes("developer.zhihu.com"))return Response.json(source);
  const input=JSON.parse(JSON.parse(options.body).messages[1].content);
  return fn(Boolean(input.comments));
 });
}
test("health and unauthorized requests",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw Error("Unexpected network")});
 assert.equal((await request("/health",{}, "", "GET")).status,200);
 assert.equal((await request("/analyze",{query:"测试"},"bad")).status,401);
 assert.equal((await request("/analyze",{query:""})).status,400);
 assert.equal((await request("/analyze",{query:"测试",count:6})).status,400);
});
test("separate post and comment analysis, verified quote, diagnostics and usage",async t=>{
 await mocked(t,isComment=>mockResponse(isComment?[goodComment,invalidComment]:[goodPost]));
 const {status,data}=await request();
 assert.equal(status,200);assert.equal(data.commentInsightCount,1);
 assert.equal(data.insights.length,2);assert.equal(data.rejected,1);
 assert.equal(data.rejections[0].reason,"quote_or_source_mismatch");
 assert.equal(data.insights[0].verification,"needs_official_check");
 assert.equal(data.insights[1].evidence[0].url,fixture.Data.Items[0].Url);
 assert.equal(data.usage.totalTokens,30);
});
test("comment failure preserves post insights",async t=>{
 await mocked(t,isComment=>isComment?new Response("",{status:503}):mockResponse([goodPost]));
 const {status,data}=await request();assert.equal(status,200);
 assert.equal(data.insights.length,1);assert.equal(data.stages[1].status,"failed");
});
test("no comments does not invoke comment analysis",async t=>{
 await mocked(t,isComment=>{assert.equal(isComment,false);return mockResponse([goodPost]);},{Code:0,Data:{Items:[{...fixture.Data.Items[0],CommentInfoList:[]}]}});
 const {data}=await request();assert.equal(data.commentInsightCount,0);assert.equal(data.stages.length,1);
});
test("search stays independent of Qwen",async t=>{
 await mocked(t,()=>{throw Error("Unexpected model call")});
 const {status,data}=await request("/search");assert.equal(status,200);assert.equal(data.items[0].comments[0],comment);
});
test("both model calls fail",async t=>{
 await mocked(t,()=>new Response("",{status:503}));
 const {status,data}=await request();assert.equal(status,502);assert.equal(data.stages.length,2);
});

test("private mode rejects missing auth; public mode fails closed without bindings",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw Error("Unexpected network")});
 const r=new Request("https://test.example/plan",{method:"POST",body:"{}"});
 assert.equal((await worker.fetch(r.clone(),env)).status,401);
 assert.equal((await worker.fetch(r.clone(),{...env,PUBLIC_ACCESS:"true"})).status,503);
});
test("plan validates destination before network calls",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw Error("Unexpected network")});
 assert.equal((await request("/plan",{inputs:{destination:"",hike_days:2,available_hours:5,trip_budget:600}})).status,400);
});
test("CORS allows only explicitly configured origin",async()=>{
 const r=origin=>new Request("https://test.example/plan",{method:"OPTIONS",headers:{Origin:origin}});
 const configured={...env,ALLOWED_ORIGINS:"https://example.test"};
 const ok=await worker.fetch(r("https://example.test"),configured);
 assert.equal(ok.status,204);assert.match(ok.headers.get("Access-Control-Allow-Headers"),/X-Turnstile-Token/);
 assert.equal((await worker.fetch(r("https://other.test"),configured)).status,403);
});
test("nationwide plan returns completion event, source URLs and missing-data disclosures",async t=>{
 const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  const u=new URL(url);
  if(u.hostname==="geocoding-api.open-meteo.com")return Response.json({results:[]});
  if(u.pathname.endsWith("/global_search"))return Response.json({Code:0,Data:{Items:[]}});
  if(u.pathname.endsWith("/zhihu_search"))return Response.json(fixture);
  const input=JSON.parse(JSON.parse(options.body).messages[1].content);
  assert.equal(input.fields.hike_days,2);assert.equal(input.fields.currency,"CNY");assert.equal(input.weather.status,"location_not_resolved");
  return Response.json({choices:[{message:{content:"# 路线摘要\n\n路线名称：测试路线"},finish_reason:"stop"}]});
 });
 const res=await worker.fetch(new Request("https://test.example/plan",{method:"POST",headers:{Authorization:"Bearer test","Content-Type":"application/json"},body:JSON.stringify({inputs:{destination:"测试城市",hike_date:date,hike_days:2,available_hours:5,trip_budget:600}})}),env);
 assert.equal(res.status,200);assert.match(res.headers.get("Content-Type"),/text\/event-stream/);
 const evt=JSON.parse((await res.text()).split("\n")[0].slice(6));
 assert.equal(evt.event,"workflow_finished");assert.match(evt.data.outputs.travel_plan,/https:\/\/zhuanlan\.zhihu\.com\/p\/1/);assert.match(evt.data.outputs.travel_plan,/本次没有取得/);
});

test("companion only returns permitted, validated form edits",async t=>{
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  const input=JSON.parse(JSON.parse(options.body).messages[1].content);
  assert.equal(input.current.destination,"原目的地");
  return Response.json({choices:[{message:{content:JSON.stringify({reply:"我们一起准备吧。",patch:{destination:"武功山",hike_days:2,trip_budget:600,gear_budget:-1,hike_date:"2026-02-30",available_hours:5.3,transport_mode:"飞机",delete_trip:true,__proto__:null}})},finish_reason:"stop"}]});
 });
 const {status,data}=await request("/chat",{message:"去武功山两天，预算600",current:{destination:"原目的地"}});
 assert.equal(status,200);
 assert.deepEqual(data.patch,{destination:"武功山",hike_days:2,trip_budget:600});
});
test("companion rejects empty messages before upstream calls",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw Error("Unexpected network")});
 assert.equal((await request("/chat",{message:"  "})).status,400);
 assert.equal((await request("/chat",{message:"徒步"},"bad")).status,401);
});

test("companion checklist edits are restricted to supplied IDs and allowed states",async t=>{
 const checklist=[{key:"list/pole",name:"登山杖",list:"装备",availability:"needed",packed:false},{key:"list/bread",name:"面包",list:"路餐",availability:"owned",packed:false}];
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  const input=JSON.parse(JSON.parse(options.body).messages[1].content);
  assert.equal(input.checklist.length,2);assert.equal(input.checklist[0].name,"登山杖");
  return Response.json({choices:[{message:{content:JSON.stringify({reply:"建议更新登山杖。",patch:{},action:"delete",checklistChanges:[{key:"list/pole",status:"bought"},{key:"list/bread",status:"delete"},{key:"other/unknown",status:"packed"}]})},finish_reason:"stop"}]});
 });
 const {status,data}=await request("/chat",{message:"登山杖买好了",checklist});
 assert.equal(status,200);assert.deepEqual(data.checklistChanges,[{key:"list/pole",status:"bought"}]);assert.equal(data.action,"none");
});
test("companion rejects ambiguous duplicate checklist edits",async t=>{
 t.mock.method(globalThis,"fetch",async()=>Response.json({choices:[{message:{content:JSON.stringify({reply:"确认状态",checklistChanges:[{key:"list/pole",status:"bought"},{key:"list/pole",status:"packed"}]})},finish_reason:"stop"}]}));
 const {status,data}=await request("/chat",{message:"登山杖",checklist:[{key:"list/pole",name:"登山杖"}]});
 assert.equal(status,200);assert.deepEqual(data.checklistChanges,[]);
});

test("companion memory is opt-in and excludes unsupported data",async t=>{
 t.mock.method(globalThis,"fetch",async(url,options)=>{
 const input=JSON.parse(JSON.parse(options.body).messages[1].content);
 if(input.memory){assert.deepEqual(input.memory.profile,{preferences:"森林"});assert.deepEqual(input.memory.walks,[{route:"山路",date:"2026-11-29",distance:20}]);}
 return Response.json({choices:[{message:{content:JSON.stringify({reply:"建议记住。",memoryPatch:{preferences:"森林与摄影",food:"",nickname:"不应保存",gear:"x".repeat(301)}})},finish_reason:"stop"}]});
 });
 const off=await request("/chat",{message:"记住我喜欢森林"});
 assert.equal(off.status,200);assert.deepEqual(off.data.memoryPatch,{});
 const on=await request("/chat",{message:"记住我喜欢森林和摄影",memory:{profile:{preferences:"森林",nickname:"private"},walks:[{route:"山路",date:"2026-11-29",distance:20,heart:150,recovery:"private"}]}});
 assert.equal(on.status,200);assert.deepEqual(on.data.memoryPatch,{preferences:"森林与摄影",food:""});
});


test('workflow rejects unsupported modes and health without explicit upload consent',async()=>{assert.equal((await request('/assist',{mode:'unknown'})).status,400);assert.equal((await request('/assist',{mode:'health',context:{tripId:'test'},health:{pain:8}})).status,400)});
test('workflow sends real structured trip context and strips health from generic requests',async t=>{let sent;t.mock.method(globalThis,'fetch',async(url,options)=>{sent=JSON.parse(options.body);return Response.json({choices:[{message:{content:JSON.stringify({tasks:[{title:'核对水源开放情况',risk:'normal',change:{action:'remove',itemId:'invented'}}]})}}]})});const r=await request('/assist',{mode:'check',context:{tripId:'test',route:{distanceKm:8,community:'已核验的测试引文'},items:[{id:'actual',name:'水'}],health:{pain:8}}});assert.equal(r.status,200);assert.equal(r.data.tasks[0].change,null);const payload=JSON.parse(sent.messages[1].content);assert.equal(payload.context.route.distanceKm,8);assert.equal(payload.context.health,undefined)});
test('vision never silently falls back to text-only models',async()=>{const res=await worker.fetch(new Request('https://test.example/assist',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify({mode:'vision',context:{tripId:'test'},image:'data:image/png;base64,AAAA'})}),{...env,LLM_MODEL:'text-only-model'});assert.equal(res.status,503);assert.match((await res.json()).error,/手动录入/)});
test('vision invalid images rejected before provider calls',async()=>{assert.equal((await request('/assist',{mode:'vision',context:{tripId:'test'},image:'https://external.test/image.jpg'})).status,400)});
test('public assist requests reserve the existing protected chat quota',async t=>{let kind;const q={idFromName:n=>n,get:()=>({fetch:async(url,options)=>{kind=JSON.parse(options.body).kind;return Response.json({allowed:true})}})};const res=await worker.fetch(new Request('https://test.example/assist',{method:'POST',headers:{Authorization:'Bearer test','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({mode:'unknown'})}),{...env,PUBLIC_ACCESS:'true',QUOTA_HASH_SECRET:'isolated-test-hash',TURNSTILE_SECRET:'isolated-test-secret',TURNSTILE_HOSTNAMES:'example.test',WENYE_QUOTA:q});assert.equal(res.status,400);assert.equal(kind,'chat')});
test('community numeric claims require matching original quoted evidence',async t=>{await mocked(t,()=>request(),fixture);t.mock.method(globalThis,'fetch',async(url,options)=>{if(String(url).includes('developer.zhihu.com'))return Response.json(fixture);return mockResponse([{...goodComment,advice:'补给点每800米一处'}])});const r=await request();assert.equal(r.status,200);assert.equal(r.data.insights.length,0);assert.ok(r.data.rejections.some(r=>r.detail==='numeric_claim_without_quoted_evidence'))});

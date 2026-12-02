// Run with Node 20+: node --test zhihu-backend/worker.test.mjs
// No real network requests or production secrets.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("./worker.js",import.meta.url),"utf8");
const worker=(await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"))).default;
const env={ZHIHU_SECRET:"fake",ZHIHU_TEST_TOKEN:"test",LLM_PROVIDER:"qwen",LLM_MODEL:"qwen3.8-flash",LLM_API_KEY:"fake",LLM_BASE_URL:"https://fixture.cn-beijing.maas.aliyuncs.com/compatible-mode/v1"};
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

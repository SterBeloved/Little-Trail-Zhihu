import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const source=fs.readFileSync(new URL("../wenye-memory.js",import.meta.url),"utf8");
function setup(data){const values=new Map([["little-trail-journal-v1",JSON.stringify(data)]]);const context={window:{},localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};vm.runInNewContext(source,context);return context.window.WenyeMemory;}
test("disabled memory yields no context or personalized greeting",()=>{const m=setup({version:1,profile:{preferences:"森林"},walks:[]});assert.equal(m.context(),null);assert.equal(m.greeting(m.context()),"");});
test("only authorized recent walks inform greetings",()=>{const m=setup({version:1,profile:{preferences:"森林"},walks:[{route:"私人路线",date:"2026-12-03",use:false},{route:"公开路线",date:"2026-12-01",use:true,distance:20,effort:"5",heart:160}]});m.setEnabled(true);const d=m.context();assert.equal(d.walks.length,1);assert.equal(d.walks[0].heart,undefined);const msg=m.greeting(d,new Date(2026,11,3));assert.match(msg,/公开路线.*20公里.*吃力/);assert.doesNotMatch(msg,/私人路线/);assert.doesNotMatch(m.greeting(d,new Date(2027,0,3)),/公开路线/);});
test("future walks do not trigger historical greeting",()=>{const m=setup({version:1,profile:{},walks:[{route:"未来路线",date:"2026-12-05",use:true}]});m.setEnabled(true);assert.equal(m.greeting(m.context(),new Date(2026,11,3)),"");});

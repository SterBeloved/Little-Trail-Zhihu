// Isolated test server for the actual deployed Worker and Durable Object. No paid calls.
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import worker,{WenyeQuota} from '../zhihu-backend/worker.js';
const db=new DatabaseSync(':memory:');
const state={storage:{
 transactionSync(fn){db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}},
 sql:{exec(query,...args){const stmt=db.prepare(query);if(stmt.columns().length){const rows=stmt.all(...args);return {toArray:()=>rows};}stmt.run(...args);return {toArray:()=>[]};}}
}};
const object=new WenyeQuota(state);
const env={ALLOWED_ORIGINS:'http://127.0.0.1:4173',WENYE_QUOTA:{idFromName:name=>name,get:()=>({fetch:request=>object.fetch(request)})}};
http.createServer(async(req,res)=>{
 try{let body='';for await(const part of req)body+=part;
 const request=new Request('http://127.0.0.1:4174'+req.url,{method:req.method,headers:{...req.headers,'CF-Connecting-IP':'isolated-browser-test'},...(body?{body}:{})});
 const response=await worker.fetch(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
 }catch(error){console.error(error);res.writeHead(500);res.end('test server error');}
}).listen(4174,'127.0.0.1',()=>console.log('Isolated team server ready on 4174'));

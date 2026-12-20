import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {server} from './render.mjs';
import worker,{select,Reply} from './worker.mjs';
import {answer} from './studio.mjs';

const msg={from:{id:5},chat:{id:5,type:'private'},date:Math.floor(Date.now()/1000),message_id:7,
 business_connection_id:'one',text:'Здравствуйте! Хочу записаться на эпиляцию. Сколько стоит комплекс?'};
test('only eligible inquiries',()=>{
 const pick=m=>select({business_message:{...msg,...m}},42);
 assert.match(answer(pick({}).topic),/3 000 ₽/);
 for(const m of [{from:{id:42}},{sender_business_bot:{}},{date:1},{text:'Привет'},{text:'Отменить запись на эпиляцию'},{text:'Противопоказания для эпиляции?'},{chat:{id:5,type:'group'}}])assert.equal(pick(m),undefined);
 assert.equal(select({message:msg},42),undefined);
});
test('Render requires auth and sends only a fixed response through the proxy',async t=>{
 const key='a'.repeat(64), ticket='b'.repeat(64);
 const endpoint='https://test.demo.workers.dev';
 let calls=0;
 const svc=server(endpoint,key,async(url,init)=>{
   assert.equal(url,endpoint+'/api/sendMessage');
   assert.equal(init.headers.Authorization,'Bearer '+ticket);
   assert.match(JSON.parse(init.body).text,/DIKIDI/);
   calls++;return new Response();
 });
 svc.listen(0,'127.0.0.1');await once(svc,'listening');t.after(()=>svc.close());
 const root='http://127.0.0.1:'+svc.address().port;
 assert.equal((await fetch(root+'/health')).status,200);
 const post=auth=>fetch(root+'/reply',{method:'POST',headers:{Authorization:auth},
   body:JSON.stringify({ticket,topic:select({business_message:msg},42).topic})});
 assert.equal((await post('invalid')).status,403);
 assert.equal((await post('Bearer '+key)).status,200);
 assert.equal(calls,1);
});
test('fallback, owner permissions, duplicate and ping',async t=>{
 const old=globalThis.fetch;t.after(()=>globalThis.fetch=old);
 let owner=40,sends=0,probes=0;
 const store=new Map();
 const env={BOT_TOKEN:'test',RENDER_URL:'https://test.onrender.com',MASTER_ID:'42'};
 const obj=new Reply({storage:{get:k=>store.get(k),put:(k,v)=>store.set(k,v),setAlarm:()=>{}},id:'abc'},env);
 globalThis.fetch=async(url,opt)=>{
   if(url.endsWith('/getBusinessConnection'))return Response.json({ok:true,result:{id:'one',user:{id:owner},is_enabled:true,rights:{can_reply:true}}});
   if(url.endsWith('/reply'))throw Error('offline');
   if(url.endsWith('/health')){probes++;return new Response()}
   assert.ok(url.endsWith('/sendMessage'));
   assert.equal(JSON.parse(opt.body).chat_id,5);
   sends++;return Response.json({ok:true,result:{}});
 };
 const start=()=>obj.fetch(new Request('https://internal/start',{method:'POST',body:JSON.stringify(select({business_message:msg},42))}));
 assert.equal((await start()).status,200);assert.equal(sends,0);owner=42;
 assert.equal((await start()).status,200);assert.equal((await start()).status,200);
 assert.equal(sends,1);
 let ping;await worker.scheduled({},env,{waitUntil:p=>{ping=p}});await ping;assert.equal(probes,1);
});

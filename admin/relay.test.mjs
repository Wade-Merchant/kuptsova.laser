import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {relay} from './relay.mjs';
import {once} from 'node:events';

test('private replies, access restrictions, limits and failure handling', async t=>{
 const db=new DatabaseSync(':memory:');
 const sent=[];
 const {server,receive}=relay(db,42,async (method,p)=>{
   if(p.text.endsWith('offline'))throw Error('private');
   sent.push({method,...p});
   return {message_id:sent.length,chat:{id:42}};
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>{server.close();db.close();});
 const post=async(path,key='',data={},origin='https://www.kuptsovalaser.ru')=>{
   const r=await fetch('http://127.0.0.1:'+server.address().port+'/'+path,{
     method:'POST',headers:{origin,authorization:'Bearer '+key,'content-type':'application/json'},
     body:JSON.stringify(data)
   });
   assert.equal(r.headers.get('cache-control'),'no-store');
   return {status:r.status,...await r.json()};
 };
 const {key:a}=await post('start'),{key:b}=await post('start');
 assert.notEqual(a,b);
 assert.equal((await post('start','',{},'https://example.org')).status,403);
 assert.equal((await post('poll','a'.repeat(64),{after:0})).status,401);
 assert.equal((await post('send',a,{text:'x'.repeat(401)})).status,400);
 for(const text of ['person@example.org','+7 (000) 000-00-00'])assert.equal((await post('send',a,{text})).status,422);
 for(const key of [a,b])assert.equal((await post('send',key,{text:'Q'})).ok,true);
 assert.notEqual(sent[0].text,sent[1].text);
 assert.ok(sent.every(m=>m.method==='sendMessage' && m.chat_id===42 && !m.disable_notification && !m.text.includes(a)));
 const reply=(mid,text,overrides={})=>receive({message:{chat:{id:42,type:'private'},from:{id:42},
   message_id:mid+100,reply_to_message:{message_id:mid},text,...overrides}});
 reply(1,'foreign',{from:{id:11}});
 reply(1,'group',{chat:{id:42,type:'group'}});
 reply(1,'unlinked',{reply_to_message:null});
 reply(99,'missing');
 reply(2,'B');reply(1,'A');reply(1,'A');
 const items=async(key,after=0)=>(await post('poll',key,{after})).items;
 assert.deepEqual((await items(a)).map(i=>i.body),['A']);
 assert.deepEqual((await items(b)).map(i=>i.body),['B']);
 assert.deepEqual(await items(a,(await items(a))[0].seq),[]);
 assert.deepEqual(await post('send',a,{text:'offline'}),{status:502});
 for(let i=0;i<4;i++)await post('start');
 assert.equal((await post('start')).status,429);
 db.exec('UPDATE chats SET expires=0');
 assert.equal((await post('poll',a,{after:0})).status,401);
});

test('owner diagnostic verifies replies received in reverse order',async t=>{
 const {checkDialogs}=await import('./relay.mjs');
 const db=new DatabaseSync(':memory:');
 const codes=[];
 const {server,receive}=relay(db,42,async (method,p)=>{
   codes.push(p.text.split(' ').at(-1));
   if(codes.length===2)setTimeout(()=>{
     for(const mid of [2,1])receive({message:{chat:{type:'private',id:42},from:{id:42},
       message_id:mid+10,reply_to_message:{message_id:mid},text:codes[mid-1]}});
   },20);
   return {message_id:codes.length,chat:{id:42}};
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>{server.close();db.close()});
 assert.equal(await checkDialogs(server.address().port,2000,10),true);
});

test('Telegram diagnostics distinguish network stages and HTTP denial, redact secrets',async()=>{
 const {telegramCall}=await import('./relay.mjs');
 const {EventEmitter}=await import('node:events');
 const {Readable}=await import('node:stream');
 function mock(status){
  return opts=>{
   assert.equal(opts.hostname,'api.telegram.org');
   assert.equal(opts.autoSelectFamily,true);
   assert.equal(opts.family,undefined);
   const r=new EventEmitter();
   r.destroy=()=>{};
   r.end=()=>{
    const s=new EventEmitter();
    s.connecting=true;
    r.emit('socket',s);
    s.emit('lookup',null);
    if(!status)return r.emit('error',Object.assign(Error('sensitive'),{code:'ETIMEDOUT'}));
    s.emit('connect');s.emit('secureConnect');
    r.emit('response',Object.assign(Readable.from(['{"ok":true,"result":42}']),{statusCode:status}));
   };
   return r;
  };
 }
 const call=status=>telegramCall('sensitive','getMe',{},mock(status));
 await assert.rejects(call(0),{message:/^Telegram getMe TCP ETIMEDOUT [0-9]+ms$/});
 await assert.rejects(call(401),{message:/^Telegram getMe HTTP 401 [0-9]+ms$/});
 assert.equal(await call(200),42);
});

import {businessHandler,studioAnswer} from './relay.mjs';
test('studio messages only, with current owner rights and same connection',async()=>{
 const calls=[];
 const conn={id:'a',user:{id:42},is_enabled:true,rights:{can_reply:true}};
 const handle=businessHandler(42,async (method,p)=>{
   calls.push([method,p]);return conn;
 },()=>500000);
 const m={date:499,chat:{type:'private',id:55},from:{id:55},business_connection_id:'a',
   message_id:1,text:'Здравствуйте! Хочу записаться на эпиляцию. Сколько стоит комплекс?'};
 for(const change of [{date:100},{from:{id:42}},{from:{id:55,is_bot:true}},{text:'Привет'},
   {text:'Можно записаться на эпиляцию при беременности?'},{text:'Перенос записи на эпиляцию'},
   {chat:{type:'group',id:55}},{sender_business_bot:{}},{forward_origin:{}},{business_connection_id:''}])
    await handle({...m,...change});
 assert.equal(calls.length,0);
 conn.user.id=43;await handle(m);conn.user.id=42;
 conn.is_enabled=false;await handle(m);conn.is_enabled=true;
 conn.rights.can_reply=false;await handle(m);conn.rights.can_reply=true;
 await handle(m);await handle(m);
 assert.deepEqual(calls.map(c=>c[0]),[...Array(4).fill('getBusinessConnection'),'sendMessage']);
 const reply=calls.at(-1)[1];
 assert.equal(reply.chat_id,55);assert.equal(reply.business_connection_id,'a');
 assert.match(reply.text,/3 000 ₽/);assert.match(reply.text,/dikidi.net/);
 assert.match(studioAnswer('Где находится студия?'),/Салова/);
 assert.doesNotMatch(studioAnswer('Сколько стоит мужской комплекс лазерной эпиляции?'),/Женские/);
});

import {createHmac} from 'node:crypto';
test('webhook authenticates owner and connection and returns inline messages',async t=>{
 const db=new DatabaseSync(':memory:');
 const {server}=relay(db,42,null,()=>false,()=>({}),'test');
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>{server.close();db.close()});
 const sign=s=>createHmac('sha256','test').update(s).digest('hex');
 const tag=sign('connection:abc');
 const post=async(body,path='',owner=42)=>fetch('http://127.0.0.1:'+server.address().port+'/telegram'+path,{
  method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':tag+'_'+sign('hook-v1:'+owner+':'+tag)},
  body:JSON.stringify({update_id:1,...body})
 });
 assert.equal((await post({},'/verify',43)).status,403);
 assert.equal((await post({},'/verify')).status,200);
 const m={business_connection_id:'abc',date:Math.floor(Date.now()/1000),chat:{id:55,type:'private'},
   from:{id:55},message_id:4,text:'Хочу записаться на эпиляцию. Сколько стоит комплекс?'};
 const answer=async body=>(await post(body)).json();
 assert.deepEqual(await answer({business_message:{...m,business_connection_id:'xyz'}}),{});
 const reply=await answer({business_message:m});
 assert.equal(reply.method,'sendMessage');assert.equal(reply.business_connection_id,'abc');
 assert.equal(reply.chat_id,55);assert.match(reply.text,/DIKIDI/);
 assert.deepEqual(await answer({business_message:m}),{});
 assert.equal((await answer({message:{...m,chat:{id:42,type:'private'},from:{id:42},text:'/status'}})).chat_id,42);
 await answer({business_connection:{id:'abc',is_enabled:false}});
 assert.deepEqual(await answer({business_message:{...m,chat:{id:56,type:'private'},from:{id:56}}}),{});
});

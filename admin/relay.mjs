import {request as httpsRequest} from 'node:https';
import {createServer} from 'node:http';
import {randomBytes, createHash, createHmac, timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';

const origins = new Set(['https://www.kuptsovalaser.ru','https://kuptsovalaser.ru']);
const hash = value => createHash('sha256').update(value).digest('hex');
const ttl = 24 * 3600000;

export function relay(db, owner, api, isReady=()=>true, status=()=>({}),hookToken=null) {
  if (!Number.isSafeInteger(owner) || owner <= 0) throw Error('Invalid owner');
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS chats(id TEXT PRIMARY KEY, label TEXT UNIQUE, expires INTEGER);
    CREATE TABLE IF NOT EXISTS routes(mid INTEGER PRIMARY KEY, id TEXT REFERENCES chats ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS replies(seq INTEGER PRIMARY KEY AUTOINCREMENT, mid INTEGER UNIQUE,
      id TEXT REFERENCES chats ON DELETE CASCADE, body TEXT);
  `);
  const query = sql => db.prepare(sql);
  const clean = () => query('DELETE FROM chats WHERE expires<=?').run(Date.now());
  clean();
  const timer = setInterval(clean,60000);
  timer.unref();
  const limits = new Map();
  function allow(key,max) {
    const now = Date.now();
    if (limits.size > 5000) {
      for (const [k,v] of limits) if (now >= v.until) limits.delete(k);
      if (limits.size > 5000 && !limits.has(key)) return false;
    }
    if (!limits.has(key) || limits.get(key).until <= now)
      limits.set(key,{until:now+60000,count:0});
    return ++limits.get(key).count <= max;
  }
  function receive({message:m}) {
    if (m?.chat?.type !== 'private' || m.chat.id !== owner || m.from?.id !== owner ||
        !m.text?.trim() || m.forward_origin || m.via_bot || !m.reply_to_message) return;
    query(`INSERT OR IGNORE INTO replies(mid,id,body)
      SELECT ?,id,? FROM routes JOIN chats USING(id) WHERE mid=? AND expires>?`)
      .run(m.message_id,m.text,m.reply_to_message.message_id,Date.now());
  }
  const hook=hookToken && telegramWebhook(hookToken,owner,receive);
  const server = createServer(async (req,res)=>{
    const done = (status,data={})=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'});
      res.end(JSON.stringify(data));
    };
    try {
      if(hook && ['/telegram','/telegram/verify'].includes(req.url))return await hook(req,done);
      if (req.method==='GET' && req.url==='/health') return done(200,{ok:isReady(),ready:isReady(),...status()});
      if (!isReady() && req.url!=='/poll') return done(503);
      if (!origins.has(req.headers.origin)) return done(403);
      res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
      res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods','POST');
      if (req.method==='OPTIONS') return done(204);
      if (req.method!=='POST' || req.headers['content-type']!=='application/json') return done(400);
      const ip = req.headers['x-real-ip'] || req.socket.remoteAddress;
      if (!allow('all:'+ip,140)) return done(429);
      let body='';
      req.setEncoding('utf8');
      for await (const part of req) {
        body+=part;
        if (body.length>3000) return done(413);
      }
      let data;
      try {data=JSON.parse(body);} catch {return done(400);}
      if (req.url==='/start') {
        if (!allow('start:'+ip,6) || !allow('new',60)) return done(429);
        const key=randomBytes(32).toString('hex');
        query('INSERT INTO chats VALUES(?,?,?)').run(hash(key),randomBytes(5).toString('hex'),Date.now()+ttl);
        return done(200,{key});
      }
      const key=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization)?.[1];
      if (!key) return done(401);
      const id=hash(key);
      const chat=query('SELECT label FROM chats WHERE id=? AND expires>?').get(id,Date.now());
      if (!chat) return done(401);
      if (req.url==='/poll') {
        if (!Number.isSafeInteger(data?.after) || data.after<0) return done(400);
        return done(200,{items:query('SELECT seq,body FROM replies WHERE id=? AND seq>? ORDER BY seq LIMIT 25').all(id,data.after)});
      }
      if (req.url!=='/send' || typeof data?.text!=='string' || !data.text.trim() || data.text.length>400) return done(400);
      if (/@|(?:\d[\s().+\-]*){10}/u.test(data.text.normalize('NFKC'))) return done(422);
      if (!allow('send:'+ip,12) || !allow('total',30)) return done(429);
      const result=await api('sendMessage',{
        chat_id:owner, text:'Сайт · Диалог #'+chat.label+'\n\n'+data.text.trim(),
        protect_content:true, link_preview_options:{is_disabled:true}, disable_notification:false
      });
      if (!(result?.message_id>0) || result.chat?.id!==owner) return done(502);
      query('INSERT INTO routes VALUES(?,?)').run(result.message_id,id);
      return done(200,{ok:true});
    } catch {done(502);}
  });
  server.on('close',()=>clearInterval(timer));
  return {server,receive};
}

// Owner-only synthetic conversations. No customer data or chat keys in logs.
export async function checkDialogs(port, timeout=300000, interval=3000) {
  async function post(path,key,body) {
    const headers={'Content-Type':'application/json',Origin:'https://www.kuptsovalaser.ru'};
    if (key) headers.Authorization='Bearer '+key;
    const r=await fetch('http://127.0.0.1:'+port+'/'+path,{
      method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(12000)
    });
    if(!r.ok) throw Error('Test request failed');
    return r.json();
  }
  const tests=[];
  for(const name of ['A','B']){
    const {key}=await post('start',null,{});
    const code=name+'-'+randomBytes(3).toString('hex');
    await post('send',key,{text:'Проверка связи '+name+'. Ответьте через «Ответить» кодом '+code});
    tests.push({key,code});
    await delay(Math.min(interval,1200));
  }
  const end=Date.now()+timeout;
  while(Date.now()<end){
    const results=await Promise.all(tests.map(t=>post('poll',t.key,{after:0})));
    if(results.some(({items},i)=>items.some(m=>m.body.trim()!==tests[i].code))) return false;
    if(results.every(({items})=>items.length===1)) return true;
    await delay(interval);
  }
  return false;
}

// Never log requests, URLs, response bodies, or original exceptions.
export function telegramCall(token, method, params, transport=httpsRequest) {
  const started=Date.now();
  const timeout=method==='getUpdates'?40000:method==='getMe'?20000:9000;
  let stage='DNS', finished=false;
  return new Promise((resolve,reject)=>{
    const req=transport({
      hostname:'api.telegram.org',method:'POST',
      autoSelectFamily:true,autoSelectFamilyAttemptTimeout:1500,
      path:'/bot'+token+'/'+method,headers:{'Content-Type':'application/json'}
    });
    function fail(reason) {
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      reject(new Error('Telegram '+method+' '+stage+' '+reason+' '+(Date.now()-started)+'ms'));
      req.destroy();
    }
    const timer=setTimeout(()=>fail('TIMEOUT'),timeout);
    req.once('socket',socket=>{
      if(!socket.connecting){stage='response';return;}
      socket.once('lookup',err=>{if(!err)stage='TCP';});
      socket.once('connect',()=>{stage='TLS';});
      socket.once('secureConnect',()=>{stage='response';});
    });
    req.once('error',err=>{
      const known=['ENOTFOUND','EAI_AGAIN','ENETUNREACH','EHOSTUNREACH','ECONNRESET',
        'ETIMEDOUT','ECONNREFUSED','CERT_HAS_EXPIRED','ERR_TLS_CERT_ALTNAME_INVALID',
        'UNABLE_TO_VERIFY_LEAF_SIGNATURE','SELF_SIGNED_CERT_IN_CHAIN','EPIPE'];
      fail(known.includes(err.code)?err.code:'CONNECTION_ERROR');
    });
    req.once('response',res=>{
      stage='HTTP';
      res.on('error',()=>fail('INTERRUPTED'));
      if(res.statusCode!==200){res.resume();return fail(String(res.statusCode));}
      stage='body';
      let raw='';
      res.setEncoding('utf8');
      res.on('data',part=>{raw+=part;if(raw.length>8000000)fail('TOO_LARGE');});
      res.once('end',()=>{
        if(finished)return;
        let reply;
        try{reply=JSON.parse(raw);}catch{return fail('INVALID_JSON');}
        if(!reply?.ok)return fail('API_ERROR');
        finished=true;
        clearTimeout(timer);
        resolve(reply.result);
      });
    });
    req.end(JSON.stringify(params));
  });
}

const booking='Запись и свободное время в DIKIDI — https://dikidi.net/#widget=224211';
const prices=[
  'S · подмышки и бикини — 3 000 ₽',
  'XS · бикини и голени — 3 500 ₽',
  'M · подмышки, бикини и голени — 4 200 ₽',
  'L · бикини и ноги полностью — 4 500 ₽',
  'XL · подмышки, бикини и ноги полностью — 5 500 ₽'
].join('\n');

// Only respond to clear studio inquiries. No external AI or chat storage.
export function studioAnswer(text) {
  const q=text.toLowerCase().replaceAll('ё','е');
  if (/отмен|перен[ое]|жалоб|возврат|врач|беремен|противопоказ|здоров|болит|лекарств|ожог|аллерг|раздраж|менстру|опозд|плохо|подтверд|отпиш|не пиш|не отвеч|https?:|@/.test(q)) return;
  const price=/стоим|сколько сто|цен[аыу]|прайс|почем/.test(q);
  const studio=/эпиляц|лазерн|kuptsova|подмыш|бикини|голен|депиляц/.test(q);
  const pack=/комплекс/.test(q);
  const book=/записаться|запишите|свободн.*(время|окн|окош)|окошк|онлайн.запис/.test(q);
  const location=/адрес|где.*(студия|находитесь)|как.*(добраться|проехать)/.test(q);
  if (!studio && !(pack && (book || price)) &&
      !(location && /студи/.test(q))) return;
  const lines=[];
  if (location) lines.push('Студия находится в Санкт-Петербурге, ул. Салова, 61, метро «Бухарестская».');
  if (price || pack) {
    if (pack && !/мужск|мужчин|абонемент/.test(q)) lines.push('Женские комплексы лазерной эпиляции за один визит\n'+prices);
    else lines.push('Прайс по зонам и комплексам — https://kuptsovalaser.ru/');
  }
  if (book || price || pack) lines.push(booking);
  if (!lines.length) return;
  return ['Здравствуйте! Я виртуальный администратор KUPTSOVA.',...lines].join('\n\n');
}

async function prepareReply(owner,m,now,sent,authorize) {
    const id=m?.business_connection_id;
    const chat=m?.chat?.id;
    const age=now()/1000-m?.date;
    if (!id || m.chat?.type!=='private' || !Number.isSafeInteger(chat) || chat<=0 ||
        chat===owner || m.from?.id!==chat || m.from.is_bot || m.sender_business_bot ||
        m.via_bot || m.forward_origin || typeof m.text!=='string' || m.text.length>750 ||
        !Number.isFinite(age) || age>120 || age< -30 || !m.message_id) return;
    const text=studioAnswer(m.text);
    if (!text) return;
    for(const [key,until] of sent) if(until<=now()) sent.delete(key);
    const key=id+':'+chat+':'+m.message_id;
    if(sent.has(key)||sent.has(chat)||sent.size>=5000) return;
    if(!await authorize(id))return;
    sent.set(key,now()+180000);
    sent.set(chat,now()+15000);
    return {business_connection_id:id,chat_id:chat,text,link_preview_options:{is_disabled:true}};
}

export function businessHandler(owner,api,now=Date.now) {
  const sent=new Map();
  async function authorize(id) {
    const connection=await api('getBusinessConnection',{business_connection_id:id});
    return connection?.id===id && connection.user?.id===owner &&
       connection.is_enabled && connection.rights?.can_reply;
  }
  return async m=>{
    const params=await prepareReply(owner,m,now,sent,authorize);
    if(params)await api('sendMessage',params);
  };
}

// Telegram posts to this endpoint. Only an authenticated update bound to
// the owner's verified connection may produce an inline Bot API response.
export function telegramWebhook(token,owner,receive,now=Date.now) {
  const sign=value=>createHmac('sha256',token).update(value).digest('hex');
  const same=(a,b)=>a.length===b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));
  const recent=new Map();
  let active=true;
  return async (req,done)=>{
    const secret=req.headers['x-telegram-bot-api-secret-token'];
    if(req.method!=='POST'||!/^([a-f0-9]{64})_([a-f0-9]{64})$/.test(secret||''))return done(403);
    const [tag,mac]=secret.split('_');
    if(!same(mac,sign('hook-v1:'+owner+':'+tag)))return done(403);
    if(req.url==='/telegram/verify') return done(200,{verified:true});
    let raw='';
    req.setEncoding('utf8');
    for await(const part of req){
      raw+=part;
      if(raw.length>1024000)return done(413);
    }
    let update;
    try{update=JSON.parse(raw);}catch{return done(400);}
    if(!Number.isSafeInteger(update?.update_id))return done(400);
    const current=id=>typeof id==='string' && same(tag,sign('connection:'+id));
    const c=update.business_connection;
    if(c && current(c.id)){
      active=!!(c.user?.id===owner && c.is_enabled && c.rights?.can_reply);
    }
    const m=update.message;
    if(m?.chat?.type==='private' && m.chat.id===owner && m.from?.id===owner){
      if(!m.forward_origin && !m.via_bot && !m.reply_to_message &&
         ['/start','/status','/check'].includes(m.text) && Math.abs(now()/1000-m.date)<120){
        return done(200,{method:'sendMessage',chat_id:owner,text:active?
          'Администратор KUPTSOVA получил команду. Для проверки автоответа нужен новый вопрос в подключённом чате.':
          'Проверьте разрешение отвечать в настройках автоматизации.'});
      }
      receive(update);
    }
    const message=update.business_message;
    if(!message)return done(200);
    const params=await prepareReply(owner,message,now,recent,id=>active && current(id));
    return done(200,params?{method:'sendMessage',...params}:{});
  };
}

async function run() {
  process.umask(0o077);
  const port=Number(process.env.PORT || 8787);
  const host=process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
  const token=process.env.TELEGRAM_BOT_TOKEN?.trim();
  const owner=Number(process.env.MASTER_ID);
  const validToken=/^9090647041:[\w-]{30,}$/.test(token || '');
  const validOwner=Number.isSafeInteger(owner) && owner>0;
  if (!validToken || !validOwner) {
    if (!validToken) console.error('TELEGRAM_BOT_TOKEN missing or incorrect for this bot');
    if (!validOwner) console.error('MASTER_ID missing or invalid');
    // Support initial provisioning without accepting any chat requests.
    createServer((req,res)=>{
      const health=req.method==='GET' && req.url==='/health';
      res.writeHead(health?200:503,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify({ok:false,ready:false,state:'CONFIG_REQUIRED'}));
    }).listen(port,host);
    return;
  }
  let ready=false;
  let state='CONNECTING';
  async function api(method,params) {
    try {return await telegramCall(token,method,params);}
    catch(err) {
      if(method==='getMe'||method==='getUpdates'){
        const match=/^Telegram (?:getMe|getUpdates) (DNS|TCP|TLS|HTTP|body|response) ([A-Z0-9_]+) [0-9]+ms$/.exec(err.message);
        state=match?match[1]+'_'+match[2]:'TRANSPORT_ERROR';
      }
      console.error(/^Telegram (getMe|getUpdates|getBusinessConnection|sendMessage) [A-Za-z]+ [A-Z0-9_]+ [0-9]+ms$/.test(err.message)
        ?err.message:'Telegram transport error');
      throw Error('Telegram unavailable');
    }
  }
  const db=new DatabaseSync(process.env.CHAT_DB || ':memory:');
  const {server,receive}=relay(db,owner,api,()=>ready,()=>({state,business:true,webhookSupported:true}),token);
  server.listen(port,host);
  for (;;) {
    let bot;
    try {
      bot=await api('getMe',{});
    } catch {
      await delay(30000);
      continue;
    }
    if (bot.id!==9090647041 || bot.username?.toLowerCase()!=='kuptsovalaseradminbot' || bot.can_join_groups!==false) {
      console.error('Telegram bot identity or group settings mismatch');
      state='IDENTITY_ERROR';
      return;
    }
    try {
      const info=await api('getWebhookInfo',{});
      if(info.url) {
        state='WEBHOOK_CONFIGURED';
        await delay(60000);
        continue;
      }
    } catch {await delay(30000);continue;}
    console.log('Telegram bot verified');
    break;
  }
  const notify=text=>api('sendMessage',{chat_id:owner,text,protect_content:true});
  const business=businessHandler(owner,api);
  let checking=false;
  let offset=0;
  for (;;) {
    try {
      const updates=await api('getUpdates',{offset,timeout:ready?25:0,allowed_updates:['message','business_connection','business_message']});
      if(!ready) console.log('Telegram polling ready');
      ready=true;
      state='READY';
      for (const update of updates) {
        if (update.business_message) {
          try { await business(update.business_message); }
          catch { console.error('Business message delivery failed'); }
          offset=update.update_id+1;
          continue;
        }
        const m=update.message;
        if(m?.chat?.type==='private' && m.chat.id===owner && m.from?.id===owner &&
           !m.forward_origin && !m.via_bot && ['/start','/status'].includes(m.text)){
          await notify('Связь с Telegram установлена. Для проверки автоответа нужен новый вопрос клиента в подключённом чате.').catch(()=>console.error('Status unavailable'));
          offset=update.update_id+1;
          continue;
        }
        if(m?.chat?.type==='private' && m.chat.id===owner && m.from?.id===owner &&
           !m.reply_to_message && !m.forward_origin && !m.via_bot && m.text==='/check'){
          if(!checking){
            checking=true;
            void checkDialogs(port)
              .then(ok=>notify(ok?'Проверка пройдена. Ответы A и B получены каждый в своём диалоге.':'Проверка не пройдена. Проверьте коды ответов и время ожидания.'))
              .catch(()=>notify('Проверку выполнить не удалось.'))
              .catch(()=>console.error('Check unavailable'))
              .finally(()=>{checking=false;});
          }
        } else receive(update);
        offset=update.update_id+1;
      }
    } catch {ready=false;console.error('Telegram polling failed');await delay(state==='HTTP_409'?60000:5000);}
  }
}

if (import.meta.main) await run();

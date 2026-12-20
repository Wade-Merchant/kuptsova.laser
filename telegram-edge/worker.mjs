import {intent,answer} from './studio.mjs';
const status=code=>new Response(null,{status:code});
const ttl=180000;
const renderUrl=env=>{
  if(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(env.RENDER_URL))throw Error('Render URL');
  return env.RENDER_URL;
};
async function telegram(env,method,data){
  const res=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{
    method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},
    signal:AbortSignal.timeout(5000),body:JSON.stringify(data)
  });
  const result=await res.json();
  if(!res.ok||!result.ok)throw Error('API error');
  return result.result;
}
export function select(update,owner,now=Date.now()) {
  const m=update.business_message||update.message;
  const chat=m?.chat?.id;
  if(m?.chat?.type!=='private'||!Number.isSafeInteger(chat)||chat<=0||m.from?.id!==chat||
    m.from.is_bot||m.sender_business_bot||m.via_bot||m.forward_origin||!m.message_id||
    typeof m.text!=='string'||m.text.length>750||!Number.isInteger(m.date)||
    now-m.date*1000>ttl||m.date*1000-now>30000)return;
  if(!update.business_message){
    if(chat===owner&&/^\/(status|check|start)$/.test(m.text))return {chat_id:owner};
    return;
  }
  if(chat===owner||!m.business_connection_id)return;
  const topic=intent(m.text);
  if(topic)return {chat_id:chat,business_connection_id:m.business_connection_id,topic};
}
async function authenticate(req,env){
  const val=req.headers.get('X-Telegram-Bot-Api-Secret-Token');
  if(!/^[a-zA-Z0-9_-]{32,256}$/.test(env.WEBHOOK_SECRET||'')||!val||val.length>256)return false;
  const digest=x=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(x));
  const [a,b]=await Promise.all([digest(val),digest(env.WEBHOOK_SECRET)]);
  return crypto.subtle.timingSafeEqual(a,b);
}
export default {
  async scheduled(event,env,ctx){
    if(!env.RENDER_URL)return;
    ctx.waitUntil(fetch(renderUrl(env)+'/health',{redirect:'manual',signal:AbortSignal.timeout(45000),
      headers:{'Cache-Control':'no-cache'}}).then(r=>{if(!r.ok)throw Error('Render health failed')}));
  },
  async fetch(req,env){
    try{
      const path=new URL(req.url).pathname;
      if(path==='/health'&&req.method==='GET')return status(200);
      if(req.method!=='POST')return status(404);
      if(path==='/api/sendMessage'){
        const ticket=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('Authorization')||'')?.[1];
        if(!ticket||Number(req.headers.get('content-length'))>8192)return status(403);
        return env.REPLIES.get(env.REPLIES.idFromString(ticket)).fetch(req);
      }
      if(path!=='/telegram'||!await authenticate(req,env))return status(403);
      const owner=Number(env.MASTER_ID);
      if(!Number.isSafeInteger(owner)||owner<=0||!/^9090647041:[\w-]{30,}$/.test(env.BOT_TOKEN||''))return status(503);
      const u=await req.json();
      if(!Number.isSafeInteger(u?.update_id))return status(400);
      const task=select(u,owner);
      if(!task)return status(200);
      const id=env.REPLIES.idFromName('update:'+u.update_id);
      return env.REPLIES.get(id).fetch('https://internal/start',{method:'POST',body:JSON.stringify(task)});
    }catch{return status(503)}
  }
};

// A single-use capability per update. No chat identifiers or text on disk.
export class Reply {
  constructor(state,env){this.state=state;this.env=env}
  async alarm(){await this.state.storage.deleteAll()}
  async fetch(req){
    const path=new URL(req.url).pathname;
    if(path==='/api/sendMessage'){
      if(!this.active||this.sent||Date.now()>this.deadline)return status(403);
      const {text}=await req.json();
      if(text!==this.expected||!this.active)return status(403);
      return this.send();
    }
    if(path!=='/start'||this.busy)return status(503);
    this.busy=true;
    try{
      if(await this.state.storage.get('done'))return status(200);
      const {topic,...destination}=await req.json();
      const id=destination.business_connection_id;
      if(id){
        const c=await telegram(this.env,'getBusinessConnection',{business_connection_id:id});
        if(c.id!==id||c.user?.id!==Number(this.env.MASTER_ID)||!c.is_enabled||!c.rights?.can_reply)return status(200);
      }
      this.destination=destination;
      this.expected=topic?answer(topic):'Администратор KUPTSOVA получил команду. Связь с Telegram работает.';
      this.active=true;this.deadline=Date.now()+6500;
      if(topic)try{
        await fetch(renderUrl(this.env)+'/reply',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(5500),
          headers:{'Content-Type':'application/json','Authorization':'Bearer '+this.env.RENDER_KEY},body:JSON.stringify({topic,ticket:this.state.id.toString()})});
      }catch{}
      return await this.send();
    }catch{return status(503)}
    finally{this.busy=false;this.active=false;this.destination=null;this.expected=null;this.sent=null}
  }
  async send(){
    if(!this.sent)this.sent=this.deliver();
    return status(await this.sent);
  }
  async deliver(){
    try{
      await telegram(this.env,'sendMessage',{...this.destination,text:this.expected,link_preview_options:{is_disabled:true}});
      await this.state.storage.setAlarm(Date.now()+ttl*2);
      await this.state.storage.put('done',true);
      return 200;
    }catch{return 503}
  }
}

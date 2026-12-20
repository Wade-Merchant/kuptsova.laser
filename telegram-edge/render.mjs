import http from 'node:http';
import {answer} from './studio.mjs';
export function server(origin,secret,transport=fetch) {
  if(!/^https:\/\/[a-z\d-]+\.[a-z\d-]+\.workers\.dev$/.test(origin))throw Error('Set WORKER_URL');
  if(!/^[a-f0-9]{64}$/.test(secret||''))throw Error('Set RENDER_KEY');
  return http.createServer(async(req,res)=>{
    const done=status=>{res.writeHead(status,{'Cache-Control':'no-store'});res.end()};
    if(req.url==='/health'&&req.method==='GET')return done(200);
    if(req.method!=='POST'||req.url!=='/reply')return done(404);
    if(req.headers.authorization!=='Bearer '+secret)return done(403);
    try {
      let body='';
      for await(const part of req){body+=part;if(body.length>1024)return done(413)}
      const {ticket,topic}=JSON.parse(body);
      if(!/^[a-f0-9]{64}$/.test(ticket)||!['location','book','price','pack','standard'].every(k=>typeof topic?.[k]==='boolean'))return done(400);
      const text=answer(topic);
      if(!text)return done(400);
      const r=await transport(origin+'/api/sendMessage',{method:'POST',redirect:'error',
        signal:AbortSignal.timeout(4500),headers:{'Content-Type':'application/json','Authorization':'Bearer '+ticket},
        body:JSON.stringify({text})});
      return done(r.ok?200:502);
    }catch{return done(400)}
  });
}
if(import.meta.main)server(process.env.WORKER_URL,process.env.RENDER_KEY).listen(Number(process.env.PORT||3000),'0.0.0.0');

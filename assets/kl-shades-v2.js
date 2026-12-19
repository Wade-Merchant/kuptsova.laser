(()=>{
const demo=document.currentScript.hasAttribute('data-preview');
const source=demo?null:new URL('kl-shades-v1.png',document.currentScript.src||location.href);
const key='kl-intro-v2';
if(!demo){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 try{if(sessionStorage.getItem(key))return}catch{}
}
const el=document.createElement('canvas'),c=el.getContext('2d');
el.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483646;background:transparent';
el.setAttribute('aria-hidden','true');
const pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),ease=x=>cl(x)**2*(3-2*cl(x));
let img,raf,start;
function oval(x,y,a,b,f){
 c.beginPath();c.ellipse(x,y,a,b,0,0,2*pi);c.fillStyle=f;c.fill()
}
function shape(p,f,l,w=8){
 const q=new Path2D(p);
 if(f){c.fillStyle=f;c.fill(q)}
 if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke(q)}
}
const brown='#562008';
function body(sway,wave,shock){
 for(let y=0;y<640;y+=20){
  const shift=v=>sway*(1-v/640)**2;
  c.save();c.transform(1,0,(shift(y+20)-shift(y))/20,1,shift(y),y);
  c.drawImage(img,0,y,818,23,0,0,818,23);c.restore()
 }
 c.drawImage(img,0,640,818,364,0,640,818,364);
 c.drawImage(img,242,1000,306,200,242,1000,306,200);
 for(const i of [1]){
  const a=i<0?242:548,left=i<0?0:548;
  c.save();c.translate(a,1100);c.rotate(.19*wave-i*.53*shock);c.translate(-a,-1100);
  c.drawImage(img,left,1000, i<0?244:270,197,left,1000,i<0?244:270,197);c.restore()
 }
 c.drawImage(img,0,1196,818,438,0,1196,818,438)
}
function fear(){
 const m=c.createLinearGradient(285,0,480,0);
 ['#b5633c','#e99b67','#b6653c','#934825'].forEach((v,i)=>m.addColorStop(i/3,v));
 oval(384,938,98,36,m);
 oval(384,937,46,54,'#75361e');oval(384,937,40,49,'#350c07');oval(384,965,25,14,'#f77c61');
 for(const x of [314,464]){
  oval(x,801,58,60,'#6f3927');oval(x,801,55,57,'#fffaf1');
  c.drawImage(img,x===314?292:413,773,62,61,x-43,776,50,50)
 }
 shape('M561 704Q487 808 561 808Q623 803 561 704','#88ddff','white',6)
}
function render(ms){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2);
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 const s=Math.min(355,w*.59,h*.46)/1374;

 const unit=.86*s, distance=Math.min(w*.38/unit+390,2940);
 const count=2*Math.ceil(distance/720),phase=count*cl(ms/2130);
 const n=Math.min(count-1,Math.floor(phase)),u=phase-n;
 const wave=Math.sin(pi*phase),shock=ease((ms-3320)/180),hit=cl((ms-4380)/1620);
 const progress=n+u-.055*Math.sin(2*pi*u);
 const x=w+390*unit-distance*unit*progress/count;
 const y=h*(w<700?.75:.86)-s*812;
 c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';
 if(ms<4960){
 c.save();const k=1-ease((ms-4380)/580);c.scale(.86*k,.86*k);c.translate(-396,-955);
 const hop=100*Math.sin(pi*cl((ms-3350)/430));
 const bob=35*wave*wave+hop;
 for(const i of [-1,1]){
  const moving=i===(n%2?1:-1),lift=moving?Math.sin(pi*u):0;
  const from=Math.max(0,n-1),to=n>=count-2?count:n+1;
  const planted=moving?from+(to-from)*ease(u):(n===count-1?count:n);
  const ankle=396+i*92+(progress-planted)*distance/count;
  const top=1620-bob,base=1765-115*lift-hop,hip=396+i*78;
  const leg=new Path2D();leg.moveTo(hip,top);leg.quadraticCurveTo((hip+ankle)/2-93*lift,(top+base)/2,ankle,base+20);
  c.lineWidth=46;c.strokeStyle='#59250d';c.stroke(leg);
  c.save();c.translate(ankle,base);c.rotate(lift*.36*Math.cos(pi*u));
  c.scale(-i,1);c.drawImage(img,155,1750,198,172,-145,-15,198,172);c.restore()
 }
 c.translate(396,1630-bob);c.rotate(.032*wave+.077*shock+.012*shock*Math.sin(ms/24)-.042*Math.sin(pi*cl((ms-2030)/610)));c.translate(-396,-1630);
 body(95*Math.sin(ms/235)+37*wave,wave,shock);
 if(shock>.25)fear();
 const reach=ease((ms-2280)/480),pull=ease((ms-2790)/635);
 const gx=220-180*pull-67*Math.sin(pi*pull),gy=777+333*pull;
 const hx=(1-reach)*(102+68*wave)+reach*gx,hy=(1-reach)*(1180+85*wave)+reach*gy;
 const arm=new Path2D();arm.moveTo(251,1095);arm.quadraticCurveTo(145-70*reach,1240-222*reach,hx+14,hy+18);
 c.lineWidth=43;c.strokeStyle='#542209';c.stroke(arm);c.lineWidth=26;c.strokeStyle='#793814';c.stroke(arm);
 c.save();c.translate(gx,gy);c.rotate(1.34*pull);c.scale(1-.17*pull,1-.17*pull);
 const lens=c.createLinearGradient(0,-25,0,90);lens.addColorStop(0,'#435268');lens.addColorStop(.5,'#0c1020');lens.addColorStop(1,'#02040b');
 shape('M0 0 Q170 12 340 0',null,'#171114',24);
 for(const offset of [5,178]){
  c.save();c.translate(offset,0);
  shape('M0 -21 Q80 -36 157 -14 Q162 100 71 94 Q-3 95 0 -21Z',lens,'#080810',14);
  shape('M5 -22 Q75 -32 150 -15',null,'#edc473',6);
  shape('M23 27L57 -7 M47 38L84 1',null,'#ffffff8c',9);c.restore()
 }
 c.restore();
 c.save();c.translate(hx,hy);c.rotate(.96*reach);c.scale(.77,.77);c.drawImage(img,12,1008,148,113,-84,-56,148,113);c.restore();
 if(reach>.94){oval(hx+6,hy,23,14,'#dc8248');oval(hx+5,hy-5,20,10,'#ffc488')}
 c.restore()
 }
 if(ms>=2000&&ms<4000){
 const a=-x/s+60; c.save();c.shadowColor='#ff122f';c.shadowBlur=22*d;
 oval(a,0,39+10*Math.sin(ms/45),39+10*Math.sin(ms/45),'#ff143a');oval(a,0,17,17,'white');c.restore()
 }
 if(ms>=3780&&ms<4780){
 const left=-x/s-20,end=left*(1-cl((ms-3780)/600));
 c.save();c.globalAlpha=1-ease((ms-4380)/400);
 let g=c.createLinearGradient(left,0,end+1,0);g.addColorStop(0,'#ff1849');g.addColorStop(.72,'#ff7646');g.addColorStop(1,'#ffdfa1');
 c.shadowColor='#ff1946';c.shadowBlur=22*d;
 c.fillStyle=g;c.fillRect(left,-21,end-left,42);c.fillStyle='white';c.fillRect(left,-6,end-left,12);oval(end,0,39,26,'#fffce7');c.restore()
 }
 if(hit>0){
 c.globalAlpha=1-hit;
 let g=c.createRadialGradient(0,0,0,0,0,630);g.addColorStop(0,'white');g.addColorStop(.3,'#ffdc80');g.addColorStop(1,'#ff663300');
 oval(0,0,630,630,g);
 for(let i=0;i<46;i++){
 c.save();c.rotate(i*2.4);c.translate((410+i%8*72)*Math.sqrt(hit),0);oval(0,0,12+i%6*6,7,i%2?'#ffc654':'white');c.restore()
 }
 }
 c.restore()
}
if(!c)return;
window.klIntroRunning=true;
let finished=false,elapsed=0;
const deadline=setTimeout(()=>finish(false),12000);
function finish(completed){
 if(finished)return;
 finished=true;
 clearTimeout(deadline);
 cancelAnimationFrame(raf);
 el.remove();
 if(completed){try{sessionStorage.setItem(key,'1')}catch{}}
 window.klIntroRunning=false;
 document.dispatchEvent(new Event('kl:intro-end'));
}
function tick(now){
 if(finished)return;
 try{
  elapsed+=Math.min(100,now-(start??now));
  start=now;
  if(elapsed>=6000)return finish(true);
  render(elapsed);
  raf=requestAnimationFrame(tick);
 }catch(error){finish(false);console.warn(error)}
}
img=new Image();
img.onerror=()=>finish(false);
img.onload=()=>{
 if(finished)return;
 document.body.append(el);
 raf=requestAnimationFrame(tick);
};
img.src=source.href;
})();

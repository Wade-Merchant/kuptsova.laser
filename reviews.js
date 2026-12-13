(() => {
function render(host, reviews) {
 const sources=['Яндекс Карты','2ГИС','ВКонтакте','Google Карты']
 const links=['https://yandex.ru/maps/org/168527026810/reviews/','https://2gis.ru/spb/firm/70000001053630939/tab/reviews','https://vk.ru/reviews-195706972','https://maps.app.goo.gl/B6bZZvLtmdCzeFp27']
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{display:block;color:#1c1c1c;font:16px/1.55 system-ui,sans-serif;container-type:inline-size}
 *{box-sizing:border-box}
 header,nav,footer,.row,.arrows{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
 header,footer,.row{justify-content:space-between}
 h2{font-size:clamp(28px,4cqw,42px);line-height:1.15;letter-spacing:-.04em;margin:0}
 small,time{color:#706452;font-size:13px}
 button,a{font:inherit;cursor:pointer;color:inherit;text-decoration:none}
 button{background:transparent;border:1px solid #d8c8a9;border-radius:32px;padding:10px 17px;font-size:14px;font-weight:550}
 button:hover,a:hover{color:#805900;background:#fff9ed}
 [aria-pressed=true],.write{color:#fff;background:#1c1c1c;border-color:#1c1c1c}
 nav{margin:26px 0 18px;gap:7px}
 main{overscroll-behavior-x:contain;display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 32px)/3);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}main::-webkit-scrollbar{display:none}
 main::-webkit-scrollbar{display:none}
 article{scroll-snap-align:start;background:#fffdf9;border:1px solid #eadfcb;padding:24px;border-radius:20px;display:flex;flex-direction:column;min-width:0}
 .brand{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:650}
 i{font:700 15px/30px system-ui;text-align:center;background:var(--brand);color:white;width:30px;border-radius:10px}
 p{white-space:pre-line;overflow-wrap:anywhere;margin:20px 0 22px}
 .origin{margin-top:auto;color:#805900;font-size:14px;font-weight:600;align-self:start}
 footer{margin-top:20px}
 .arrows button{padding:0;width:42px;height:42px;font-size:21px}
 button:disabled{opacity:.35;cursor:default}
 [hidden]{display:none}
 dialog{width:min(380px,92%);padding:24px;border:none;border-radius:20px;color:inherit;background:#fffdf9}
 dialog::backdrop{background:#211b14aa}
 dialog a{display:block;border-top:1px solid #eadfcb;padding:14px 0}
 dialog .row{margin-bottom:18px}
 @container(max-width:860px){main{grid-auto-columns:calc(50% - 8px)}}
 @container(max-width:660px){main{grid-auto-columns:100%}article{padding:19px}nav button{padding:8px 11px;font-size:13px}header{align-items:start}.write{padding:9px 13px}nav{margin:18px 0 14px}footer{margin-top:14px}}
 </style>
 <header><h2>Отзывы клиентов</h2><button class="write">Оставить отзыв ↗</button></header>
 <nav aria-label="Фильтр по площадке"></nav>
 <main aria-label="Подборка отзывов" tabindex="0"></main>
 <footer><small aria-live="polite"></small><div class="arrows"><button aria-label="Назад">←</button><button aria-label="Вперёд">→</button></div></footer>
 <dialog aria-label="Оставить отзыв"><div class="row"><strong>Выберите площадку</strong><button aria-label="Закрыть">×</button></div></dialog>`
 const get=s=>root.querySelector(s), rail=get('main'), dialog=get('dialog'), nav=get('nav')
 const [prev,next]=root.querySelectorAll('footer button')
 function link(i,label){
  const a=document.createElement('a');a.textContent=label+' ↗';a.href=links[i];a.target='_blank';a.rel='noopener noreferrer';return a
 }
 sources.forEach((s,i)=>dialog.append(link(i,s)))
 get('.write').onclick=()=>dialog.showModal()
 get('dialog button').onclick=()=>dialog.close()
 function update(){
  if(!rail.firstChild)return
  const step=rail.firstChild.offsetWidth+16, start=Math.round(rail.scrollLeft/step)+1
  const end=Math.min(rail.children.length,start+Math.round((rail.clientWidth+16)/step)-1)
  prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2
  get('.arrows').hidden=rail.scrollWidth<=rail.clientWidth+2
  get('small').textContent='Отзывы '+(start===end?start:start+'–'+end)+' из '+rail.children.length
 }
 function measure(){
  const nodes=Array.from(rail.children)
  const hidden=nodes.map(c=>{const p=c.querySelector('p');return p.scrollHeight<=p.clientHeight+1})
  nodes.forEach((c,i)=>c.querySelector('button').hidden=hidden[i])
 }
 // Keep each platform's text intact. Collapse same-day cross-posts only in the combined view.
 const groups=new Map()
 for(const row of reviews){
  const key=row[1]+'|'+row[2].toLocaleLowerCase('ru').replace(/\s+/gu,'')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 const combined=Array.from(groups.values())
 function show(idx){
  Array.from(nav.children).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===idx)))
  rail.replaceChildren()
  const list=idx===-1?combined:reviews.filter(r=>r[0]===idx).map(r=>[r])
  for(const group of list){
   const [i,date,text]=group[0]
   const card=document.createElement('article')
   card.innerHTML='<div class="row"><span class="brand"><i aria-hidden="true"></i></span><time></time></div><p></p>'
   const icon=card.querySelector('i');icon.style.setProperty('--brand',['#df3928','#269548','#1775e9','#3569ca'][i]);icon.textContent=['Я','2','VK','G'][i]
   icon.parentNode.append(sources[i])
   const time=card.querySelector('time');time.dateTime=date;time.textContent=date.split('-').reverse().join('.')
   const body=card.querySelector('p')
   body.textContent=text
   body.style.cssText='display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden'
   const more=document.createElement('button')
   more.textContent='Читать полностью'
   more.style.cssText='align-self:start;margin:-10px 0 18px;border:0;padding:0;color:#805900'
   more.onclick=()=>{
    const full=document.createElement('dialog')
    full.style.width='min(560px,92%)'
    full.setAttribute('aria-label','Отзыв')
    const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>full.close()
    const content=document.createElement('p');content.textContent=text
    full.append(card.firstChild.cloneNode(true),content,close)
    root.append(full);full.onclose=()=>full.remove();full.showModal()
   }
   more.hidden=true;card.append(more)
   const origins=[...new Set(group.map(row=>row[0]))]
   const box=document.createElement('div')
   box.className='origin'
   for(const source of origins){
    if(box.childElementCount)box.append(' · ')
    box.append(link(source,origins.length===1?'Отзывы на площадке':sources[source]))
   }
   card.append(box);rail.append(card)
  }
  rail.scrollLeft=0;measure();update()
 }
 ;['Все',...sources].forEach((label,j)=>{
  if(j&&!reviews.some(r=>r[0]===j-1))return
  const b=document.createElement('button');b.textContent=label+' · '+(j?reviews.filter(r=>r[0]===j-1).length:combined.length);b.dataset.i=j-1;b.onclick=()=>show(j-1);nav.append(b)
 })
 for(const [b,d] of [[prev,-1],[next,1]])b.onclick=()=>rail.scrollBy({left:d*(rail.firstChild.offsetWidth+16),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 rail.onscroll=update
 rail.onkeydown=e=>{
  if(e.target!==rail)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();(e.key==='ArrowRight'?next:prev).click()}
 }
 if(host.observer)host.observer.disconnect()
 host.observer=new ResizeObserver(()=>{measure();update()});host.observer.observe(rail);show(-1)
}

const host=document.getElementById('kl-reviews')
fetch('/reviews.json',{cache:'no-cache'}).then(response=>{
 if(!response.ok)throw Error('Reviews unavailable')
 return response.json()
}).then(rows=>{
 const cards=rows.filter(r=>Array.isArray(r)&&[0,1,2,3].includes(r[0])&&typeof r[1]==='string'&&typeof r[2]==='string'&&r[2].trim())
 if(cards.length)render(host,cards)
}).catch(()=>{/* Keep the static platform links available. */})
})()

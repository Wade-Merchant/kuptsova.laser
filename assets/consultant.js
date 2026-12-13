/* KUPTSOVA consultant: local deterministic engine. Optional explicit handoff to master. */
(() => {
'use strict';
const FAQ=[
[/как.*работает|принцип|фолликул/,'Лазер воздействует на пигмент волоса, нагревая волосяной фолликул. Это позволяет постепенно уменьшать количество растущих волос.'],
[/больно|боли|болезнен|ощущени/,'Ощущения индивидуальны, как правило, это тепло и лёгкое покалывание. Водяное, воздушное и контактное охлаждение помогает уменьшить дискомфорт.'],
[/когда.*результат|после первой|когда.*выпад/,'Первые изменения могут быть заметны уже после первой процедуры. Волосы выпадают постепенно, результат индивидуален.'],
[/сколько.*процедур|сколько.*сеанс|сколько.*раз/,'В среднем курс составляет 8–12 процедур. Продолжительность зависит от зоны, структуры волос и индивидуальных особенностей.'],
[/интервал|как часто|периодич|через сколько.*следующ/,'Интервал подбирается индивидуально, обычно 4–6 недель, с учётом зоны и динамики роста волос.'],
[/навсегда|всю жизнь|пожизн/,'Лазерная эпиляция позволяет добиться долговременного уменьшения количества волос. Могут потребоваться поддерживающие процедуры.'],
[/седы|седые|светлые волос|блондин/,'Эффективность зависит от пигмента волоса. Очень светлые и седые волосы могут практически не реагировать на лазер.'],
[/вросш|врастан/,'Уменьшение количества волос может снизить частоту врастания. При воспалении кожи предварительно проконсультируйтесь со специалистом.'],
[/александрит/,'В студии используется диодный лазер HONKON PRO 1200W, 2026 года. На александритовом лазере мы не работаем.'],
[/длина волн|808|тип лазер/,'Используется диодный лазер с длиной волны 808 нм.'],
[/охлажден/,'Аппарат оснащён трёхступенчатой системой охлаждения: водяной, воздушной и контактной.'],
[/отлича.*аппарат|чем.*лазер/,'HONKON PRO 1200W сочетает диодную технологию и систему охлаждения. Параметры мастер подбирает индивидуально.'],
[/может.*ожог|риск.*ожог/,'Система охлаждения помогает защитить кожу от перегрева. Мастер индивидуально подбирает параметры процедуры, но полностью исключить риск ожога нельзя.'],
[/аппарат|оборудован|honkon/,'В студии используется диодный лазер HONKON PRO 1200W, 2026 года.'],
[/дорог|дешевле|дороже/,'В студии используется HONKON PRO 1200W 2026 года с трёхступенчатым охлаждением. Мастер индивидуально подбирает параметры. Есть выгодные комплексы и абонементы. Какие зоны вас интересуют?'],
[/добав.*зон|зон.*добав/,'Стоимость дополнительной зоны прибавляется к стоимости выбранного комплекса.'],
[/что входит.*бикини|глубокое бикини.*что/,'Глубокое бикини включает интимную и межъягодичную области.'],
[/все тело|всего тела/,'Есть комплексы для нескольких зон. Уточните, какие именно зоны вас интересуют.'],
[/одн.*зон|с одной/,'Можно начать с одной зоны и познакомиться со студией без покупки курса.'],
[/весь курс.*сто|сто.*весь курс/,'Стоимость курса зависит от зон и числа процедур. Для регулярных посещений можно рассмотреть абонемент.'],
[/как проходит|первое посещение/,'Сначала вы знакомитесь с мастером, обсуждаете пожелания и ограничения. Мастер оценивает кожу, подбирает параметры и при отсутствии противопоказаний проводит процедуру.'],
[/сколько времени|длится|продолжительност|по времени/,'Подмышки и бикини — около 30 минут. Подмышки, бикини и ноги полностью — около часа.'],
[/стесня|стыдно|неловко/,'В студии предусмотрено индивидуальное посещение. Вы можете заранее обсудить всё, что вызывает дискомфорт, и попросить остановить процедуру в любой момент.'],
[/обязательно.*курс|сразу.*покуп|нужно.*покуп/,'Можно начать с одного посещения и принять решение о дальнейшем курсе позже.'],
[/забыл.*бр|не успел.*бр/,'Свяжитесь с мастером до посещения, чтобы уточнить возможность проведения процедуры.','contact'],
[/шугаринг|воск|эпилятор|пинцет/,'Не рекомендуется удалять волосы с корнем перед курсом и между процедурами. Предпочтительно использовать бритву.'],
[/загар.*после|загорат.*после|соляр.*после/,'Избегайте прямых солнечных лучей и солярия минимум 3–5 дней и до восстановления кожи. Для открытых участков используйте SPF 50.'],
[/загар|загорат|соляр/,'Свежий загар повышает риск нежелательных реакций кожи. Согласуйте дату процедуры с мастером.','contact'],
[/дезодорант|крем.*перед|косметик.*перед/,'Желательно приходить с чистой кожей, без косметических средств в зоне обработки.'],
[/между.*бр|бр.*между|бр.*после/,'Бриться можно после восстановления кожи и исчезновения раздражения. Не удаляйте волосы с корнем.'],
[/брить|побрить|бритв|триммер|подготов/,'Уберите волосы бритвой или триммером накануне процедуры. Приходите с чистой кожей.'],
[/душ|мыться/,'Можно принимать тёплый, не горячий душ. Избегайте интенсивного трения обработанных участков кожи.'],
[/бан[яюи]|саун|спорт|трениров|скраб|пилинг/,'В течение 3–4 дней избегайте перегрева, интенсивной нагрузки и раздражения кожи.'],
[/покраснен|покраснел/,'Небольшое временное покраснение — возможная реакция кожи. Если оно усиливается, напишите мастеру; при волдырях, выраженной боли или сильном отёке обратитесь за медицинской помощью.','contact'],
[/беремен|грудн.*вскарм|кормлю|лактац/,'В период беременности и грудного вскармливания студия рекомендует отложить лазерную эпиляцию.'],
[/менструац|месячн|критические дни/,'Менструация обычно не является противопоказанием, но чувствительность может повышаться. В студии есть необходимое для вашего комфорта.'],
[/лекарств|антибиот|таблет|препарат/,'Некоторые препараты повышают чувствительность кожи к свету. Проконсультируйтесь с лечащим врачом, не отменяйте назначенное лечение самостоятельно.','contact'],
[/родин|тату/,'Прямое воздействие на татуировки и пигментные образования следует исключать. Соседние участки оценивает специалист.','contact'],
[/абонемент|4\+1|8\+2/,'4+1 — пять процедур по цене четырёх, 8+2 — десять по цене восьми. Экономия 20% относительно отдельных посещений.'],
[/холодн.*плазм/,'Холодная плазма — аппаратная технология ухода за кожей. Возможности конкретной программы уточнит мастер.','contact'],
[/массаж|оберт|обёрт/,'В студии есть вибрационный и вакуумный массаж, термообёртывание. Программа подбирается индивидуально.','contact'],
[/кроме.*эпиляц|дополнительн.*услуг/,'Кроме эпиляции доступны вибрационный и вакуумный массаж, термообёртывание и холодная плазма.'],
[/адрес|где.*наход|как.*дойти|метро/,'Санкт-Петербург, улица Салова, 61, рядом с метро Бухарестская.'],
[/график|режим работ|часы работ/,'Студия принимает по предварительной записи. Актуальное время можно посмотреть в DIKIDI.','booking'],
[/запис|свободн.*время|окошк/,'Выберите удобное время в DIKIDI. Я не вижу расписание в реальном времени.','booking']
];
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9+\s]/g,' ').replace(/\s+/g,' ').trim();
const aliases=[['Подмышки',/подмыш/],['Бикини',/бикини/],['Пах тотально',/пах/],['Ноги полностью',/ног[иа].*(?:полностью|целиком)|полностью.*ног/],['Голени',/голен/],['Бёдра',/бед[рё]/],['Руки полностью',/рук.*(?:полностью|целиком)/],['Руки до локтя',/рук.*до локт/],['Руки до или выше локтя',/рук.*(?:до|выше).*локт/],['Лицо',/лиц[оа]/],['Декольте',/декольте/],['Спина',/спин/],['Поясница',/поясниц/],['Ягодицы',/ягодиц/],['Грудь',/груд/],['Живот',/живот/]];
const combos=[['XS',['Бикини','Голени']],['S',['Подмышки','Бикини']],['M',['Подмышки','Бикини','Голени']],['L',['Бикини','Ноги полностью']],['XL',['Подмышки','Бикини','Ноги полностью']]];
function table(id){return Array.from(document.querySelectorAll('#subscription-panel-'+id+' tbody tr')).map(tr=>{const h=tr.querySelector('th');return [h?.firstChild?.textContent.trim(),Number(tr.querySelector('td')?.textContent.replace(/\D/g,''))]}).filter(([k,v])=>k&&v>0);}
const money=n=>n.toLocaleString('ru-RU')+' ₽';
let category='',pending='';
function price(q){
 if(/мужчин|мужской|мужск|^муж$/.test(q))category='m';
 if(/женщин|женский|женск|^жен$/.test(q))category='f';
 if(!category){pending=q;return ['Уточните, пожалуйста, женский или мужской прайс вас интересует?','category'];}
 if(pending){q=pending+' '+q;pending='';}
 const rows=new Map(table(category==='m'?2:0)), cs=new Map(table(1));
 if(!rows.size)return ['Не удалось получить актуальный прайс. Уточните стоимость у мастера.','contact'];
 let zones=aliases.filter(([name,re])=>re.test(q)&&rows.has(name)).map(([name])=>name);
 if(category==='m'&&/бикини/.test(q))return ['Уточните, пожалуйста, имеется ли в виду зона «Пах тотально»?',''];
 zones=[...new Set(zones)];
 if(/ноги полностью/.test(q)&&zones.includes('Ноги полностью'))zones=zones.filter(z=>!['Голени','Бёдра'].includes(z));
 if(category==='f'){
 const cm=q.match(/(?:комплекс\s+)(xs|xl|s|m|l)\b/i);
 if(cm){const c=combos.find(x=>x[0]===cm[1].toUpperCase());if(c)zones=[...new Set([...zones,...c[1]])];}
 }
 if(/(?:ноги|ног|руки|рук)\b/.test(q)&&!zones.some(z=>/Ноги|Голени|Бёдра|Руки/.test(z)))return ['Уточните, пожалуйста, какие части ног или рук вас интересуют?',''];
 if(!zones.length)return ['Какие зоны вас интересуют? Например, подмышки, бикини или ноги полностью.',''];
 let best=zones.reduce((s,z)=>s+rows.get(z),0), label=zones.join(', ');
 if(category==='f')for(const [name,parts] of combos){const v=cs.get('Комплекс '+name);if(v&&parts.every(z=>zones.includes(z))){const extra=zones.filter(z=>!parts.includes(z));const cost=v+extra.reduce((s,z)=>s+rows.get(z),0);if(cost<best){best=cost;label='Комплекс '+name+(extra.length?' + '+extra.join(', '):'');}}}
 return [label+' — '+money(best)+' за посещение.'+( /абонемент|4\+1|8\+2/.test(q)?' Условия абонемента на выбранные зоны уточните у мастера.':''),'booking'];
}
function respond(raw){
 const q=normalize(raw);
 if(/волдыр|сильн.*отек|сильн.*бол|ожог.*после|обожг|пузыр|кожа.*ухудш/.test(q))return ['При выраженной боли, волдырях, признаках ожога или сильном отёке обратитесь за медицинской помощью. Также сообщите мастеру о реакции.','contact'];
 if(/противопоказ|диагноз|заболеван|онколог|диабет|лицензи|возврат|жалоб|перенес|отмен|связ.*мастер|написать.*мастер|поговорить.*мастер|лично.*мастер|живой человек/.test(q))return ['Этот вопрос лучше обсудить индивидуально с мастером. При медицинских ограничениях также проконсультируйтесь с лечащим врачом.','contact'];
 if(/^(первый визит|впервые|первый раз|новый клиент)$|(?:стоимость|цена|сколько стоит|акция).*перв(?:ый|ого) визит/.test(q)){const el=document.querySelector('.hero__offer-price');return [el?'Для знакомства со студией: бикини и подмышки — '+el.textContent.trim()+'. Процедура около 30 минут.':'Условия первого визита уточните у мастера.',el?'booking':'contact'];}
 if(pending&&/жен|муж/.test(q))return price(q);
 if(/стоим|сколько сто|цен[аыу]|прайс|подобрать комплекс|выгоднее|комплекс\s+(xs|xl|s|m|l)\b/.test(q)&&!/дорог|дороже|дешевле|весь курс/.test(q))return price(q);
 for(const [re,a,action] of FAQ)if(re.test(q))return [a,action];
 if(/^(привет|здравствуйте|добрый день|добрый вечер)$/.test(q))return ['Чем могу помочь?'];
 if(/мужск.*эпиляц|эпиляц.*мужчин/.test(q))return ['Да, у нас есть мужской прайс. Какие зоны вас интересуют?'];
 if(aliases.some(([,re])=>re.test(q)))return price(q);
 if(/спасибо|благодар/.test(q))return ['Пожалуйста! Будем рады видеть вас в студии. 🤍'];
 return ['Не хочу вводить вас в заблуждение. Этот вопрос лучше уточнить у мастера.','contact'];
}
const style=document.createElement('style');style.textContent='#kc{position:fixed;right:18px;bottom:18px;z-index:90;font:inherit;color:#2e2e2e}#kc *{box-sizing:border-box}#kc [hidden]{display:none!important}#kc button,#kc a{font:inherit;cursor:pointer}#kc-launch,#kc-send{background:#1c1c1c;color:#f2d27a;border:1px solid #d4a017;border-radius:999px;padding:12px 18px;font-weight:700;min-height:44px}#kc-panel{width:min(360px,calc(100vw - 36px));height:min(540px,calc(100dvh - 100px));background:#fdf7ec;display:flex;flex-direction:column;border:1px solid #d4a017;border-radius:18px;box-shadow:0 12px 40px #0003;overflow:hidden;margin-bottom:10px}#kc-head{display:flex;align-items:center;gap:8px;background:#1c1c1c;color:#f2d27a;padding:12px}#kc-head strong{flex:1}#kc-head small{display:block;color:#fff;font-size:12px}#kc-head button{background:transparent;color:#fff;border:0;min-height:44px;min-width:44px}#kc-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}#kc-log p{margin:0;padding:10px 12px;background:#fff;border-radius:12px;max-width:92%;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}#kc-log .kc-user{align-self:flex-end;background:#e8d8ae}#kc-log .kc-action{display:block;text-align:center;padding:9px;border:1px solid #b99a55;border-radius:10px;background:#fff;color:#513900;text-decoration:none;font-size:14px;min-height:44px}#kc-form{display:flex;gap:6px;padding:10px}#kc-input{min-width:0;flex:1;border:1px solid #c8b994;border-radius:10px;padding:8px;font:inherit;background:#fff}#kc-note{font-size:11px;padding:0 10px 10px;color:#665d53}#kc-quick{display:flex;flex-wrap:wrap;gap:5px;padding:0 10px 8px}#kc-quick button{background:#fff;border:1px solid #b99a55;border-radius:12px;padding:6px 9px;font-size:12px;min-height:36px}@media(max-width:600px){#kc{right:10px;bottom:10px}#kc-panel{width:calc(100vw - 20px);height:min(620px,calc(100dvh - 84px))}#kc-launch{font-size:13px;padding:9px 13px}}';document.head.append(style);
const root=document.createElement('aside');root.id='kc';root.classList.add('ym-hide-content');root.setAttribute('aria-label','Виртуальный консультант');
root.innerHTML='<section id="kc-panel" hidden aria-label="Диалог с консультантом"><header id="kc-head"><strong>KUPTSOVA AI<small>Виртуальный консультант</small></strong><button type="button" id="kc-reset" aria-label="Начать новый диалог">↻</button><button type="button" id="kc-close" aria-label="Закрыть чат">✕</button></header><div id="kc-log" role="log" aria-live="polite"></div><div id="kc-quick"><button type="button">Первый визит</button><button type="button">Подобрать комплекс</button><button type="button">Как подготовиться?</button><button type="button">Связь с мастером</button></div><form id="kc-form"><input id="kc-input" class="ym-disable-keys" aria-label="Ваш вопрос" placeholder="Напишите вопрос…" maxlength="400" autocomplete="off"><button id="kc-send" type="submit" aria-label="Отправить">➤</button></form><div id="kc-note">Автоматические ответы. Не вводите личные и медицинские данные. Чат не заменяет консультацию врача.</div></section><button id="kc-launch" type="button" aria-expanded="false" aria-controls="kc-panel">Задать вопрос</button>';
document.body.append(root);
const $=id=>root.querySelector('#kc-'+id),log=$('log');
function add(text,user=false){const p=document.createElement('p');p.textContent=text;if(user)p.className='kc-user';log.append(p);log.scrollTop=log.scrollHeight;}
function link(text,href){const a=document.createElement('a');a.textContent=text;a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.className='kc-action';log.append(a);log.scrollTop=log.scrollHeight;}
const endpoint=document.currentScript?.dataset.chatApi;
let live=null;
const title=$('head').querySelector('small'), note=$('note');
const defaultNote=note.textContent, defaultTitle=title.textContent, launch=$('launch').textContent;
async function request(path,data,key){
 const headers={'Content-Type':'application/json'};
 if(key)headers.Authorization='Bearer '+key;
 const res=await fetch(endpoint+path,{method:'POST',headers,body:JSON.stringify(data),
  credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error(String(res.status));
 return res.json();
}
function stopLive(){
 clearTimeout(live?.timer);
 live=null;
 title.textContent=defaultTitle;
 note.textContent=defaultNote;
 $('quick').hidden=false;
 $('input').disabled=$('send').disabled=false;
 $('input').value='';
 $('launch').textContent=launch;
}
function failure(err){
 if(err.message==='401'){stopLive();add('Сеанс завершён. Начните новый диалог с мастером.');return;}
 if(err.message==='422'){add('Уберите номер телефона или адрес почты. Для записи используйте DIKIDI.');return;}
 if(err.message==='429'){add('Слишком много сообщений. Попробуйте через минуту.');return;}
 add('Нет подтверждения от Telegram. Проверьте связь или напишите мастеру напрямую.');
 link('Написать в Telegram','https://t.me/ianakuptsova');
}
async function poll(s){
 try{
  const {items}=await request('/poll',{after:s.after},s.key);
  if(live!==s)return;
  title.textContent='Чат с мастером';
  for(const item of items){
   add('Мастер · '+item.body);
   s.after=item.seq;
   if($('panel').hidden)$('launch').textContent='Ответ мастера •';
  }
 }catch(err){
  if(live!==s)return;
  if(err.message==='401')return failure(err);
  title.textContent='Восстанавливаем связь…';
 }
 if(live===s)s.timer=setTimeout(()=>poll(s),4000);
}
async function deliver(text){
 const s=live;
 if(!text.trim() || s.busy)return;
 if(/@|(?:\d[\s().+\-]*){10}/u.test(text.normalize('NFKC')))return failure(Error('422'));
 s.busy=true;
 $('input').disabled=$('send').disabled=true;
 try{
  if(!s.key)s.key=(await request('/start',{})).key;
  await request('/send',{text},s.key);
  if(live!==s)return;
  add(text,true);
  $('input').value='';
  if(!s.polling){s.polling=true;add('Сообщение отправлено в Telegram мастера. Ответ появится здесь.');poll(s);}
 }catch(err){if(live===s)failure(err);}
 finally{
  if(live===s){
   s.busy=false;
   $('input').disabled=$('send').disabled=false;
   if(!$('panel').hidden)$('input').focus();
  }
 }
}
function offerLive(){
 if(!endpoint || !endpoint.startsWith('https://'))return;
 const b=document.createElement('button');
 b.type='button';b.className='kc-action';b.textContent='Написать мастеру здесь';
 b.onclick=()=>{
  if(live)return;
  live={after:0};
  log.replaceChildren();
  $('quick').hidden=true;
  $('input').value='';
  title.textContent='Чат с мастером';
  note.textContent='Не указывайте личные и медицинские данные. Вернуться к консультанту — ↻';
  add('Здравствуйте! Напишите вопрос. Только новые сообщения будут переданы мастеру через Telegram. Для получения ответа оставьте вкладку открытой. Обновление страницы или сброс завершит чат.');
  $('input').focus();
 };
 log.append(b);
}
function submit(text){if(!text.trim())return;add(text,true);const [answer,action]=respond(text);add(answer);if(action==='contact'){offerLive();link('Написать в Telegram','https://t.me/ianakuptsova');link('Написать ВКонтакте','https://vk.me/kuptsova.laser');}if(action==='booking')link('Записаться онлайн','https://dikidi.net/#widget=224211');if(action==='category'){for(const name of ['Женский прайс','Мужской прайс']){const b=document.createElement('button');b.type='button';b.className='kc-action';b.textContent=name;b.onclick=()=>{if(!live)submit(name)};log.append(b);}}log.scrollTop=log.scrollHeight;}
function reset(){stopLive();log.replaceChildren();category='';pending='';add('Здравствуйте! 🤍 Я виртуальный консультант студии KUPTSOVA.LASER. Помогу подобрать процедуру, узнать стоимость и подготовиться к посещению.');}
function toggle(open){$('panel').hidden=!open;$('launch').setAttribute('aria-expanded',String(open));if(open){$("launch").textContent=launch;if(!log.children.length)reset();$('input').focus();}else $('launch').focus();}
$('launch').onclick=()=>toggle($('panel').hidden);$('close').onclick=()=>toggle(false);$('reset').onclick=reset;
$('form').onsubmit=e=>{e.preventDefault();if(live)return deliver($("input").value);submit($('input').value);$('input').value='';};
$('quick').querySelectorAll('button').forEach(b=>b.onclick=()=>submit(b.textContent));
root.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false);});
})();
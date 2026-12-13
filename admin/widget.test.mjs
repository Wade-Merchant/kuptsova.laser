import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('visitor explicitly switches to master, local history stays private, reset stops polling',async()=>{
 const nodes=new Map();
 function element(){
  return {classList:{add(){}},children:[],textContent:'',value:'',append(el){this.children.push(el)},
   replaceChildren(){this.children=[]},focus(){},addEventListener(){},setAttribute(){},
   querySelector(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},
   querySelectorAll(){return [quick]}};
 }
 const quick=element();
 quick.textContent='Связь с мастером';
 const document={head:element(),body:element(),createElement:element,currentScript:{dataset:{chatApi:'https://test.invalid'}}};
 const calls=[];
 let timer;
 runInNewContext(readFileSync(new URL('../assets/consultant.js',import.meta.url),'utf8'),{
  document,AbortSignal,setTimeout(fn){timer=fn;return 1},clearTimeout(){timer=null},
  async fetch(url,opts){
   calls.push([url,opts.body]);
   return {ok:true,json:async()=>url.endsWith('start')?{key:'test'}:
    url.endsWith('poll')?{items:[{seq:1,body:'<i>answer</i>'}]}:{ok:true}};
  }
 });
 const get=id=>document.body.querySelector('#kc-'+id);
 get('panel').hidden=true;
 get('launch').onclick();
 quick.onclick();
 assert.equal(calls.length,0);
 get('log').children.find(el=>el.textContent==='Написать мастеру здесь').onclick();
 get('input').value='person@example.org';
 await get('form').onsubmit({preventDefault(){}});
 assert.equal(calls.length,0);
 get('input').value='test';
 await get('form').onsubmit({preventDefault(){}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls.map(c=>c[1]),['{}','{"text":"test"}','{"after":0}']);
 assert.equal(get('log').children.at(-1).textContent,'Мастер · <i>answer</i>');
 assert.ok(timer);
 get('reset').onclick();
 assert.equal(timer,null);
 assert.equal(get('quick').hidden,false);
});

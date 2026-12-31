(function(g){
'use strict';
const here=new URL('.',document.currentScript.src);
function create(base=new URL('bank/',here),options={}){
 const root=new URL(base,here);if(!root.pathname.endsWith('/'))root.pathname+='/';
 const max=Math.max(1,Math.min(12,Number(options.concurrency)||6)),budget=Math.max(65536,Number(options.cacheBytes)||8388608),packBudget=6291456;
 const decoded=new Map(),packs=new Map(),pending=new Map(),inflight=new Map(),queue=[];let active=0,bytes=0,packBytes=0,indexPromise;
 function cached(map,k){if(!map.has(k))return null;const v=map.get(k);map.delete(k);map.set(k,v);return v}
 function pump(){while(active<max&&queue.length){const j=queue.shift();active++;Promise.resolve().then(j.run).then(j.resolve,j.reject).finally(()=>{active--;pump()})}}
 function job(run){return new Promise((resolve,reject)=>{queue.push({run,resolve,reject});pump()})}
 async function fetchOK(name){const r=await fetch(new URL(name,root),{cache:'default',credentials:'omit'});if(!r.ok)throw Error('Bank HTTP '+r.status+': '+name);return r}
 function index(){if(!indexPromise)indexPromise=fetchOK('index.json').then(r=>r.json()).then(o=>{if(o.version!==1||!o.entries)throw Error('Invalid bank index');return o.entries}).catch(e=>{indexPromise=null;throw e});return indexPromise}
 function pack(id){const c=cached(packs,id);if(c)return Promise.resolve(c);if(inflight.has(id))return inflight.get(id);const p=job(async()=>{const a=new Uint8Array(await(await fetchOK('pack-'+id+'.bin')).arrayBuffer());packs.set(id,a);packBytes+=a.length;while(packBytes>packBudget&&packs.size){const k=packs.keys().next().value;packBytes-=packs.get(k).length;packs.delete(k)}return a}).finally(()=>inflight.delete(id));inflight.set(id,p);return p}
 function get(name){
  if(!/^(?:tables\.bin|words\.txt|[drw][01]_\d+\.bin)$/.test(name))return Promise.reject(Error('Invalid bank key'));
  const v=cached(decoded,name);if(v)return Promise.resolve(v);if(pending.has(name))return pending.get(name);
  const p=(async()=>{const rec=(await index())[name];if(!Array.isArray(rec)||rec.length!==3||!rec.every(Number.isSafeInteger)||rec.some(n=>n<0))throw Error('Unknown bank key: '+name);const [id,off,len]=rec,a=await pack(id);if(off+len>a.length)throw Error('Invalid bank offset');const z=a.subarray(off,off+len);if(z[0]!==31||z[1]!==139)throw Error('Invalid gzip block');if(typeof DecompressionStream!=='function')throw Error('Gzip decompression is unavailable');const data=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());if(data.length<=budget){decoded.set(name,data);bytes+=data.length;while(bytes>budget&&decoded.size){const k=decoded.keys().next().value;bytes-=decoded.get(k).length;decoded.delete(k)}}return data})().finally(()=>pending.delete(name));pending.set(name,p);return p
 }
 async function getMany(names){return Object.fromEntries(await Promise.all([...new Set(names)].map(async k=>[k,await get(k)])))}
 return Object.freeze({get,getMany,clear(){decoded.clear();packs.clear();bytes=packBytes=0},stats(){return {entries:decoded.size,bytes,packs:packs.size,packBytes,pending:pending.size,active}}})
}
g.MIDILabBank=Object.freeze({create});
})(globalThis);

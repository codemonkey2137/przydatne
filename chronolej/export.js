/* Chronolej: deterministic, disk-streamed WebM export. No dependencies. */
(function(){
'use strict';
const enc=new TextEncoder(), bytes=(...v)=>Uint8Array.from(v), text=s=>enc.encode(s);
function join(parts){let n=0;for(const p of parts)n+=p.length;const a=new Uint8Array(n);let i=0;for(const p of parts){a.set(p,i);i+=p.length;}return a;}
function uint(n,len=0){if(!Number.isSafeInteger(n)||n<0)throw Error('Nieprawidłowa liczba EBML');if(!len){len=1;while(n>=256**len)len++;}const a=new Uint8Array(len);for(let i=len-1;i>=0;i--){a[i]=n%256;n=Math.floor(n/256);}if(n)throw Error('Przepełnienie EBML');return a;}
function id(s){return Uint8Array.from(s.match(/../g),v=>parseInt(v,16));}
function vint(n){for(let k=1;k<=8;k++)if(n<2**(7*k)-1){const a=uint(n,k);a[0]|=1<<(8-k);return a;}throw Error('Za duży element EBML');}
const el=(tag,...p)=>{const a=join(p);return join([id(tag),vint(a.length),a]);};
const u=(tag,n,len)=>el(tag,uint(n,len)), str=(tag,s)=>el(tag,text(s));
function f64(tag,n){const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,n);return el(tag,a);}
function seekHead(pos){return el('114d9b74',el('4dbb',el('53ab',id('1c53bb6b')),u('53ac',pos,8)));}
class WebM{
 constructor(w,width,height,fps,total,codec='V_VP9'){this.codec=codec;this.w=w;this.width=width;this.height=height;this.fps=fps;this.total=total;this.pos=0;this.count=0;this.cues=[];this.blocks=[];}
 async write(a){await this.w.write(a);this.pos+=a.length;}
 async begin(){
  await this.write(el('1a45dfa3',u('4286',1),u('42f7',1),u('42f2',4),u('42f3',8),str('4282','webm'),u('4287',4),u('4285',2)));
  await this.write(join([id('18538067'),bytes(1,255,255,255,255,255,255,255)]));this.seg=this.pos;this.seekAt=this.pos;
  await this.write(seekHead(0));
  await this.write(el('1549a966',u('2ad7b1',100000),f64('4489',this.total/this.fps*10000),str('4d80','Chronolej'),str('5741','Chronolej '+this.codec)));
  await this.write(el('1654ae6b',el('ae',u('d7',1),u('73c5',1),u('83',1),u('9c',0),str('86',this.codec),u('23e383',Math.round(1e9/this.fps)),el('e0',u('b0',this.width),u('ba',this.height)))));
 }
 timestamp(i){return Math.round(i*1e6/this.fps);}
 start(i){if(this.blocks.length)throw Error('Niezapisany klaster');this.base=Math.round(this.timestamp(i)/100);this.startIndex=i;}
 add(chunk){
  if(chunk.timestamp!==this.timestamp(this.count))throw Error('Enkoder zgubił lub przestawił klatkę '+(this.count+1));
  if(!this.blocks.length&&chunk.type!=='key')throw Error('Brak klatki kluczowej na początku klastra');
  const rel=Math.round(chunk.timestamp/100)-this.base;
  if(rel<0||rel>32767)throw Error('Nieprawidłowy czas klastra');
  const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
  const h=bytes(129,rel>>8,rel&255,chunk.type==='key'?128:0);
  this.blocks.push(el('a3',h,data));this.count++;
 }
 async end(){if(!this.blocks.length)return;this.cues.push(el('bb',u('b3',this.base),el('b7',u('f7',1),u('f1',this.pos-this.seg))));await this.write(el('1f43b675',u('e7',this.base),...this.blocks));this.blocks=[];}
 async finish(){if(this.count!==this.total||this.blocks.length)throw Error('Niepełny film: '+this.count+'/'+this.total);const at=this.pos-this.seg;await this.write(el('1c53bb6b',...this.cues));await this.w.seek(this.seekAt);await this.w.write(seekHead(at));await this.w.close();}
}
// Canvas WebP contains a complete intra-coded VP8 frame. Strip RIFF, validate its dimensions.
async function vp8Frame(canvas,timestamp,budget,state){
 let best=null,quality=state.q;for(let attempt=0;attempt<7;attempt++){
  const blob=await new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(Error('Nie udało się zakodować WebP')),'image/webp',quality);}catch(e){reject(e);}});
  if(blob.type!=='image/webp')throw Error('Przeglądarka nie obsługuje kodowania WebP; brak obu enkoderów filmu.');
  const a=new Uint8Array(await blob.arrayBuffer()),d=new DataView(a.buffer),tag=i=>String.fromCharCode(a[i],a[i+1],a[i+2],a[i+3]);
  if(a.length<12||tag(0)!=='RIFF'||tag(8)!=='WEBP')throw Error('Uszkodzony nagłówek WebP');
  for(let i=12;i+8<=a.length;){const n=d.getUint32(i+4,true),p=i+8;if(n>a.length-p)throw Error('Uszkodzony blok WebP');if(tag(i)==='VP8 '){const b=a.subarray(p,p+n);if(b.length<10||(b[0]&1)||b[3]!==157||b[4]!==1||b[5]!==42||((b[6]|b[7]<<8)&16383)!==canvas.width||((b[8]|b[9]<<8)&16383)!==canvas.height)throw Error('Nieprawidłowa klatka VP8');best={timestamp,type:'key',byteLength:b.length,copyTo(dest){dest.set(b);}};break;}i=p+n+(n&1);}
  if(!best){quality=Math.max(.02,quality*.8);continue;}
  if(best.byteLength<=budget){state.q=Math.min(.98,quality*(best.byteLength<budget*.70?1.08:1));return best;}
  if(quality<=.02)break;quality=Math.max(.02,quality*Math.max(.35,Math.min(.85,Math.sqrt(budget/best.byteLength)*.85)));
 }
 if(best)throw Error('VP8 nie mieści klatki w wybranym bitrate nawet przy minimalnej jakości. Wybierz VP9 WASM albo wyższy bitrate.');
 throw Error('Enkoder WebP nie udostępnia stratnego VP8.');
}
// Last resort for webviews without OPFS: bounded in-memory writer, never grows indefinitely.
function memoryWriter(mime='video/webm'){
 const limit=128*1024*1024;let parts=[],pos=0,end=0,blob=null;
 return{async write(a){if(pos===end){if(end+a.length>limit)throw Error('Limit 128 MB bez dostępu do dysku. Skróć film lub otwórz stronę w Chrome.');parts.push({offset:pos,data:a});end+=a.length;pos=end;return;}const p=parts.find(p=>p.offset===pos&&p.data.length===a.length);if(!p)throw Error('Nieobsługiwane nadpisanie pamięci');p.data=a;pos+=a.length;},async seek(n){pos=n;},async truncate(n){if(n<0||n>end)throw Error('Nieprawidłowe przycięcie');parts=parts.filter(p=>p.offset<n).map(p=>p.offset+p.data.length>n?{offset:p.offset,data:p.data.slice(0,n-p.offset)}:p);end=n;pos=Math.min(pos,n);},async close(){blob=new Blob(parts.map(p=>p.data),{type:mime});parts=[];},async abort(){parts=[];blob=null;},getFile(){return blob;}};
}
// The pinned ponyfill provides a real inter-frame software encoder when native WebCodecs is missing.
let wasmPromise=null;
function wasmCodec(){
 if(wasmPromise)return wasmPromise;
 wasmPromise=(async()=>{if(!window.LibAVWebCodecs){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/libavjs-webcodecs-polyfill@0.5.5/dist/libavjs-webcodecs-polyfill.js';let timer=setTimeout(()=>{s.remove();reject(Error('Limit czasu pobierania VP9 WASM'));},60000);s.onload=()=>{clearTimeout(timer);resolve();};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('Nie udało się pobrać VP9 WASM'));};document.head.append(s);});}const api=window.LibAVWebCodecs;if(!api?.load)throw Error('Brak API VP9 WASM');await Promise.race([api.load({polyfill:false,libavOptions:{noworker:true,nothreads:true}}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Limit czasu inicjalizacji VP9 WASM')),90000))]);if(!api.VideoEncoder||!api.VideoFrame)throw Error('Brak klas VP9 WASM');return api;})().catch(e=>{wasmPromise=null;throw e;});
 return wasmPromise;
}
// OPFS sync handles are available in dedicated workers on some browsers that lack createWritable().
async function syncWriter(handle,dir){
 if(!window.Worker)throw Error('Brak Web Workers');
 const code="let h,p=0;self.onmessage=async e=>{const {id,op,arg}=e.data;try{if(op==='open'){h=await arg.createSyncAccessHandle();h.truncate(0);p=0;}else if(op==='write'){const a=new Uint8Array(arg);let n=0;while(n<a.length){const w=h.write(a.subarray(n),{at:p+n});if(!w)throw Error('Niepełny zapis dysku');n+=w;}p+=n;}else if(op==='seek'){p=arg;}else if(op==='truncate'){h.truncate(arg);p=Math.min(p,arg);}else if(op==='checkpoint'){h.flush();}else if(op==='close'){h.flush();h.close();h=null;}else if(op==='abort'){if(h){h.truncate(0);h.close();h=null;}}self.postMessage({id,ok:true});}catch(e){if(h){try{h.close();}catch{}h=null;}self.postMessage({id,ok:false,error:e.message});}}";
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));let worker;
 try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
 let seq=0,waiting=new Map(),dead=false;
 const kill=e=>{dead=true;worker.terminate();for(const p of waiting.values()){clearTimeout(p.timer);p.reject(e);}waiting.clear();};
 worker.onerror=e=>kill(Error(e.message||'Błąd workera dysku'));
 worker.onmessage=e=>{const p=waiting.get(e.data.id);if(!p)return;waiting.delete(e.data.id);clearTimeout(p.timer);e.data.ok?p.resolve():p.reject(Error(e.data.error));};
 const call=(op,arg)=>new Promise((resolve,reject)=>{if(dead){reject(Error('Worker dysku zakończony'));return;}const id=++seq,timer=setTimeout(()=>kill(Error('Limit czasu operacji na dysku')),120000);waiting.set(id,{resolve,reject,timer});try{worker.postMessage({id,op,arg},op==='write'?[arg]:[]);}catch(e){kill(e);}});
 try{await call('open',handle);}catch(e){kill(e);throw e;}
 return{write(a){return call('write',a.slice().buffer);},seek(n){return call('seek',n);},truncate(n){return call('truncate',n);},checkpoint(){return call('checkpoint');},async close(){try{await call('close');}finally{kill(Error('Zapis zakończony'));}},async abort(){try{if(!dead)await call('abort');}finally{kill(Error('Zapis anulowany'));try{await dir.removeEntry(handle.name);}catch(e){console.debug(e.message);}}}};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), filename='chronolej-4k.webm';
let busy=false,cancel=false,hold=false,downloadURL='',wake=null,abortEncoder=null;
async function root(){if(!navigator.storage?.getDirectory)throw Error('Brak zapisu strumieniowego OPFS. Użyj aktualnego Chrome na komputerze.');return navigator.storage.getDirectory();}
async function storageTarget(name){const mp4=name.endsWith('.mp4'),localName=mp4?'chronolej-export.mp4':filename;
 if(typeof window.showSaveFilePicker==='function'){
  try{const h=await window.showSaveFilePicker({suggestedName:name,types:[mp4?{description:'Film MP4',accept:{'video/mp4':['.mp4']}}:{description:'Film WebM',accept:{'video/webm':['.webm']}}]});return {h,local:false};}
  catch(e){if(e.name==='AbortError')throw e;if(e.name!=='SecurityError'&&e.name!=='NotAllowedError'&&e.name!=='TypeError')throw e;}
 }
 try{const dir=await root(),h=await dir.getFileHandle(localName,{create:true});if(mp4&&window.Worker)return {h,dir,local:true,sync:true};if(typeof h.createWritable==='function')return {h,dir,local:true};if(window.Worker)return {h,dir,local:true,sync:true};}catch(e){console.debug('OPFS:',e.message);}return {memory:true,local:true};
}
function mount(adapter){
 const $=id=>document.getElementById(id), panel=$('exportPanel'), msg=$('exportStatus'), bar=$('exportProgress'), start=$('record4k'), sample=$('recordTest'), stop=$('recordCancel'), link=$('recordDownload'), clear=$('recordClear'),pause=$('recordPause');
 const mins=$('recordMinutes'),secs=$('recordSeconds'),estimate=$('recordEstimate'),codec=$('recordCodec'),bitrateEl=$('recordBitrate'),res=$('recordResolution'),presetEl=$('recordPreset'),musicEl=$('musicFile'),volumeEl=$('musicVolume'),transferEl=$('frameTransfer'),night=$('nightRender'),batchEl=$('batchMemory'),diag=$('renderDiagnostic');
 function dimensions(){const size=Number(res?.value||2160),sq=$('recordShape').value==='square';return sq?[Math.round(size*16/9/2)*2,Math.round(size*16/9/2)*2]:[Math.round(size*16/9/2)*2,size];}
 function duration(){if(!mins||!secs)return 900;const m=mins.valueAsNumber,s=secs.valueAsNumber;if(!Number.isInteger(m)||!Number.isInteger(s)||m<0||m>120||s<0||s>59||m*60+s<1||m*60+s>7200)return null;return m*60+s;}
 function refreshDuration(reset=false){if(!mins||!secs||!estimate)return;const d=duration(),fps=Number($('recordFPS').value),sq=$('recordShape').value==='square';if(d===null){estimate.textContent='Wpisz czas od 1 sekundy do 120 minut (sekundy: 0–59).';start.disabled=true;return;}const total=d*fps,[w,h]=dimensions();estimate.textContent=w+'×'+h+' · '+total.toLocaleString('pl-PL')+' klatek · cel '+(d*(Number(bitrateEl?.value||20)+(musicEl?.files?.length?0.128:0))/8).toLocaleString('pl-PL',{maximumFractionDigits:1})+' MB (VBR: rzeczywisty rozmiar może się różnić)';start.disabled=busy;start.textContent='● Nagraj '+Math.floor(d/60)+' min '+String(d%60).padStart(2,'0')+' s · '+w+'×'+h;if(reset&&!busy){bar.max=total;bar.value=0;}}
 for(const field of [mins,secs,$('recordFPS'),$('recordShape'),codec,bitrateEl,res,presetEl,musicEl,volumeEl,transferEl])if(field)field.addEventListener('input',()=>refreshDuration(true));
 if(mins&&secs){try{const saved=JSON.parse(localStorage.getItem('chronolej-duration')||'null');if(saved&&Number.isInteger(saved.m)&&Number.isInteger(saved.s)&&saved.m>=0&&saved.s>=0&&saved.s<60&&saved.m*60+saved.s>=1&&saved.m*60+saved.s<=7200){mins.value=saved.m;secs.value=saved.s;}}catch(e){console.debug('Czas eksportu:',e.message);}for(const field of [mins,secs])field.addEventListener('change',()=>{if(duration()!==null){try{localStorage.setItem('chronolej-duration',JSON.stringify({m:mins.valueAsNumber,s:secs.valueAsNumber}));}catch(e){console.debug('Zapis czasu:',e.message);}}});}
 refreshDuration(true);
 function showFile(file,name){if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=URL.createObjectURL(file);link.href=downloadURL;link.download=name;link.hidden=false;clear.hidden=false;}
 let ramFile=false,storedName=filename;const checkpointKey='chronolej-mp4-checkpoint-v12';function writeCheckpoint(value){try{if(value)localStorage.setItem(checkpointKey,JSON.stringify(value));else localStorage.removeItem(checkpointKey);}catch(e){console.debug('Checkpoint:',e.message);}}function readCheckpoint(){try{const p=JSON.parse(localStorage.getItem(checkpointKey)||'null');return p&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&Number.isSafeInteger(p.frames)&&p.frames>0&&[30,60].includes(p.fps)?p:null;}catch(e){return null;}}
 (async()=>{try{const dir=await root();let newest=null;for(const name of [filename,'chronolej-export.mp4']){try{const f=await (await dir.getFileHandle(name)).getFile();if(f.size>0&&(!newest||f.lastModified>newest.f.lastModified))newest={f,name};}catch(e){if(e.name!=='NotFoundError')console.debug(e.message);}}if(newest&&!busy){storedName=newest.name;const cp=storedName==='chronolej-export.mp4'?readCheckpoint():null;if(cp&&!cp.complete&&newest.f.size>=cp.bytes){showFile(newest.f.slice(0,cp.bytes,'video/mp4'),'chronolej-odzyskany-'+cp.frames+'-klatek.mp4');msg.textContent='Odzyskano ostatni bezpieczny zapis: '+cp.frames+' klatek ('+(cp.frames/cp.fps).toFixed(2)+' s filmu).';}else showFile(newest.f,storedName);}}catch(e){console.debug('Chronolej OPFS:',e.message);}})();
 clear.addEventListener('click',async()=>{if(busy)return;try{if(!ramFile){const dir=await root();await dir.removeEntry(storedName);if(storedName==='chronolej-export.mp4')writeCheckpoint(null);}ramFile=false;if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL='';link.hidden=true;link.removeAttribute('href');clear.hidden=true;msg.textContent='Usunięto kopię z pamięci przeglądarki.';}catch(e){msg.textContent='Nie można usunąć kopii: '+e.message;}});
 if(pause)pause.addEventListener('click',()=>{if(!busy)return;hold=!hold;pause.textContent=hold?'Wznów':'Wstrzymaj';pause.setAttribute('aria-pressed',String(hold));if(hold)msg.textContent='Wstrzymuję po bieżącej operacji…';});
 stop.addEventListener('click',()=>{cancel=true;stop.disabled=true;msg.textContent='Anulowanie eksportu…';if(abortEncoder)abortEncoder();});
 function check(){if(cancel)throw new DOMException('Eksport anulowany','AbortError');}
 let wakePending=false,wakeAttempt=0,wakeInfo='nieaktywny',hiddenAt=0,hiddenMs=0;
 async function keepAwake(){if(!busy||document.hidden||wake||wakePending||performance.now()-wakeAttempt<3000)return;wakePending=true;wakeAttempt=performance.now();try{if(!navigator.wakeLock?.request){wakeInfo='niedostępny';return;}const lock=await navigator.wakeLock.request('screen');if(!busy){await lock.release();return;}wake=lock;wakeInfo='aktywny';lock.addEventListener('release',()=>{if(wake===lock)wake=null;wakeInfo='zwolniony przez system';},{once:true});}catch(e){wakeInfo='odmowa systemu';console.debug('Wake lock:',e.message);}finally{wakePending=false;if(diag&&busy)diag.textContent='Blokada wygaszania: '+wakeInfo;}}
 document.addEventListener('visibilitychange',()=>{if(!busy)return;if(document.hidden){hiddenAt=performance.now();if(diag)diag.textContent='Karta ukryta: system może ograniczać renderowanie.';}else{if(hiddenAt){hiddenMs+=performance.now()-hiddenAt;hiddenAt=0;}wakeAttempt=-Infinity;void keepAwake();}});
 async function visible(){while((document.hidden&&!night?.checked)||hold){check();msg.textContent=hold?'Eksport wstrzymany ręcznie. Kliknij Wznów.':'Eksport wstrzymany — wróć do karty.';await sleep(250);}await keepAwake();}
 function eta(seconds){if(!Number.isFinite(seconds)||seconds<0)return '—';const v=Math.ceil(seconds);return Math.floor(v/3600)+' h '+Math.floor(v%3600/60)+' min '+v%60+' s';}
 function report(rendered,encoded,total,started,buffered=0,limit=0){if(!diag)return;const elapsed=Math.max(.001,(performance.now()-started)/1000),rate=rendered/elapsed;diag.textContent='Render '+rendered+'/'+total+' · zapis '+encoded+' · '+rate.toFixed(2)+' kl./s · pozostało ~'+eta((total-rendered)/Math.max(rate,.00001))+(limit?' · bufor '+buffered+'/'+limit:'')+' · ekran: '+wakeInfo+(document.hidden?' · karta ukryta':'')+(hiddenMs?' · czas poza kartą '+eta(hiddenMs/1000):'');}
 async function run(seconds){
  if(busy||!Number.isInteger(seconds)||seconds<1||seconds>7200)return;busy=true;cancel=false;hold=false;hiddenAt=0;hiddenMs=0;wakeAttempt=-Infinity;wakeInfo='oczekuje';void keepAwake();if(pause){pause.disabled=false;pause.textContent='Wstrzymaj';pause.setAttribute('aria-pressed','false');}let writer,video,render,target,mux,h26,memory,encoderError=null,done=false,locked=false,oldInert=[];
  const fps=Number($('recordFPS').value),[width,height]=dimensions(),square=width===height,total=seconds*fps,chosen=codec?.value||'auto',mp4=chosen==='x264'||chosen==='x265',mime=mp4?'video/mp4':'video/webm',music=musicEl?.files?.[0]||null,name='chronolej-'+width+'x'+height+'-'+fps+'fps-'+seconds+'s-'+chosen+(mp4?'.mp4':'.webm');
  start.disabled=sample.disabled=clear.disabled=true;stop.disabled=false;stop.textContent=mp4?'Zakończ i zachowaj':'Anuluj';$('recordFPS').disabled=$('recordShape').disabled=true;if(mins)mins.disabled=true;if(secs)secs.disabled=true;if(codec)codec.disabled=true;if(bitrateEl)bitrateEl.disabled=true;if(res)res.disabled=true;if(presetEl)presetEl.disabled=true;if(musicEl)musicEl.disabled=true;if(volumeEl)volumeEl.disabled=true;if(transferEl)transferEl.disabled=true;if(batchEl)batchEl.disabled=true;bar.max=total;bar.value=0;
  try{
   if(music&&!mp4)throw Error('Muzyka wymaga x264 lub x265 (MP4).');if(music&&music.size>32*1024*1024)throw Error('Plik muzyki przekracza 32 MB.');
   if(mp4&&window.ChronolejNative?.enabled){
    for(const node of [document.querySelector('.stage'),...Array.from(panel.parentElement.children).filter(n=>n!==panel)]){if(node){oldInert.push([node,node.inert]);node.inert=true;}}
    locked=true;await adapter.lock(true);check();render=await adapter.create(width,height);
    const result=await window.ChronolejNative.run({render,width,height,fps,seconds,bitrate:Number(bitrateEl?.value||20)*1000000,codec:chosen,preset:presetEl?.value||'ultrafast',music,volume:Number(volumeEl?.value||100),threads:Number($('nativeThreads')?.value||4),check,visible,status:s=>{msg.textContent=s;},progress:(p,started)=>{bar.value=p.frames;report(p.frames,p.encoded,total,started);msg.textContent='Termux · '+chosen+' · przyjęto '+p.frames+'/'+total+' · zakodowano '+p.encoded+' · '+(p.bytes/1e6).toFixed(1)+' MB';}});
    done=result.state==='complete';bar.value=result.encoded;if(downloadURL){URL.revokeObjectURL(downloadURL);downloadURL='';}if(result.download){link.href=result.download;link.download=result.file.split('/').pop();link.hidden=false;clear.hidden=true;}
    msg.textContent=(done?'Gotowe: ':'Zapis częściowy: ')+result.message+' · '+result.file+(result.reason?' · '+result.reason:'');
    if(!result.download)throw Error(result.message||'Nie powstał film');
    return;
   }
   msg.textContent='Wybierz miejsce zapisu…';target=await storageTarget(name);check();
   const bitrate=Number(bitrateEl?.value||20)*1000000,storageBitrate=bitrate+(music?128000:0),base={codec:square?'vp09.00.61.08':'vp09.00.52.08',width,height,framerate:fps,bitrate,bitrateMode:'variable',latencyMode:'quality',alpha:'discard'};
   let supported=null,api=window,software=false;if(!mp4&&window.VideoEncoder&&window.VideoFrame&&codec?.value!=='vp8'&&codec?.value!=='wasm')for(const hardwareAcceleration of ['no-preference','prefer-software','prefer-hardware']){try{const c=await VideoEncoder.isConfigSupported({...base,hardwareAcceleration});if(c.supported){supported=c.config;break;}}catch(e){console.debug('VP9:',e.message);}}
   if(!mp4&&!supported&&codec?.value!=='vp8'){try{msg.textContent='Pobieranie i inicjalizacja VP9 WebAssembly…';api=await wasmCodec();check();const result=await api.VideoEncoder.isConfigSupported(base);if(!result.supported)throw Error('WASM nie obsługuje wybranego formatu');supported=result.config;software=true;}catch(e){if(e.name==='AbortError'||codec?.value==='wasm')throw e;console.warn('VP9 WASM:',e.message);msg.textContent='VP9 WASM niedostępny — używam VP8 z limitem rozmiaru.';}}const useVP8=!mp4&&!supported;const mode=mp4?chosen+'/FFmpeg WASM':useVP8?'VP8/WebP (limit rozmiaru)':software?'VP9/WASM':'VP9/WebCodecs';const qState={q:.82},frameBudget=Math.floor(bitrate/8/fps*.97);
   if(target.local&&navigator.storage.estimate){const q=await navigator.storage.estimate();if(q.quota-q.usage<seconds*storageBitrate/8&&seconds>5)msg.textContent='Uwaga: dostępny limit pamięci może być za mały. Zapis zostanie przerwany przy jego przekroczeniu.';}
   check();if(target.memory&&seconds*storageBitrate/8>115*1024*1024)throw Error('Brak zapisu dyskowego: wybrany film przekracza budżet 128 MB. Skróć czas, zmniejsz bitrate lub otwórz stronę poza wbudowaną przeglądarką.');if(target.sync){try{writer=await syncWriter(target.h,target.dir);}catch(e){console.warn('OPFS worker:',e.message);if(typeof target.h.createWritable==='function'){writer=await target.h.createWritable();target.sync=false;}else{target.memory=true;if(seconds*storageBitrate/8>115*1024*1024)throw Error('Zapis dyskowy niedostępny: '+e.message);writer=memoryWriter(mime);}}}else writer=target.memory?memoryWriter(mime):await target.h.createWritable();memory=target.memory?writer:null;if(mp4&&target.local&&!target.memory)writeCheckpoint(null);
   for(const node of [document.querySelector('.stage'),...Array.from(panel.parentElement.children).filter(n=>n!==panel)]){if(node){oldInert.push([node,node.inert]);node.inert=true;}}
   locked=true;await adapter.lock(true);msg.textContent='Inicjalizacja oryginalnego silnika Chronolej…';
   await sleep(0);check();render=await adapter.create(width,height);
   
   if(mp4){
    if(!window.ChronolejH26x)throw Error('Nie załadowano modułu x264/x265');
    h26=await window.ChronolejH26x.create({writer,width,height,fps,bitrate,codec:chosen,preset:presetEl?.value||'ultrafast',music,volume:Number(volumeEl?.value||100)/100,seconds,transferMode:transferEl?.value||'auto',batchMiB:Number(batchEl?.value||0),onCheckpoint:p=>{if(target.local&&target.sync&&!target.memory)writeCheckpoint({...p,fps,total,complete:false});},onProgress:p=>{if(diag)diag.textContent='FFmpeg: '+p+' · ekran: '+wakeInfo;},check,status:s=>{msg.textContent=s;},onCancel:fn=>{abortEncoder=fn;}});abortEncoder=()=>h26.dispose();
    const started=performance.now();
    for(let i=0;i<total;i++){check();if(i===0||i%30===0||document.hidden||hold)await visible();if(render.beforeFrame)await render.beforeFrame();const source=await render.frame(i,fps);await h26.add(source);check();bar.value=i+1;report(i+1,h26.count,total,started,h26.buffered,h26.batchLimit);msg.textContent=mode+' · obliczono '+(i+1).toLocaleString('pl-PL')+'/'+total.toLocaleString('pl-PL')+' · zakodowano '+h26.count.toLocaleString('pl-PL')+' · '+((i+1)/Math.max(.001,(performance.now()-started)/1000)).toFixed(2)+' kl./s · '+(h26.pos/1e6).toFixed(1)+' MB';await sleep(0);}
    msg.textContent='Finalizacja MP4 i kontrola wszystkich klatek…';await h26.finish(total);done=true;writer=null;bar.value=total;if(target.local&&!target.memory)writeCheckpoint({frames:total,bytes:h26.pos,fps,total,complete:true});
    if(target.local){const file=memory?memory.getFile():await target.h.getFile();ramFile=!!memory;storedName='chronolej-export.mp4';showFile(file,name);}
    msg.textContent='Gotowe ('+mode+'): '+total.toLocaleString('pl-PL')+'/'+total.toLocaleString('pl-PL')+' klatek · '+width+'×'+height+' · '+fps+' FPS · '+(h26.pos/1e6).toFixed(1)+' MB. '+(target.local?'Kliknij Pobierz film.':'Zapisano plik.');
    return;
   }
   mux=new WebM(writer,width,height,fps,total,useVP8?'V_VP8':'V_VP9');await mux.begin();
   function newEncoder(){const enc=new api.VideoEncoder({output:chunk=>{try{if(software){const t=mux.timestamp(mux.count);if(Math.abs(chunk.timestamp-t)>=1000)throw Error('WASM zgubił lub przestawił klatkę '+(mux.count+1));mux.add({timestamp:t,type:chunk.type,byteLength:chunk.byteLength,copyTo:d=>chunk.copyTo(d)});}else mux.add(chunk);}catch(e){encoderError=e;}},error:e=>{encoderError=e;}});enc.configure(supported);return enc;}if(!useVP8&&!software)video=newEncoder();
   msg.textContent='Enkoder: '+mode+(memory?' · pamięć do 128 MB':'');
   const started=performance.now();let submitted=0;
   for(let i=0;i<total;){
    check();await visible();if(encoderError)throw encoderError;
    mux.start(i);if(software)video=newEncoder();const end=Math.min(total,i+(useVP8?Math.min(10,fps):fps));
    for(;i<end;i++){
     check();if(document.hidden||hold)await visible();if(encoderError)throw encoderError;
     const deadline=performance.now()+120000;
     while(video&&video.encodeQueueSize>=(software?1:3)){check();if(encoderError)throw encoderError;if(performance.now()>deadline)throw Error('Enkoder przestał odbierać klatki');await sleep(10);}
     if(render.beforeFrame)await render.beforeFrame();const source=await render.frame(i,fps);if(source.width!==width||source.height!==height)throw Error('Nieprawidłowa rozdzielczość klatki');
     const t=mux.timestamp(i);if(useVP8){mux.add(await vp8Frame(source,t,frameBudget,qState));}else{const frame=new api.VideoFrame(source,{timestamp:t,duration:mux.timestamp(i+1)-t,alpha:'discard'});try{video.encode(frame,{keyFrame:i%fps===0});}finally{frame.close();}}
     submitted=i+1;report(submitted,mux.count,total,started);
     if(i%5===0||submitted===total){bar.value=submitted;const pct=100*mux.count/total,rate=submitted/Math.max(.001,(performance.now()-started)/1000);msg.textContent=mode+' · Obliczono '+submitted.toLocaleString('pl-PL')+' / '+total.toLocaleString('pl-PL')+' · zakodowano '+mux.count.toLocaleString('pl-PL')+' ('+pct.toFixed(2)+'%) · '+rate.toFixed(2)+' kl./s renderu · zapis '+(mux.pos/1e6).toFixed(1)+' MB';}
     await sleep(0);
    }
    if(video)await video.flush();if(software&&video){video.close();video=null;}if(encoderError)throw encoderError;if(mux.count!==end)throw Error('Brak pełnego zestawu klatek: '+mux.count+'/'+end);await mux.end();bar.value=mux.count;
   }
   check();msg.textContent='Zapis indeksu i weryfikacja liczby klatek…';await mux.finish();done=true;writer=null;bar.value=total;
   if(target.local){const file=memory?memory.getFile():await target.h.getFile();ramFile=!!memory;storedName=filename;showFile(file,name);}
   msg.textContent='Gotowe ('+mode+'): '+total.toLocaleString('pl-PL')+' / '+total.toLocaleString('pl-PL')+' klatek, '+width+'×'+height+', '+fps+' FPS, '+(mux.pos/1e9).toFixed(3)+' GB. '+(target.local?'Kliknij Pobierz film.':'Zapisano w wybranym pliku.');
  }catch(e){const reason=(cancel||e.name==='AbortError')?'Eksport przerwany':('Eksport nieudany: '+e.message);msg.textContent=reason;console.error('Chronolej eksport:',e);if(mp4&&writer&&h26?.safeFrames>0){try{const saved=await h26.savePartial();writer=null;done=true;bar.value=saved;if(target.local&&!target.memory)writeCheckpoint({frames:saved,bytes:h26.safeBytes,fps,total,complete:false});if(target.local){const file=memory?memory.getFile():await target.h.getFile();ramFile=!!memory;storedName='chronolej-export.mp4';showFile(file,'chronolej-czesciowy-'+saved+'-klatek.mp4');}msg.textContent=reason+' · ZACHOWANO '+saved.toLocaleString('pl-PL')+'/'+total.toLocaleString('pl-PL')+' klatek ('+(saved/fps).toFixed(2)+' s filmu). '+(target.local?'Pobierz film częściowy.':'Zapisano fragment w wybranym pliku.');}catch(saveError){msg.textContent=reason+' · Nie można zapisać fragmentu: '+saveError.message;}}}
  finally{
   abortEncoder=null;if(h26)h26.dispose();
   if(video&&video.state!=='closed')try{video.close();}catch(e){console.warn(e);}
   if(writer&&!done)try{await writer.abort();}catch(e){console.warn(e);}
   if(render)try{await render.dispose();}catch(e){console.warn(e);}
   if(wake)try{await wake.release();}catch(e){console.debug(e);}wake=null;
   if(locked)try{await adapter.lock(false);}catch(e){console.warn(e);}for(const [n,v] of oldInert)n.inert=v;
   start.disabled=sample.disabled=clear.disabled=false;stop.disabled=true;stop.textContent='Anuluj';hold=false;if(pause){pause.disabled=true;pause.textContent='Wstrzymaj';pause.setAttribute('aria-pressed','false');}$('recordFPS').disabled=$('recordShape').disabled=false;if(mins)mins.disabled=false;if(secs)secs.disabled=false;if(codec)codec.disabled=false;if(bitrateEl)bitrateEl.disabled=false;if(res)res.disabled=false;if(presetEl)presetEl.disabled=false;if(musicEl)musicEl.disabled=false;if(volumeEl)volumeEl.disabled=false;if(transferEl)transferEl.disabled=false;if(batchEl)batchEl.disabled=false;busy=false;refreshDuration();
  }
 }
 start.addEventListener('click',()=>{const d=duration();if(d!==null)run(d);});sample.addEventListener('click',()=>run(5));
 window.addEventListener('pagehide',()=>{cancel=true;if(abortEncoder)abortEncoder();if(downloadURL)URL.revokeObjectURL(downloadURL);});
}
window.ChronolejExport={mount};
})();
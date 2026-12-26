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
 constructor(w,width,height,fps,total){this.w=w;this.width=width;this.height=height;this.fps=fps;this.total=total;this.pos=0;this.count=0;this.cues=[];this.blocks=[];}
 async write(a){await this.w.write(a);this.pos+=a.length;}
 async begin(){
  await this.write(el('1a45dfa3',u('4286',1),u('42f7',1),u('42f2',4),u('42f3',8),str('4282','webm'),u('4287',4),u('4285',2)));
  await this.write(join([id('18538067'),bytes(1,255,255,255,255,255,255,255)]));this.seg=this.pos;this.seekAt=this.pos;
  await this.write(seekHead(0));
  await this.write(el('1549a966',u('2ad7b1',100000),f64('4489',this.total/this.fps*10000),str('4d80','Chronolej'),str('5741','Chronolej WebCodecs')));
  await this.write(el('1654ae6b',el('ae',u('d7',1),u('73c5',1),u('83',1),u('9c',0),str('86','V_VP9'),u('23e383',Math.round(1e9/this.fps)),el('e0',u('b0',this.width),u('ba',this.height)))));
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
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), filename='chronolej-4k.webm';
let busy=false,cancel=false,downloadURL='',wake=null;
async function root(){if(!navigator.storage?.getDirectory)throw Error('Brak zapisu strumieniowego OPFS. Użyj aktualnego Chrome na komputerze.');return navigator.storage.getDirectory();}
async function storageTarget(name){
 if(typeof window.showSaveFilePicker==='function'){
  try{const h=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Film WebM',accept:{'video/webm':['.webm']}}]});return {h,local:false};}
  catch(e){if(e.name==='AbortError')throw e;if(e.name!=='SecurityError'&&e.name!=='NotAllowedError'&&e.name!=='TypeError')throw e;}
 }
 const dir=await root(),h=await dir.getFileHandle(filename,{create:true});return {h,dir,local:true};
}
function mount(adapter){
 const $=id=>document.getElementById(id), panel=$('exportPanel'), msg=$('exportStatus'), bar=$('exportProgress'), start=$('record4k'), sample=$('recordTest'), stop=$('recordCancel'), link=$('recordDownload'), clear=$('recordClear');
 const mins=$('recordMinutes'),secs=$('recordSeconds'),estimate=$('recordEstimate');
 function duration(){if(!mins||!secs)return 900;const m=mins.valueAsNumber,s=secs.valueAsNumber;if(!Number.isInteger(m)||!Number.isInteger(s)||m<0||m>120||s<0||s>59||m*60+s<1||m*60+s>7200)return null;return m*60+s;}
 function refreshDuration(reset=false){if(!mins||!secs||!estimate)return;const d=duration(),fps=Number($('recordFPS').value),sq=$('recordShape').value==='square';if(d===null){estimate.textContent='Wpisz czas od 1 sekundy do 120 minut (sekundy: 0–59).';start.disabled=true;return;}const total=d*fps;estimate.textContent=total.toLocaleString('pl-PL')+' klatek · szac. '+(d*(sq?120:80)/8000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' GB';start.disabled=busy;start.textContent='● Nagraj '+Math.floor(d/60)+' min '+String(d%60).padStart(2,'0')+' s w 4K';if(reset&&!busy){bar.max=total;bar.value=0;}}
 for(const field of [mins,secs,$('recordFPS'),$('recordShape')])if(field)field.addEventListener('input',()=>refreshDuration(true));
 if(mins&&secs){try{const saved=JSON.parse(localStorage.getItem('chronolej-duration')||'null');if(saved&&Number.isInteger(saved.m)&&Number.isInteger(saved.s)&&saved.m>=0&&saved.s>=0&&saved.s<60&&saved.m*60+saved.s>=1&&saved.m*60+saved.s<=7200){mins.value=saved.m;secs.value=saved.s;}}catch(e){console.debug('Czas eksportu:',e.message);}for(const field of [mins,secs])field.addEventListener('change',()=>{if(duration()!==null){try{localStorage.setItem('chronolej-duration',JSON.stringify({m:mins.valueAsNumber,s:secs.valueAsNumber}));}catch(e){console.debug('Zapis czasu:',e.message);}}});}
 refreshDuration(true);
 function showFile(file,name){if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=URL.createObjectURL(file);link.href=downloadURL;link.download=name;link.hidden=false;clear.hidden=false;}
 (async()=>{try{const dir=await root(),h=await dir.getFileHandle(filename),f=await h.getFile();if(f.size>0&&!busy)showFile(f,filename);}catch(e){if(e.name!=='NotFoundError')console.debug('Chronolej OPFS:',e.message);}})();
 clear.addEventListener('click',async()=>{if(busy)return;try{const dir=await root();await dir.removeEntry(filename);if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL='';link.hidden=true;link.removeAttribute('href');clear.hidden=true;msg.textContent='Usunięto kopię z pamięci przeglądarki.';}catch(e){msg.textContent='Nie można usunąć kopii: '+e.message;}});
 stop.addEventListener('click',()=>{cancel=true;stop.disabled=true;msg.textContent='Anulowanie eksportu…';});
 function check(){if(cancel)throw new DOMException('Eksport anulowany','AbortError');}
 async function visible(){while(document.hidden){check();msg.textContent='Eksport wstrzymany — wróć do karty.';await sleep(250);}if(!wake&&navigator.wakeLock?.request){try{wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;},{once:true});}catch(e){console.debug('Wake lock:',e.message);}}}
 async function run(seconds){
  if(busy||!Number.isInteger(seconds)||seconds<1||seconds>7200)return;busy=true;cancel=false;let writer,video,render,target,mux,encoderError=null,done=false,locked=false,oldInert=[];
  const fps=Number($('recordFPS').value),square=$('recordShape').value==='square',width=3840,height=square?3840:2160,total=seconds*fps,name='chronolej-'+width+'x'+height+'-'+fps+'fps-'+seconds+'s.webm';
  start.disabled=sample.disabled=clear.disabled=true;stop.disabled=false;$('recordFPS').disabled=$('recordShape').disabled=true;if(mins)mins.disabled=true;if(secs)secs.disabled=true;bar.max=total;bar.value=0;
  try{
   if(!window.VideoEncoder||!window.VideoFrame)throw Error('Brak WebCodecs. Użyj aktualnego Chrome/Edge przez HTTPS.');
   msg.textContent='Wybierz miejsce zapisu…';target=await storageTarget(name);check();
   const base={codec:square?'vp09.00.61.08':'vp09.00.52.08',width,height,framerate:fps,bitrate:square?120000000:80000000,bitrateMode:'variable',latencyMode:'quality',alpha:'discard'};
   let supported=null;for(const hardwareAcceleration of ['no-preference','prefer-software','prefer-hardware']){try{const c=await VideoEncoder.isConfigSupported({...base,hardwareAcceleration});if(c.supported){supported=c.config;break;}}catch(e){console.debug('VP9:',e.message);}}
   if(!supported)throw Error('Urządzenie nie obsługuje VP9 w wybranej rozdzielczości i liczbie klatek. Spróbuj 30 FPS lub UHD.');
   if(target.local&&navigator.storage.estimate){const q=await navigator.storage.estimate();if(q.quota-q.usage<seconds*base.bitrate/8&&seconds>5)msg.textContent='Uwaga: dostępny limit pamięci może być za mały. Zapis zostanie przerwany przy jego przekroczeniu.';}
   check();writer=await target.h.createWritable();
   for(const node of [document.querySelector('.stage'),...Array.from(panel.parentElement.children).filter(n=>n!==panel)]){if(node){oldInert.push([node,node.inert]);node.inert=true;}}
   adapter.lock(true);locked=true;msg.textContent='Inicjalizacja oryginalnego silnika Chronolej…';
   await sleep(0);check();render=await adapter.create(width,height);
   
   mux=new WebM(writer,width,height,fps,total);await mux.begin();
   video=new VideoEncoder({output:chunk=>{try{mux.add(chunk);}catch(e){encoderError=e;}},error:e=>{encoderError=e;}});
   video.configure(supported);
   const started=performance.now();let submitted=0;
   for(let i=0;i<total;){
    check();await visible();if(encoderError)throw encoderError;
    mux.start(i);const end=Math.min(total,i+fps);
    for(;i<end;i++){
     check();if(document.hidden)await visible();if(encoderError)throw encoderError;
     const deadline=performance.now()+120000;
     while(video.encodeQueueSize>=3){check();if(encoderError)throw encoderError;if(performance.now()>deadline)throw Error('Enkoder przestał odbierać klatki');await sleep(10);}
     const source=render.frame(i,fps);if(source.width!==width||source.height!==height)throw Error('Nieprawidłowa rozdzielczość klatki');
     const t=mux.timestamp(i),frame=new VideoFrame(source,{timestamp:t,duration:mux.timestamp(i+1)-t,alpha:'discard'});
     try{video.encode(frame,{keyFrame:i%fps===0});}finally{frame.close();}
     submitted=i+1;
     if(i%5===0||submitted===total){bar.value=mux.count;const pct=100*mux.count/total,rate=submitted/Math.max(.001,(performance.now()-started)/1000);msg.textContent='Obliczono '+submitted.toLocaleString('pl-PL')+' / '+total.toLocaleString('pl-PL')+' · zakodowano '+mux.count.toLocaleString('pl-PL')+' ('+pct.toFixed(2)+'%) · '+rate.toFixed(2)+' kl./s renderu · zapis '+(mux.pos/1e6).toFixed(1)+' MB';}
     await sleep(0);
    }
    await video.flush();if(encoderError)throw encoderError;if(mux.count!==end)throw Error('Brak pełnego zestawu klatek: '+mux.count+'/'+end);await mux.end();bar.value=mux.count;
   }
   check();msg.textContent='Zapis indeksu i weryfikacja liczby klatek…';await mux.finish();done=true;writer=null;bar.value=total;
   if(target.local){const file=await target.h.getFile();showFile(file,name);}
   msg.textContent='Gotowe: '+total.toLocaleString('pl-PL')+' / '+total.toLocaleString('pl-PL')+' klatek, '+width+'×'+height+', '+fps+' FPS, '+(mux.pos/1e9).toFixed(3)+' GB. '+(target.local?'Kliknij Pobierz film.':'Zapisano w wybranym pliku.');
  }catch(e){msg.textContent=e.name==='AbortError'?'Eksport anulowany. Nie zapisano niepełnego filmu.':'Eksport nieudany: '+e.message;console.error('Chronolej eksport:',e);}
  finally{
   if(video&&video.state!=='closed')try{video.close();}catch(e){console.warn(e);}
   if(writer&&!done)try{await writer.abort();}catch(e){console.warn(e);}
   if(render)try{render.dispose();}catch(e){console.warn(e);}
   if(wake)try{await wake.release();}catch(e){console.debug(e);}wake=null;
   if(locked)adapter.lock(false);for(const [n,v] of oldInert)n.inert=v;
   start.disabled=sample.disabled=clear.disabled=false;stop.disabled=true;$('recordFPS').disabled=$('recordShape').disabled=false;if(mins)mins.disabled=false;if(secs)secs.disabled=false;busy=false;refreshDuration();
  }
 }
 start.addEventListener('click',()=>{const d=duration();if(d!==null)run(d);});sample.addEventListener('click',()=>run(5));
 window.addEventListener('pagehide',()=>{cancel=true;if(downloadURL)URL.revokeObjectURL(downloadURL);});
}
window.ChronolejExport={mount};
})();
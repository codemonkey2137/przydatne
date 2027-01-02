/* Bounded-memory fragmented MP4 from FFmpeg WASM. */
(()=>{'use strict';
function boxes(a,start=0,end=a.length){const d=new DataView(a.buffer,a.byteOffset,a.byteLength),out=[];let p=start;while(p<end){if(end-p<8)throw Error('Niepełny nagłówek MP4');let n=d.getUint32(p),head=8;const type=String.fromCharCode(...a.subarray(p+4,p+8));if(n===1){if(end-p<16)throw Error('Niepełne MP4');n=d.getUint32(p+8)*4294967296+d.getUint32(p+12);head=16;}else if(!n)n=end-p;if(n<head||p+n>end)throw Error('Nieprawidłowy blok '+type);out.push({type,start:p,end:p+n,body:p+head});p+=n;}return out;}
function pick(a,type){const b=a.find(x=>x.type===type);if(!b)throw Error('Brak bloku MP4 '+type);return b;}
function png(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?b.arrayBuffer().then(resolve,reject):reject(Error('Nie udało się odczytać klatki PNG')),'image/png'));}
function join(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length;}return a;}
function box(type,parts){const body=join(parts),a=new Uint8Array(8+body.length);new DataView(a.buffer).setUint32(0,a.length);for(let i=0;i<4;i++)a[4+i]=type.charCodeAt(i);a.set(body,8);return a;}
function audioTrack(buffer){
 const a=new Uint8Array(buffer),d=new DataView(a.buffer),top=boxes(a),moov=pick(top,'moov'),children=boxes(a,moov.body,moov.end),trak=pick(children,'trak'),tkhd=pick(boxes(a,trak.body,trak.end),'tkhd'),mdia=pick(boxes(a,trak.body,trak.end),'mdia'),mdhd=pick(boxes(a,mdia.body,mdia.end),'mdhd'),mvex=pick(children,'mvex'),trex=pick(boxes(a,mvex.body,mvex.end),'trex');
 const timescale=d.getUint32(mdhd.body+(a[mdhd.body]===1?20:12));if(timescale!==48000)throw Error('Nieoczekiwana skala czasu AAC');
 d.setUint32(tkhd.body+(a[tkhd.body]===1?20:12),2);d.setUint32(trex.body+4,2);
 const fragments=[];for(let i=0;i<top.length;i++){const m=top[i];if(m.type!=='moof')continue;const payload=top[i+1];if(!payload||payload.type!=='mdat')throw Error('Brak danych AAC');const ch=boxes(a,m.body,m.end),mfhd=pick(ch,'mfhd'),traf=pick(ch,'traf'),t=boxes(a,traf.body,traf.end),tfhd=pick(t,'tfhd'),tfdt=pick(t,'tfdt');d.setUint32(tfhd.body+4,2);const time=a[tfdt.body]===1?d.getUint32(tfdt.body+4)*4294967296+d.getUint32(tfdt.body+8):d.getUint32(tfdt.body+4);fragments.push({m,payload,mfhd,time:time/timescale});}
 if(!fragments.length)throw Error('Ścieżka audio jest pusta');
 return{a,d,trak:a.slice(trak.start,trak.end),trex:a.slice(trex.start,trex.end),fragments,index:0};
}
function mergeMoov(a,moov,audio){
 const parts=boxes(a,moov.body,moov.end).map(b=>{if(b.type==='mvhd'){const p=a.slice(b.start,b.end);new DataView(p.buffer).setUint32(p.length-4,3);return p;}if(b.type==='mvex')return box('mvex',[a.subarray(b.body,b.end),audio.trex]);return a.subarray(b.start,b.end);});
 const idx=boxes(a,moov.body,moov.end).findIndex(b=>b.type==='mvex');parts.splice(idx<0?parts.length:idx,0,audio.trak);return box('moov',parts);
}
async function create({writer,width,height,fps,bitrate,codec,preset,check,status,onCancel,music,volume=1,seconds,transferMode='auto',batchMiB=0,onProgress=()=>{},onCheckpoint=()=>{}}){
 let worker=null,seq=0,pending=null,stopped=false,frames=0,inBatch=0,batchBytes=0,bytes=0,sequence=0,init=null,audio=null,batch=[],safeBytes=0,safeFrames=0,cycles=0;
 const device=navigator.deviceMemory||4,mobile=matchMedia('(pointer:coarse)').matches,autoCap=mobile?32:device<=4?48:96,cap=Math.min(device<=2?32:device<=4||mobile?64:128,Math.max(16,Number(batchMiB)||autoCap))*1048576,frameSize=width*height*3/2;
 let batchLimit=Math.max(1,Math.min(fps*4,Math.floor(cap/frameSize))),raw=transferMode!=='png',scratch=null,ctx=null,pngSupported=false;
 function stopWorker(reason=Error('Worker zakończony')){const w=worker;worker=null;if(w)w.terminate();if(pending){const p=pending;pending=null;clearInterval(p.timer);p.reject(reason);}}
 function terminate(){stopped=true;stopWorker(Error('Enkoder zakończony'));}
 if(onCancel)onCancel(terminate);
 function spawn(){
  if(stopped)throw Error('Enkoder zakończony');const w=new Worker(new URL('h26x-worker.js?v=7',document.baseURI));worker=w;cycles=0;
  w.onmessage=e=>{if(worker!==w)return;if(e.data.progress){const p=pending;if(p){const m=String(e.data.progress).match(/frame=\s*(\d+)/),t=String(e.data.progress).match(/time=(\d+):(\d+):([\d.]+)/);const progress=m?Number(m[1]):t?Number(t[1])*3600+Number(t[2])*60+Number(t[3]):0;if(progress>p.lastProgress){p.lastProgress=progress;p.activity=performance.now();}}onProgress(e.data.progress);return;}if(!pending||e.data.id!==pending.id)return;const p=pending;pending=null;clearInterval(p.timer);e.data.ok?p.resolve(e.data.data):p.reject(Error(e.data.error));};
  w.onerror=e=>{if(worker===w)stopWorker(Error(e.message||'Awaria workera FFmpeg'));};
  w.onmessageerror=()=>{if(worker===w)stopWorker(Error('Błąd transferu danych workera'));};
 }
 const call=(op,arg,transfer=[])=>new Promise((resolve,reject)=>{
  if(stopped||!worker||pending){reject(Error('Enkoder niedostępny'));return;}
  const id=++seq,now=performance.now(),idle=op==='encode'?(codec==='x265'?180000:90000):op==='load'?180000:op==='audio'?600000:45000;
  const timer=setInterval(()=>{if(!pending||pending.id!==id)return;const p=pending,t=performance.now();if(t-p.activity>idle||t-p.started>900000)stopWorker(Error('Watchdog FFmpeg: '+op+' bez postępu'));},2000);
  pending={id,resolve,reject,timer,started:now,activity:now,lastProgress:-1};
  try{worker.postMessage({id,op,arg},transfer);}catch(e){stopWorker(e);}
 });
 async function ensureWorker(force=false){check();if(stopped)throw Error('Enkoder zakończony');if(worker&&!force&&cycles<4)return;if(worker)stopWorker();spawn();try{const caps=await call('load',codec);check();if(!caps?.rawvideo)throw Error('Nieudany autotest rawvideo');pngSupported=!!caps.png;if(!pngSupported)raw=true;}catch(e){stopWorker(e);throw e;}}
 const write=async a=>{await writer.write(a);bytes+=a.length;};
 async function audioUntil(time){if(!audio)return;while(audio.index<audio.fragments.length&&audio.fragments[audio.index].time<time){check();const f=audio.fragments[audio.index++];audio.d.setUint32(f.mfhd.body+4,++sequence);await write(audio.a.subarray(f.m.start,f.payload.end));}}
 async function commit(result,expected){
  check();
  const a=new Uint8Array(result),d=new DataView(a.buffer),top=boxes(a),ftyp=pick(top,'ftyp'),moov=pick(top,'moov');
  // Each batch uses the same fixed encoder configuration; reject incompatible sample descriptions.
  const trak=pick(boxes(a,moov.body,moov.end),'trak'),mdia=pick(boxes(a,trak.body,trak.end),'mdia'),minf=pick(boxes(a,mdia.body,mdia.end),'minf'),stbl=pick(boxes(a,minf.body,minf.end),'stbl'),stsd=pick(boxes(a,stbl.body,stbl.end),'stsd');
  const entry=pick(boxes(a,stsd.body+8,stsd.end),codec==='x265'?'hvc1':'avc1'),config=pick(boxes(a,entry.body+78,entry.end),codec==='x265'?'hvcC':'avcC'),desc=a.slice(config.start,config.end);
  const verified=top.filter(b=>b.type==='moof').reduce((n,m)=>{const traf=pick(boxes(a,m.body,m.end),'traf');return n+boxes(a,traf.body,traf.end).filter(b=>b.type==='trun').reduce((sum,b)=>sum+d.getUint32(b.body+4),0);},0);if(verified!==expected)throw Error('Niepełny fragment: '+verified+'/'+expected);
  if(!init){init=desc;await write(a.slice(ftyp.start,ftyp.end));await write(audio?mergeMoov(a,moov,audio):a.slice(moov.start,moov.end));}
  else if(init.length!==desc.length||init.some((v,i)=>v!==desc[i]))throw Error('Zmieniła się konfiguracja MP4 pomiędzy partiami');
  let done=0;
  for(let i=0;i<top.length;i++){const m=top[i];if(m.type!=='moof')continue;const payload=top[i+1];if(!payload||payload.type!=='mdat')throw Error('Brak danych fragmentu MP4');
   const children=boxes(a,m.body,m.end),mfhd=pick(children,'mfhd'),traf=pick(children,'traf'),t=boxes(a,traf.body,traf.end),tfdt=pick(t,'tfdt');
   await audioUntil((frames+done)/fps);d.setUint32(mfhd.body+4,++sequence);const timestamp=(frames+done)*60000/fps;
   if(a[tfdt.body]===1){d.setUint32(tfdt.body+4,Math.floor(timestamp/4294967296));d.setUint32(tfdt.body+8,timestamp%4294967296);}else{if(timestamp>4294967295)throw Error('Za długi film dla tfdt v0');d.setUint32(tfdt.body+4,timestamp);}
   const n=t.filter(x=>x.type==='trun').reduce((n,x)=>n+d.getUint32(x.body+4),0);if(!n)throw Error('Pusty fragment MP4');done+=n;
   await write(a.subarray(m.start,payload.end));
  }
  if(done!==expected)throw Error('FFmpeg zakodował '+done+' zamiast '+expected+' klatek');
  await audioUntil((frames+done)/fps);if(writer.checkpoint)await writer.checkpoint();frames+=done;safeFrames=frames;safeBytes=bytes;onCheckpoint({frames:safeFrames,bytes:safeBytes});
 }
 async function encodeGroup(group,retry=0,singleRetry=false){check();let result;try{await ensureWorker();status('Kompresja '+codec+' · klatki '+(frames+1)+'–'+(frames+group.length)+' · '+(group.length*frameSize/1048576).toFixed(1)+' MiB'+(retry?' · ponowienie '+retry:''));result=await call('encode',{frames:group,count:group.length,fps,bitrate,codec,preset,width,height});cycles++;check();}catch(e){check();stopWorker(e);if(group.length>1){const mid=Math.ceil(group.length/2);batchLimit=Math.min(batchLimit,mid);status('Odzyskiwanie: dzielę partię na '+mid+' i '+(group.length-mid)+' klatek.');await encodeGroup(group.slice(0,mid),retry+1);await encodeGroup(group.slice(mid),retry+1);return;}if(!singleRetry){await encodeGroup(group,retry+1,true);return;}throw e;}await commit(result,group.length);}
 async function flush(){if(!batch.length)return;await encodeGroup(batch);batch=[];inBatch=0;batchBytes=0;}
 try{status('Pobieranie FFmpeg WASM i test '+codec+'…');await ensureWorker();status('Bufor '+Math.round(cap/1048576)+' MiB · do '+batchLimit+' klatek na partię · '+(raw?'RGBA':'PNG'));if(music){status('Kodowanie muzyki AAC w pętli…');const buffer=await music.arrayBuffer();check();audio=audioTrack(await call('audio',{buffer,seconds,volume},[buffer]));check();}}catch(e){terminate();throw e;}
 function rgbaFrame(canvas){
  const gl=canvas.getContext('webgl2');
  if(gl&&!gl.isContextLost()){const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);const buffer=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buffer);if(gl.getError()===gl.NO_ERROR)return {buffer:buffer.buffer,raw:true,bottomUp:true,width,height};}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);}}
  if(!scratch){scratch=document.createElement('canvas');scratch.width=width;scratch.height=height;ctx=scratch.getContext('2d',{alpha:false,willReadFrequently:true});if(!ctx)throw Error('Brak Canvas2D');}
  ctx.drawImage(canvas,0,0);return {buffer:ctx.getImageData(0,0,width,height).data.buffer,raw:true,bottomUp:false,width,height};
 }
 return{get count(){return frames;},get buffered(){return inBatch;},get batchLimit(){return batchLimit;},get pos(){return bytes;},get safeFrames(){return safeFrames;},get safeBytes(){return safeBytes;},async add(canvas){check();if(canvas.width!==width||canvas.height!==height)throw Error('Nieprawidłowa rozdzielczość');if(inBatch&&batchBytes+frameSize>cap)await flush();check();
 let packet;if(raw)packet=rgbaFrame(canvas);else{try{packet={buffer:await png(canvas),raw:false,bottomUp:false,width,height};}catch(e){raw=true;status('PNG niedostępne — bezpośredni odczyt RGBA.');packet=rgbaFrame(canvas);}}
 check();let converted;try{await ensureWorker();converted=await call('frame',packet,[packet.buffer]);}catch(e){check();if(!packet.raw&&e.message.startsWith('PNG_BROWSER_DECODE:'))raw=true;else stopWorker(e);status('Odzyskiwanie transferu klatki RGBA…');packet=rgbaFrame(canvas);await ensureWorker();converted=await call('frame',packet,[packet.buffer]);}
 if(!(converted instanceof ArrayBuffer)||converted.byteLength!==frameSize)throw Error('Worker nie zwrócił pełnej klatki YUV');batch.push(new Blob([converted]));
 inBatch++;batchBytes+=frameSize;if(inBatch>=batchLimit)await flush();},async finish(total){await flush();if(frames!==total)throw Error('Niepełny MP4: '+frames+'/'+total);await audioUntil(Infinity);await writer.close();audio=null;terminate();},async savePartial(){if(!safeFrames||!safeBytes)throw Error('Brak pełnego fragmentu');terminate();await writer.truncate(safeBytes);await writer.close();return safeFrames;},dispose(){batch=[];audio=null;if(scratch){scratch.width=scratch.height=1;scratch=null;ctx=null;}terminate();}};
}
window.ChronolejH26x={create};
})();
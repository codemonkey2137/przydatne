/* Native Termux bridge. No external dependencies or WASM. */
(()=>{'use strict';
const enabled=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
async function run({render,width,height,fps,seconds,bitrate,codec,preset,music,volume,threads,check,visible,status,progress}){
 const info=await fetch('/api/info',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Nie działa serwer Termux');return r.json();});
 if(!info.encoders.includes('lib'+codec))throw Error('Natywny enkoder lib'+codec+' niedostępny');
 let job=null,last=null,reason='',buffer=null;
 async function post(path,body=null,type='application/octet-stream',timeout=180000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  try{const response=await fetch('/api/'+path,{method:'POST',headers:{'X-Chronolej-Token':info.token,'Content-Type':type},body,signal:controller.signal,cache:'no-store'});const data=await response.json();if(!response.ok||data.error)throw Error(data.error||'Błąd serwera '+response.status);return data;}
  finally{clearTimeout(timer);}
 }
 function capture(canvas){
  const gl=canvas.getContext('webgl2');if(!gl||gl.isContextLost())throw Error('Brak aktywnego WebGL2');
  if(canvas.width!==width||canvas.height!==height)throw Error('Niezgodna rozdzielczość klatki');
  const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);if(!buffer)buffer=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buffer);if(gl.getError()!==gl.NO_ERROR)throw Error('Błąd odczytu GPU');return buffer;}
  finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);}
 }
 try{
  status('Inicjalizacja natywnego FFmpeg w Termuksie…');
  job=await post('start',JSON.stringify({width,height,fps,seconds,bitrate,codec,preset,musicSize:music?.size||0,volume,threads:Math.max(1,Math.min(info.threads,Number(threads)||4))}),'application/json');
  if(music){check();status('Przesyłanie muzyki do lokalnego FFmpeg…');await post('music?id='+job.id,music);}
  const started=performance.now(),total=seconds*fps;
  for(let i=0;i<total;i++){
   check();await visible();if(render.beforeFrame)await render.beforeFrame();const canvas=await render.frame(i,fps);check();
   last=await post('frame?id='+job.id+'&i='+i,capture(canvas));
   if(last.frames!==i+1)throw Error('Serwer nie potwierdził klatki '+(i+1));
   progress(last,started);await new Promise(r=>setTimeout(r,0));
  }
 }catch(e){reason=e.message;if(!job)throw e;}
 finally{buffer=null;}
 status('Domykanie filmu przez natywny FFmpeg…');
 try{last=await post('finish?id='+job.id,null,'application/octet-stream',240000);}
 catch(e){throw Error((reason?reason+'; ':'')+'Nie udało się potwierdzić zamknięcia. Sprawdź Termux i katalog '+info.output+': '+e.message);}
 return {...last,reason};
}
window.ChronolejNative={enabled,run};
})();
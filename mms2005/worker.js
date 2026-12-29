/* MMS 2005 — real H.263/AMR-NB conversion, no upload. */
"use strict";
let ff=null, logs=[], stage="", duration=0;
const send=(type,data={})=>postMessage({type,...data});
const bases=["https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/","https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd/"];
const amrURL="https://cdn.jsdelivr.net/gh/yxl/opencore-amr-js@dcf3d2b5f384a1d9ded2a54e4c137a81747b222b/js/amrnb.js";
function phase(name,seconds=0){stage=name;duration=seconds;send("phase",{name,seconds});}
function execute(args,allow=false){
  logs=[];
  let code;
  try{ff.exec(...args);code=ff.ret;}finally{ff.reset();}
  const log=logs.join("\n");
  if(code!==0&&!allow)throw new Error(stage+": FFmpeg "+code+"\n"+log.slice(-2800));
  return {code,log};
}
async function load(){
  phase("Pobieranie silnika FFmpeg (ok. 32 MB)");
  let error;
  for(const base of bases){
    try{
      importScripts(base+"ffmpeg-core.js");
      ff=await self.createFFmpegCore({mainScriptUrlOrBlob:base+"ffmpeg-core.js#"+btoa(JSON.stringify({wasmURL:base+"ffmpeg-core.wasm",workerURL:base+"ffmpeg-core.worker.js"}))});
      break;
    }catch(e){error=e;}
  }
  if(!ff)throw new Error("Nie udało się załadować FFmpeg: "+error);
  ff.setLogger(({message})=>{logs.push(message);if(logs.length>150)logs.shift();});
  ff.setProgress(({time,progress})=>send("progress",{name:stage,time:Number(time)||0,ratio:duration>0?Math.max(0,Math.min(.99,(Number(time)||0)/1e6/duration)):null}));
  phase("Ładowanie prawdziwego enkodera AMR-NB");
  try{importScripts(amrURL);}catch(e){importScripts("https://raw.githubusercontent.com/yxl/opencore-amr-js/dcf3d2b5f384a1d9ded2a54e4c137a81747b222b/js/amrnb.js");}
  if(!self.AMR||typeof AMR.encode!=="function")throw new Error("Enkoder AMR niedostępny.");
}
function encodeAMR(raw,mode){
  const n=Math.floor(raw.byteLength/2);
  if(!n)throw new Error("Pusta ścieżka PCM.");
  const frames=Math.ceil(n/160), samples=new Float32Array((frames+1)*160);
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  for(let i=0;i<n;i++)samples[i]=view.getInt16(i*2,true)/32768;
  // Upstream skips its last complete frame; the extra padded frame compensates.
  const amr=AMR.encode(samples,8000,mode);
  const frameSize=[13,14,16,18,20,21,27,32][mode];
  if(!amr||amr.length!==6+frames*frameSize||String.fromCharCode(...amr.subarray(0,6))!=="#!AMR\n")throw new Error("Niepoprawna długość strumienia AMR.");
  for(let i=6;i<amr.length;i+=frameSize)if(((amr[i]>>3)&15)!==mode)throw new Error("Niepoprawny tryb ramki AMR.");
  return amr;
}
function hasTag(data,tag){
  const b=Array.from(tag,c=>c.charCodeAt(0));
  outer:for(let i=0;i<=data.length-b.length;i++){for(let j=0;j<b.length;j++)if(data[i+j]!==b[j])continue outer;return true;}return false;
}
function validate(data,audio,codec){
  if(data.length<64||!hasTag(data,"ftyp")||!hasTag(data,codec==="h263"?"s263":"mp4v")||(audio&&!hasTag(data,"samr")))throw new Error("Nieprawidłowy kontener lub kodek wynikowy.");
}
function cleanup(names){for(const name of names){try{ff.FS.unlink(name);}catch(e){if(e.code!=="ENOENT"&&e.errno!==44)send("notice",{message:"Czyszczenie: "+name});}}}
function selftest(){
  phase("Test kodeków i kontenera");
  const a=encodeAMR(new Uint8Array(3200),0);
  ff.FS.writeFile("check.amr",a);
  execute(["-f","lavfi","-i","color=c=gray:s=128x96:r=10","-i","check.amr","-t","0.2","-c:v","h263","-pix_fmt","yuv420p","-c:a","copy","-f","3gp","check.3gp"]);
  validate(ff.FS.readFile("check.3gp"),true,"h263");
  cleanup(["check.amr","check.3gp"]);
  send("test",{message:"H.263 + AMR-NB 4,75 kb/s + 3GP: test zaliczony."});
}
function secondsFromLog(log){
  const m=log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m?Number(m[1])*3600+Number(m[2])*60+Number(m[3]):0;
}
self.onmessage=async({data})=>{
  try{
    if(data.type!=="convert")return;
    const o=data.options;
    if(![[128,96],[176,144],[352,288]].some(x=>x[0]===o.w&&x[1]===o.h)||![5,7.5,8,10,12,15,20,25].includes(o.fps)||!Number.isInteger(o.mode)||o.mode<0||o.mode>7||!["h263","mpeg4"].includes(o.codec)||!Number.isFinite(o.rate)||o.rate<8||o.rate>256||!Number.isFinite(o.limit)||o.limit<0||o.limit>3600)throw new Error("Nieprawidłowe ustawienia.");
    await load();selftest();
    const input="source"+(data.ext||".mp4");
    phase("Wczytywanie filmu");
    ff.FS.writeFile(input,new Uint8Array(await data.file.arrayBuffer()));
    const probe=execute(["-hide_banner","-i",input],true).log;
    const sourceDuration=secondsFromLog(probe)||data.duration||0;
    const total=o.limit>0?(sourceDuration?Math.min(o.limit,sourceDuration):o.limit):sourceDuration;
    const time=o.limit>0?["-t",String(o.limit)]:[];
    const size=o.w+":"+o.h;
    const scale=o.fit==="crop"?"scale="+size+":force_original_aspect_ratio=increase:flags=bilinear,crop="+size:"scale="+size+":force_original_aspect_ratio=decrease:flags=bilinear,pad="+size+":(ow-iw)/2:(oh-ih)/2";
    const vf="fps="+o.fps+","+scale+",setsar=1,format=yuv420p";
    phase("Kompresja obrazu "+o.w+"×"+o.h,total);
    execute(["-i",input,...time,"-map","0:v:0","-an","-vf",vf,"-c:v",o.codec,"-pix_fmt","yuv420p","-b:v",o.rate+"k","-maxrate",Math.ceil(o.rate*1.5)+"k","-bufsize",o.rate*3+"k","-qmin",String(o.qmin),"-qmax","31","-g",String(Math.max(1,Math.round(o.fps*2))),"-bf","0","-map_metadata","-1","-threads","1","-f","3gp","picture.3gp"]);
    let audio=false, amrBytes=0;
    if(o.sound){
      const hasAudio=/Stream #[^\n]*Audio:/.test(probe);
      if(hasAudio){
        phase("Mono 8 kHz — przygotowanie dźwięku",total);
        execute(["-i",input,...time,"-map","0:a:0","-vn","-ac","1","-ar","8000","-af","highpass=f=250,lowpass=f=3000,volume="+o.gain,"-c:a","pcm_s16le","-f","s16le","sound.pcm"]);
        phase("Kodowanie AMR-NB "+[4.75,5.15,5.9,6.7,7.4,7.95,10.2,12.2][o.mode]+" kb/s");
        const raw=ff.FS.readFile("sound.pcm");
        if(raw.length){const amr=encodeAMR(raw,o.mode);amrBytes=amr.length;ff.FS.writeFile("sound.amr",amr);audio=true;}
      }else send("notice",{message:"Film nie zawiera ścieżki audio — wynik będzie niemy."});
    }
    phase("Składanie prawdziwego pliku 3GP");
    execute(["-i","picture.3gp",...(audio?["-i","sound.amr","-map","0:v:0","-map","1:a:0"]:["-map","0:v:0"]),"-c","copy","-map_metadata","-1","-movflags","+faststart","-f","3gp","result.3gp"]);
    const result=ff.FS.readFile("result.3gp");
    validate(result,audio,o.codec);
    const info=execute(["-hide_banner","-i","result.3gp"],true).log;
    const actualDuration=secondsFromLog(info)||total;
    const out=result.slice();
    send("result",{bytes:out,seconds:actualDuration,audio,amrBytes,info:info.split("\n").filter(x=>/Duration:|Stream #/.test(x)).join("\n")});
    cleanup([input,"picture.3gp",...(audio?["sound.pcm","sound.amr"]:[])]);
    if(o.preview){
      try{
        phase("Dekodowanie wyniku do podglądu",actualDuration);
        execute(["-i","result.3gp","-map","0:v:0","-map","0:a:0?","-c:v","libx264","-preset","ultrafast","-crf","17","-pix_fmt","yuv420p","-c:a","aac","-b:a","48k","-ar","16000","-movflags","+faststart","-threads","1","preview.mp4"]);
        const preview=ff.FS.readFile("preview.mp4").slice();
        send("preview",{bytes:preview});
        cleanup(["preview.mp4"]);
      }catch(e){send("notice",{message:"3GP jest gotowy, lecz podgląd nie powstał: "+e.message});}
    }
    cleanup(["result.3gp"]);
    send("done");
  }catch(e){send("error",{message:e.message||String(e)});}
};
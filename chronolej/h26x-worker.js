'use strict';
let core=null,logs=[],count=0,raw=false;
const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/';
function cmd(args){logs=[];let ret;try{core.exec(...args);ret=core.ret;}finally{core.reset();}if(ret!==0)throw Error('FFmpeg '+ret+': '+logs.slice(-8).join(' | '));}
function remove(name){try{core.FS.unlink(name);}catch(e){if(e.code!=='ENOENT'&&e.errno!==44)console.debug(e.message);}}
self.onmessage=async e=>{const {id,op,arg}=e.data;try{
 let data=null;
 if(op==='load'){
  importScripts(base+'ffmpeg-core.js');
  core=await self.createFFmpegCore({mainScriptUrlOrBlob:base+'ffmpeg-core.js#'+btoa(JSON.stringify({wasmURL:base+'ffmpeg-core.wasm',workerURL:''}))});
  core.setLogger(({message})=>{logs.push(message);if(logs.length>30)logs.shift();});
  const codec=arg==='x265'?'libx265':'libx264';
  cmd(['-hide_banner','-f','lavfi','-i','color=black:s=64x64:r=30','-frames:v','2','-an','-c:v',codec,'-threads','1','-preset','ultrafast','-pix_fmt','yuv420p',...(arg==='x265'?['-x265-params','pools=none:frame-threads=1:wpp=0']:[]),'-f','null','-']);
 }else if(op==='audio'){
  core.FS.writeFile('music.bin',new Uint8Array(arg.buffer));try{cmd(['-hide_banner','-stream_loop','-1','-i','music.bin','-t',String(Math.max(.001,arg.seconds-1024/48000)),'-vn','-map','0:a:0','-af','volume='+String(arg.volume),'-ac','2','-ar','48000','-c:a','aac','-b:a','128k','-movflags','+empty_moov+default_base_moof+skip_trailer','-frag_duration','1000000','-f','mp4','audio.mp4']);data=core.FS.readFile('audio.mp4').slice().buffer;}finally{remove('music.bin');remove('audio.mp4');}
 }else if(op==='frame'){
  raw=!!arg.raw;core.FS.writeFile('f'+String(count++).padStart(6,'0')+(raw?'.rgba':'.png'),new Uint8Array(arg.buffer));
 }else if(op==='encode'){
  if(count!==arg.count)throw Error('Brak klatek w buforze FFmpeg');
  const codec=arg.codec==='x265'?'libx265':'libx264',n=String(count),fps=String(arg.fps),br=String(arg.bitrate),opts=arg.codec==='x265'?['-x265-params','pools=none:frame-threads=1:wpp=0:scenecut=0:bframes=0:open-gop=0']:['-sc_threshold','0'];
  try{
   cmd(['-hide_banner',...(raw?['-f','image2','-c:v','rawvideo','-pixel_format','rgba','-video_size',arg.width+'x'+arg.height,'-framerate',fps,'-start_number','0','-i','f%06d.rgba']:['-framerate',fps,'-start_number','0','-i','f%06d.png']),'-frames:v',n,'-an','-c:v',codec,'-threads','1','-preset',arg.preset,'-pix_fmt','yuv420p','-b:v',br,'-maxrate',br,'-bufsize',String(arg.bitrate*2),'-g',fps,'-bf','0',...opts,'-video_track_timescale','60000',...(arg.codec==='x265'?['-tag:v','hvc1']:[]),'-movflags','+empty_moov+default_base_moof+frag_keyframe+skip_trailer','-f','mp4','part.mp4']);
   data=core.FS.readFile('part.mp4').slice().buffer;
  }finally{for(let i=0;i<count;i++)remove('f'+String(i).padStart(6,'0')+(raw?'.rgba':'.png'));count=0;remove('part.mp4');}
 }else throw Error('Nieznana operacja FFmpeg');
 self.postMessage({id,ok:true,data},data?[data]:[]);
}catch(err){self.postMessage({id,ok:false,error:String(err.message||err)});}};

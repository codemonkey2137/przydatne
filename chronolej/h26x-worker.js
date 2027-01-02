'use strict';
let core=null,logs=[],lastProgress=0,count=0,frameWidth=0,frameHeight=0,frameBytes=0,decodedCanvas=null,decodedCtx=null,yuv=null;
const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/';
function cmd(args){logs=[];lastProgress=0;let ret;try{core.exec(...args);ret=core.ret;}finally{core.reset();}if(ret!==0)throw Error('FFmpeg '+ret+': '+logs.slice(-8).join(' | '));}
function remove(name){try{core.FS.unlink(name);}catch(e){if(e.code!=='ENOENT'&&e.errno!==44)console.debug(e.message);}}
// All inputs are normalized by the browser to tightly packed YUV420p before FFmpeg.
function rgbaToYuv(rgba,w,h,bottomUp,out){
 const pixels=w*h,plane=pixels>>2;let uv=0;
 for(let row=0;row<h;row+=2){const r0=(bottomUp?h-1-row:row)*w*4,r1=(bottomUp?h-2-row:row+1)*w*4;
  for(let col=0;col<w;col+=2){const p=r0+col*4,q=r1+col*4,i=row*w+col,j=i+w;let R=0,G=0,B=0;
   for(let k=0;k<4;k++){const a=k<2?p+k*4:q+(k-2)*4,r=rgba[a],g=rgba[a+1],b=rgba[a+2];out[k<2?i+k:j+k-2]=16+((47*r+157*g+16*b+128)>>8);R+=r;G+=g;B+=b;}
   R=(R+2)>>2;G=(G+2)>>2;B=(B+2)>>2;
   out[pixels+uv]=128+((-26*R-87*G+112*B+128)>>8);out[pixels+plane+uv]=128+((112*R-102*G-10*B+128)>>8);uv++;
  }
 }return out;
}
function resetFrames(){remove('frames.yuv');count=0;frameWidth=frameHeight=frameBytes=0;}
function appendYuv(a,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w%2||h%2||w*h>16000000)throw Error('Nieobsługiwane wymiary YUV');
 if(a.length!==w*h*3/2)throw Error('Nieprawidłowy rozmiar klatki YUV');
 if(count&&(w!==frameWidth||h!==frameHeight))throw Error('Wymiary zmieniły się podczas partii');
 const file=core.FS.open('frames.yuv',count?'a':'w');try{let n=0;while(n<a.length){const got=core.FS.write(file,a,n,a.length-n,frameBytes+n);if(!got)throw Error('Niepełny zapis klatki');n+=got;}}finally{core.FS.close(file);}
 frameWidth=w;frameHeight=h;frameBytes+=a.length;count++;
}
async function ingest(arg){
 const w=arg.width,h=arg.height;if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w%2||h%2||w*h>16000000)throw Error('Nieobsługiwane wymiary klatki');
 let rgba;
 if(arg.raw){rgba=new Uint8Array(arg.buffer);if(rgba.length!==w*h*4)throw Error('Niepełna klatka RGBA');}
 else {let bitmap;try{bitmap=await createImageBitmap(new Blob([arg.buffer],{type:'image/png'}));if(bitmap.width!==w||bitmap.height!==h)throw Error('Niezgodne wymiary PNG');if(!decodedCanvas){decodedCanvas=new OffscreenCanvas(w,h);decodedCtx=decodedCanvas.getContext('2d',{alpha:false,willReadFrequently:true});}if(!decodedCtx)throw Error('Brak Canvas2D');if(decodedCanvas.width!==w||decodedCanvas.height!==h){decodedCanvas.width=w;decodedCanvas.height=h;}decodedCtx.drawImage(bitmap,0,0);rgba=decodedCtx.getImageData(0,0,w,h).data;}catch(e){throw Error('PNG_BROWSER_DECODE: '+e.message);}finally{if(bitmap)bitmap.close();}}
 const size=w*h*3/2;if(!yuv||yuv.length!==size)yuv=new Uint8Array(size);
 return rgbaToYuv(rgba,w,h,!!arg.bottomUp,yuv).slice().buffer;
}
function inputArgs(w,h,fps){return ['-f','rawvideo','-pixel_format','yuv420p','-video_size',w+'x'+h,'-framerate',String(fps),'-i','frames.yuv'];}
self.onmessage=async e=>{const {id,op,arg}=e.data;try{
 let data=null;
 if(op==='load'){
  importScripts(base+'ffmpeg-core.js');
  core=await self.createFFmpegCore({mainScriptUrlOrBlob:base+'ffmpeg-core.js#'+btoa(JSON.stringify({wasmURL:base+'ffmpeg-core.wasm',workerURL:''}))});
  core.setLogger(({message})=>{logs.push(message);if(logs.length>30)logs.shift();if(/frame=|time=|speed=/.test(message)&&Date.now()-lastProgress>750){lastProgress=Date.now();self.postMessage({progress:message.slice(0,220)});}});
  const codec=arg==='x265'?'libx265':'libx264';
  // Test the very same rawvideo input path, not an unrelated lavfi source.
  const test=new Uint8Array(64*64*3/2);test.fill(128);test.fill(16,0,4096);try{appendYuv(test,64,64);appendYuv(test,64,64);cmd(['-hide_banner',...inputArgs(64,64,30),'-frames:v','2','-an','-c:v',codec,'-threads','1','-preset','ultrafast','-pix_fmt','yuv420p',...(arg==='x265'?['-x265-params','pools=none:frame-threads=1:wpp=0']:[]),'-f','null','-']);}finally{resetFrames();}
  data={png:typeof createImageBitmap==='function'&&typeof OffscreenCanvas==='function',rawvideo:true};
 }else if(op==='audio'){
  core.FS.writeFile('music.bin',new Uint8Array(arg.buffer));try{cmd(['-hide_banner','-stream_loop','-1','-i','music.bin','-t',String(Math.max(.001,arg.seconds-1024/48000)),'-vn','-map','0:a:0','-af','volume='+String(arg.volume),'-ac','2','-ar','48000','-c:a','aac','-b:a','128k','-movflags','+empty_moov+default_base_moof+skip_trailer','-frag_duration','1000000','-f','mp4','audio.mp4']);data=core.FS.readFile('audio.mp4').slice().buffer;}finally{remove('music.bin');remove('audio.mp4');}
 }else if(op==='frame'){
  data=await ingest(arg);
 }else if(op==='encode'){
  const size=arg.width*arg.height*3/2;if(!Number.isSafeInteger(size)||size<=0||!Array.isArray(arg.frames)||arg.frames.length!==arg.count||arg.frames.some(f=>!(f instanceof Blob)||f.size!==size))throw Error('Niepełna partia YUV');
  resetFrames();const packed=new Uint8Array(await new Blob(arg.frames).arrayBuffer());if(packed.length!==size*arg.count)throw Error('Niepełny bufor YUV');
  core.FS.writeFile('frames.yuv',packed,{canOwn:true});count=arg.count;frameWidth=arg.width;frameHeight=arg.height;frameBytes=packed.length;if(core.FS.stat('frames.yuv').size!==frameBytes){resetFrames();throw Error('Niepełny zapis YUV');}
  const codec=arg.codec==='x265'?'libx265':'libx264',n=String(count),fps=String(arg.fps),br=String(arg.bitrate),opts=arg.codec==='x265'?['-x265-params','pools=none:frame-threads=1:wpp=0:scenecut=0:bframes=0:open-gop=0']:['-sc_threshold','0'];
  try{
   cmd(['-hide_banner','-stats_period','1',...inputArgs(arg.width,arg.height,fps),'-frames:v',n,'-an','-c:v',codec,'-threads','1','-preset',arg.preset,'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-b:v',br,'-maxrate',br,'-bufsize',String(arg.bitrate*2),'-g',fps,'-bf','0',...opts,'-video_track_timescale','60000',...(arg.codec==='x265'?['-tag:v','hvc1']:[]),'-movflags','+empty_moov+default_base_moof+frag_keyframe+skip_trailer','-f','mp4','part.mp4']);
   data=core.FS.readFile('part.mp4').slice().buffer;
  }finally{resetFrames();remove('part.mp4');}
 }else throw Error('Nieznana operacja FFmpeg');
 self.postMessage({id,ok:true,data},data instanceof ArrayBuffer?[data]:[]);
}catch(err){self.postMessage({id,ok:false,error:String(err.message||err)});}};

/* GO FBX material repair. The original game shader composites face overlays.
 * No generated eye geometry or replacement artwork. */
const dirCache=new Map();
const norm=x=>String(x||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const leaf=u=>{let s=String(u||"").replace(/\\/g,"/").split("/").pop().split("?")[0];try{return decodeURIComponent(s)}catch{return s}};
const abortError=()=>new DOMException("Anulowano","AbortError");
function check(signal){if(signal?.aborted)throw abortError()}
function isGo(url){return /\/pogo_assets\/(?:master|refs\/heads\/master)\/3D(?:%20| )Assets\/Pokemon\//i.test(String(url))}
function fetchTimed(url,signal,ms=12000){const c=new AbortController(),abort=()=>c.abort(),timer=setTimeout(abort,ms);signal?.addEventListener("abort",abort,{once:true});if(signal?.aborted)abort();return fetch(url,{signal:c.signal}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).finally(()=>{clearTimeout(timer);signal?.removeEventListener("abort",abort)})}
function image(url,signal,ms=18000){return new Promise((resolve,reject)=>{const im=new Image();im.crossOrigin="anonymous";let done=false;const finish=(e)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener("abort",stop);im.onload=im.onerror=null;if(e){im.src="";reject(e)}else resolve(im)},stop=()=>finish(abortError()),timer=setTimeout(()=>finish(Error("Timeout tekstury "+leaf(url))),ms);im.onload=()=>finish();im.onerror=()=>finish(Error("Brak tekstury "+leaf(url)));signal?.addEventListener("abort",stop,{once:true});if(signal?.aborted)stop();else im.src=url})}
function textureName(t){return leaf(t?.image?.currentSrc||t?.image?.src||t?.name||"")}
function choose(files,prefix,part){const a=files.filter(f=>f.name.toLowerCase().startsWith(prefix.toLowerCase())).map(f=>({...f,part:norm(f.name.slice(prefix.length).replace(/\.[^.]+$/,""))}));const p=norm(part);return a.find(f=>f.part===p+"1")||a.find(f=>f.part===p)||a.find(f=>f.part===p+"01")||null}
function copyUV(t,old,T){if(old){t.mapping=old.mapping;t.wrapS=old.wrapS;t.wrapT=old.wrapT;t.offset.copy(old.offset);t.repeat.copy(old.repeat);t.center.copy(old.center);t.rotation=old.rotation;t.flipY=old.flipY;t.channel=old.channel||0;t.matrixAutoUpdate=old.matrixAutoUpdate;if(!old.matrixAutoUpdate)t.matrix.copy(old.matrix)}else{t.flipY=true;t.wrapS=t.wrapT=T.ClampToEdgeWrapping}t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t}
function materials(root){const set=new Set();root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)set.add(m)});return [...set]}
function classify(name){const n=norm(name);if(/eye|iris|pupil/.test(n))return "Eye";if(/face|facial/.test(n))return "Face";if(/bodyall/.test(n))return "BodyAll";if(/bodyb/.test(n))return "BodyB";if(/bodya/.test(n))return "BodyA";if(/body/.test(n))return "Body";return ""}
export async function fixGoMaterials(T,root,url,{signal,report=()=>{},files:provided}={}){
if(!isGo(url))return {changed:0,overlays:0,warnings:[]};
check(signal);const base=new URL(".",url).href,folder=leaf(url).replace(/\.fbx$/i,""),prefix=folder.replace(/_Rig$/i,"")+"_";let files=[],warnings=[];
if(provided instanceof Map)files=[...provided].map(([name,url])=>({name:leaf(url)||name,url}));
if(!files.length){const api="https://api.github.com/repos/PokeMiners/pogo_assets/contents/3D%20Assets/Pokemon/"+encodeURIComponent(folder)+"?ref=master";try{let list=dirCache.get(folder);if(!list){list=await fetchTimed(api,signal);if(Array.isArray(list)){dirCache.set(folder,list);if(dirCache.size>30)dirCache.delete(dirCache.keys().next().value)}}if(Array.isArray(list))files=list.filter(x=>x.type==="file"&&/\.(png|jpe?g|webp)$/i.test(x.name)&&x.download_url).map(x=>({name:x.name,url:x.download_url}))}catch(e){check(signal);warnings.push("Spis tekstur: "+e.message)}}
const ms=materials(root),cache=new Map(),created=new Set(),replaced=new Set();let changed=0,overlays=0;const face=choose(files,prefix,"Face"),bodyA=choose(files,prefix,"BodyA");
function expected(part){return choose(files,prefix,part)||(!files.length?{name:prefix+part+"1.png",url:base+encodeURIComponent(prefix+part+"1.png")}:null)}
function get(f){if(!cache.has(f.url))cache.set(f.url,image(f.url,signal));return cache.get(f.url)}
function apply(m,t){if(m.map&&m.map!==t)replaced.add(m.map);m.map=t;if(m.color)m.color.set(0xffffff);m.needsUpdate=true;created.add(t);changed++}
try{for(const m of ms){check(signal);let part=classify(m.name),old=m.map,oldName=textureName(old);if(!part)continue;const currentPart=classify(oldName.replace(new RegExp("^"+prefix,"i"),""));let file=expected(part);if(part==="Body"&&!file)file=choose(files,prefix,"BodyAll");if(part==="BodyAll"&&!file)file=choose(files,prefix,"Body");const overlay=(part==="BodyA"||part==="BodyAll"||part==="Body")&&face&&file&&classify(file.name.replace(new RegExp("^"+prefix,"i"),""))!=="Face"&&!ms.some(x=>x!==m&&classify(x.name)==="Face");
const needs=!!file&&(!old||norm(oldName)!==norm(file.name)||!old.image?.width||part==="Eye"||part==="Face"||overlay);
if(!needs)continue;
try{report("Tekstury GO: "+m.name+" · "+file.name);const im=await get(file);check(signal);let tex;
if(overlay){const layer=await get(face);check(signal);if(im.naturalWidth===layer.naturalWidth&&im.naturalHeight===layer.naturalHeight){const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas2D niedostępny");ctx.drawImage(layer,0,0);const rgba=ctx.getImageData(0,0,c.width,c.height).data;let empty=0,covered=0;for(let i=3;i<rgba.length;i+=4){if(rgba[i]<8)empty++;if(rgba[i]>127)covered++}const pixels=c.width*c.height;if(empty/pixels>.25&&covered>0){ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0);ctx.drawImage(layer,0,0);tex=new T.CanvasTexture(c);overlays++}else warnings.push("Nakładka "+face.name+" nie ma oczekiwanej maski alfa")}else warnings.push("Nakładka "+face.name+" ma inny rozmiar UV")}
if(!tex)tex=new T.Texture(im);copyUV(tex,old,T);apply(m,tex);
if(part==="Eye"||part==="Face"){m.opacity=1;m.transparent=false;m.depthWrite=true;m.alphaTest=Math.max(.035,m.alphaTest||0);m.side=T.DoubleSide;m.needsUpdate=true}
}catch(e){check(signal);warnings.push(m.name+": "+e.message)}}
const used=new Set();for(const m of materials(root))for(const t of Object.values(m))if(t?.isTexture)used.add(t);for(const t of replaced)if(!used.has(t))t.dispose();return {changed,overlays,warnings}}
catch(e){for(const t of created){if(!ms.some(m=>m.map===t))t.dispose()}throw e}
}
export {classify,choose,isGo};

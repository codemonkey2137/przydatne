import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {PLYLoader} from 'three/addons/loaders/PLYLoader.js';
import {JiggleBridge} from './jigglelab-bridge.js?v=35';

const base='https://raw.githubusercontent.com/hubmapconsortium/ccf-3d-reference-object-library/f1a3a63f110e27ff0736047d52d04dba5d3087f9/VH_Female/v1.3/';
const models=[
 {"id":"scan320912","name":"CC0 — powierzchnia 320912 (5,34 MB)","url":"https://upload.wikimedia.org/wikipedia/commons/d/d1/We_Are_Beautiful_%E2%80%93_320912-BSNN-1_%E2%80%93_surface.stl","format":"stl","source":"We Are Beautiful (2020), CC0. Niezależny model powierzchniowy. Referencja statyczna; STL nie zawiera barwy.","doi":"https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_320912-BSNN-1_%E2%80%93_surface.stl"},
 {"id":"scan191644","name":"CC0 — powierzchnia 191644 (16,8 MB)","url":"https://upload.wikimedia.org/wikipedia/commons/e/e9/We_Are_Beautiful_%E2%80%93_191644-BSNN-1_%E2%80%93_surface.stl","format":"stl","source":"We Are Beautiful (2020), CC0. Niezależny model powierzchniowy. Referencja statyczna; STL nie zawiera barwy.","doi":"https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_191644-BSNN-1_%E2%80%93_surface.stl"},
 {"id":"scan238112","name":"CC0 — powierzchnia 238112 (2,13 MB)","url":"https://upload.wikimedia.org/wikipedia/commons/6/62/We_Are_Beautiful_%E2%80%93_238112-BSNN-1_%E2%80%93_surface.stl","format":"stl","source":"We Are Beautiful (2020), CC0. Niezależny model powierzchniowy. Referencja statyczna; STL nie zawiera barwy.","doi":"https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_238112-BSNN-1_%E2%80%93_surface.stl"},
 {"id":"torso224629","name":"CC0 — tors 224629 (oryginalna siatka)","url":"https://upload.wikimedia.org/wikipedia/commons/0/09/We_Are_Beautiful_%E2%80%93_224629-USNN-1_%E2%80%93_surface.stl","format":"stl","source":"We Are Beautiful, 2020, CC0. Niezależna geometria powierzchniowa; bez informacji o pigmentacji.","doi":"https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_224629-USNN-1_%E2%80%93_surface.stl"},
 {"id":"torso755536","name":"CC0 — tors po rekonstrukcji (atlas edukacyjny)","url":"https://upload.wikimedia.org/wikipedia/commons/6/67/We_Are_Beautiful_%E2%80%93_755536-USNN-1_%E2%80%93_surface.stl","format":"stl","source":"We Are Beautiful, 2020, CC0. Referencyjna anatomia po mastektomii i rekonstrukcji; przeznaczenie edukacyjne, bez symulacji.","doi":"https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_755536-USNN-1_%E2%80%93_surface.stl"},
 {"id":"uwmri","name":"UW-Madison — fantom MRI 062204","url":"https://uwcem.ece.wisc.edu/MRIdatabase/ClassIII_printed_phantom.stl","format":"stl","source":"University of Wisconsin–Madison. Burfeindt i in., MRI-Derived 3-D Printed Breast Phantom for Microwave Breast Imaging Validation, IEEE AWPL 11, 1610–1613 (2012).","doi":"https://uwcem.ece.wisc.edu/phantomRepository.html"},
 {id:'left',name:'HRA — lewy gruczoł, oryginał',url:base+'VH_F_mammary_gland_L.glb',source:'Heidi Schlehlein / HuBMAP, v1.0, CC BY 4.0',doi:'https://doi.org/10.48539/HBM378.VWZG.633'},
 {id:'right',name:'HRA — prawy gruczoł, oryginał',url:base+'VH_F_mammary_gland_R.glb',source:'Heidi Schlehlein / HuBMAP, v1.0, CC BY 4.0',doi:'https://doi.org/10.48539/HBM989.SNHP.535'},
 {id:'skin',name:'Visible Human Female — skóra całego ciała',url:base+'VH_F_skin.glb',source:'Human Reference Atlas / NLM Visible Human Female, v1.3, CC BY 4.0',doi:'https://3d.nih.gov/entries/20986?version=1'},
 {id:'paired',name:'HRA — obie strony, wersja uproszczona',url:'./hra-breast.glb',source:'HuBMAP / OrganUI, siatka zredukowana; CC BY 4.0',doi:'./HRA-ATTRIBUTION.md'},
 {id:'mh',name:'MakeHuman — siatka spoczynkowa',url:'./clinical-torso.glb',source:'Model stosowany przez solver GELATIN; bez deformacji',doi:null}
];
const labels={fat:'Tkanka tłuszczowa',areolar_tubercles:'Gruczoły otoczki',nipple:'Brodawka',areola:'Otoczka',mammary_lobes:'Płaty gruczołu',main_lactiferous_ducts:'Przewody mleczne',main_lactiferous_sinuses:'Zatoki mleczne',suspensory_ligaments:'Więzadła podtrzymujące',skin:'Skóra'};
const getLabel=n=>{
 const k=n.replace(/^VH_F_/i,'').replace(/_[LR]$/i,'').replace(/^(left|right)-/i,'').replace(/-/g,'_');
 return labels[k]||n||'Siatka';
};
const el=(tag,props={},children=[])=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')e.textContent=v;else if(k==='class')e.className=v;else e.setAttribute(k,v)}e.append(...children);return e};
const button=document.getElementById('modelLibraryBtn');
if(button)button.addEventListener('click',openLibrary);
let dialog=null,renderer=null,scene=null,camera=null,controls=null,root=null,resize=null,light=null,fill=null,ambient=null,selected=null,gen=0,localID=0,objects=[],raf=0,open=false,ui={},pausedByLibrary=false;
const imported=new Map(),original=new Map();
let mechanical=null,mechanicalRAF=0,mechanicalToken=0;
const mechanicalP={freq:2,damping:.12,xpStiff:1,sag:0,cup:0,travel:25,over:1.15};
const colorTable={fat:0xd9c38b,areolar_tubercles:0xbba7a0,nipple:0xb09d96,areola:0xc2b0a7,mammary_lobes:0xc5ac91,main_lactiferous_ducts:0xbac7d2,main_lactiferous_sinuses:0xbac7d2,suspensory_ligaments:0xc9d2cd,skin:0xc5bdb4};
function makeUI(){
 const style=el('style',{text:'.gm-overlay{position:fixed;inset:0;z-index:2147483646;background:#171c20;color:#e3e7e8;display:grid;grid-template-rows:auto minmax(0,1fr);font:inherit;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}.gm-overlay[hidden]{display:none!important}.gm-head{display:flex;justify-content:space-between;align-items:center;padding:.5rem .75rem;gap:.5rem;border-bottom:1px solid #536069}.gm-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(15rem,22rem);min-height:0}.gm-view{min-width:0;min-height:0;position:relative;overflow:hidden}.gm-view canvas{display:block;width:100%;height:100%;touch-action:none}.gm-side{padding:.75rem;overflow:auto;overscroll-behavior:contain;border-left:1px solid #536069;font-size:.86rem}.gm-side h3{margin:.75rem 0 .4rem}.gm-side p{margin:.4rem 0;line-height:1.45}.gm-side label{display:block;margin:.5rem 0}.gm-side select,.gm-side input[type=range]{width:100%;min-height:2.5rem}.gm-side button,.gm-head button,.gm-side select{background:#242d32;color:#e3e7e8;border:1px solid #536069;border-radius:0;padding:.45rem;min-height:2.5rem;font:inherit}.gm-side button:focus-visible,.gm-head button:focus-visible,.gm-side input:focus-visible,.gm-side select:focus-visible,.gm-side a:focus-visible{outline:2px solid #a8d1c5;outline-offset:2px}.gm-side a{color:#afd3c9}.gm-actions{display:grid;grid-template-columns:1fr 1fr;gap:.4rem}.gm-layer{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.4rem;margin:.25rem 0}.gm-layer button{min-height:2rem;font-size:.75rem}.gm-layer input{width:1.15rem;height:1.15rem}.gm-layer span{overflow-wrap:anywhere}.gm-status{min-height:2.5rem;color:#c3d9d3;white-space:pre-wrap;overflow-wrap:anywhere}.gm-drop{border:1px dashed #7c918e;padding:.6rem;margin:.6rem 0;text-align:center}.gm-drop.drag{background:#3a5250}.gm-metrics{font-family:monospace;font-size:.8rem;white-space:pre-wrap}.gm-view-note{position:absolute;bottom:.4rem;left:.4rem;background:#111b;color:#eee;padding:.25rem .4rem;font-size:.7rem;pointer-events:none}@media(max-width:50rem) and (orientation:portrait){.gm-body{grid-template-columns:1fr;grid-template-rows:minmax(0,1.15fr) minmax(0,.85fr)}.gm-side{border-left:0;border-top:1px solid #536069}}'});
 document.head.append(style);
 dialog=el('div',{class:'gm-overlay',role:'dialog','aria-modal':'true','aria-label':'Biblioteka anatomii',hidden:''});
 const close=el('button',{type:'button',text:'Powrót do solvera'});
 const head=el('div',{class:'gm-head'},[el('strong',{text:'GELATIN / BIBLIOTEKA ANATOMII 3.6'}),close]);
 const view=el('div',{class:'gm-view'},[el('span',{class:'gm-view-note',text:'Model referencyjny · obrót / powiększenie · bez symulacji'})]);
 const side=el('div',{class:'gm-side'});
 const select=el('select',{'aria-label':'Niezależny model'});
 for(const m of models)select.append(el('option',{value:m.id,text:m.name}));
 const file=el('input',{type:'file',multiple:'',accept:'.glb,.obj,.stl,.ply',hidden:''});
 const add=el('button',{type:'button',text:'Import plików 3D'});
 const remove=el('button',{type:'button',text:'Usuń import'});
 const drop=el('div',{class:'gm-drop',text:'Upuść GLB, OBJ, STL lub PLY. Pliki pozostają w pamięci urządzenia.'});
 const source=el('p'),status=el('p',{class:'gm-status',role:'status'}),metrics=el('p',{class:'gm-metrics'});
 const reset=el('button',{type:'button',text:'Cały model'}),wire=el('button',{type:'button',text:'Siatka: nie'}),all=el('button',{type:'button',text:'Wszystkie warstwy'}),isolate=el('button',{type:'button',text:'Tylko wybrana'});
 const rotX=el('button',{type:'button',text:'Oś X +90°'}),rotY=el('button',{type:'button',text:'Oś Y +90°'}),rotZ=el('button',{type:'button',text:'Oś Z +90°'}),rotReset=el('button',{type:'button',text:'Reset osi'});
 const mechanicalBtn=el('button',{type:'button',text:'Test sprężystości HRA',disabled:''}),mechanicalInfo=el('p',{role:'status',text:'Test jest dostępny dla sparowanego modelu narządów HRA. Jest to demonstracja, nie walidacja biomechaniczna.'});
 const mode=el('select',{'aria-label':'Materiał'},[el('option',{value:'original',text:'Materiał źródłowy'}),el('option',{value:'neutral',text:'Matowy / neutralny'}),el('option',{value:'atlas',text:'Barwy struktur'})]);
 const angle=el('input',{type:'range',min:'0',max:'360',step:'1',value:'35','aria-label':'Kierunek światła'});
 const elevation=el('input',{type:'range',min:'5',max:'80',step:'1',value:'20','aria-label':'Wysokość światła'});
 const intensity=el('input',{type:'range',min:'0',max:'100',step:'1',value:'65','aria-label':'Wypełnienie światła'});
 const layers=el('div');
 const link=el('a',{href:'https://rbsm.re-mic.de/implicit/download/',target:'_blank',rel:'noopener noreferrer',text:'iRBSM — oficjalny formularz dostępu'});
 side.append(el('label',{text:'Źródło geometrii'},[select]),el('div',{class:'gm-actions'},[add,remove]),file,drop,status,metrics,source,el('h3',{text:'Widok i oświetlenie'}),el('div',{class:'gm-actions'},[reset,wire,all,isolate,rotX,rotY,rotZ,rotReset]),mechanicalBtn,mechanicalInfo,el('label',{text:'Materiał'},[mode]),el('label',{text:'Kierunek światła bocznego'},[angle]),el('label',{text:'Wysokość światła'},[elevation]),el('label',{text:'Światło wypełniające'},[intensity]),el('h3',{text:'Rzeczywiste struktury w pliku'},[]),layers,el('p',{text:'Oryginalna siatka jest wyświetlana bez wygładzania, sztucznego reliefu i morfowania. Jeżeli źródło nie zawiera bruzd, nie są one dodawane jako rzekome dane anatomiczne.'}),el('p',{},[link,document.createTextNode(' — autorzy wymagają rejestracji i nie zezwalają na redystrybucję. Po pobraniu pliku checkpoint zgodnie z licencją można wyeksportować PLY lokalnie oficjalnym narzędziem i wczytać przez Import. Nie wymaga publikacji danych na GitHubie.')]),el('p',{},[el('a',{href:'https://humanatlas.io/3d-reference-library',target:'_blank',rel:'noopener noreferrer',text:'Human Reference Atlas'}),document.createTextNode(' · '),el('a',{href:'https://creativecommons.org/licenses/by/4.0/',target:'_blank',rel:'noopener noreferrer',text:'CC BY 4.0'})]));
 dialog.append(head,el('div',{class:'gm-body'},[view,side]));
 document.body.append(dialog);
 ui={view,select,file,remove,source,status,metrics,reset,wire,all,isolate,mode,angle,elevation,intensity,layers,close,drop,mechanicalBtn,mechanicalInfo};
 mechanicalBtn.onclick=()=>mechanical?stopMechanical():startMechanical();
 close.onclick=closeLibrary;select.onchange=()=>load(select.value);add.onclick=()=>file.click();
 file.onchange=()=>{registerFiles(file.files);file.value=''};
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
 drop.ondragleave=()=>drop.classList.remove('drag');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');registerFiles(e.dataTransfer.files)};
 remove.onclick=()=>{const id=select.value;if(!imported.has(id))return;imported.delete(id);[...select.options].find(x=>x.value===id)?.remove();select.value=models[0].id;load(models[0].id)};
 for(const [b,axis] of [[rotX,'x'],[rotY,'y'],[rotZ,'z']])b.onclick=()=>{if(root){root.rotation[axis]+=Math.PI/2;root.updateMatrixWorld(true);fit(root)}};
 rotReset.onclick=()=>{if(root&&root.userData.gmOriginalRotation){root.quaternion.copy(root.userData.gmOriginalRotation);root.updateMatrixWorld(true);fit(root)}};
 reset.onclick=()=>fit(root);wire.onclick=()=>{ui.wireState=!ui.wireState;wire.textContent='Siatka: '+(ui.wireState?'tak':'nie');materials();draw()};
 all.onclick=()=>{for(const o of objects)o.visible=true;syncLayers();draw()};
 isolate.onclick=()=>{if(!selected)return;for(const o of objects)o.visible=o===selected;syncLayers();fit(selected)};
 mode.onchange=()=>{materials();draw()};
 for(const x of [angle,elevation,intensity])x.oninput=()=>{setLights();draw()};
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeLibrary()}},{capture:true});
}
function registerFiles(files){
 let added=0,rejected=0;
 for(const f of files){if(imported.size>=16||f.size>96*1024*1024||!/\.(glb|obj|stl|ply)$/i.test(f.name)){rejected++;continue}const id='local'+(++localID);imported.set(id,f);ui.select.append(el('option',{value:id,text:'Własny: '+f.name}));if(!added)ui.select.value=id;added++}
 if(added)load(ui.select.value);
 else ui.status.textContent='Nie dodano plików. Obsługiwane: GLB, OBJ, STL, PLY; maks. 96 MiB na plik i 16 plików.';
 if(rejected&&added)ui.status.textContent='Pominięto '+rejected+' plików spoza limitu lub formatu.';
}
function initScene(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.setClearColor(0x171c20,1);
 scene=new T.Scene();scene.background=new T.Color(0x171c20);
 camera=new T.PerspectiveCamera(36,1,.001,10000);
 camera.position.set(0,0,3);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=true;controls.zoomSpeed=1.1;
 controls.addEventListener('change',draw);
 light=new T.DirectionalLight(0xfff0db,3);fill=new T.DirectionalLight(0xc9e0ff,.8);ambient=new T.HemisphereLight(0xf1f1f1,0x596068,.8);
 fill.position.set(-2,1,-1);scene.add(light,fill,ambient,light.target);
 ui.view.prepend(renderer.domElement);
 renderer.domElement.tabIndex=0;
 renderer.domElement.setAttribute('aria-label','Obracany model anatomii');
 renderer.domElement.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const off=camera.position.clone().sub(controls.target),sph=new T.Spherical().setFromVector3(off);
  if(e.key==='ArrowLeft')sph.theta-=.12;if(e.key==='ArrowRight')sph.theta+=.12;
  if(e.key==='ArrowUp')sph.phi=Math.max(.08,sph.phi-.12);if(e.key==='ArrowDown')sph.phi=Math.min(Math.PI-.08,sph.phi+.12);
  if(e.key==='+')sph.radius*=.85;if(e.key==='-')sph.radius*=1.17;
  camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(sph));controls.update();draw();
 });
 resize=new ResizeObserver(()=>{if(!open)return;const w=Math.max(1,ui.view.clientWidth),h=Math.max(1,ui.view.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()});
 resize.observe(ui.view);setLights();
}
function setLights(){
 if(!light)return;
 const a=Number(ui.angle.value)*Math.PI/180,b=Number(ui.elevation.value)*Math.PI/180,k=Number(ui.intensity.value)/100;
 light.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(5).add(controls.target);
 light.target.position.copy(controls.target);ambient.intensity=.15+k*1.1;fill.intensity=k;
}
function draw(){
 if(!open||!renderer||raf)return;
 raf=requestAnimationFrame(()=>{raf=0;if(open)renderer.render(scene,camera)});
}
function fit(o){
 if(!o||!controls)return;
 o.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 const span=Math.max(s.x,s.y,s.z);if(!Number.isFinite(span)||span<=0)return;
 const fov=camera.fov*Math.PI/180,d=span/(2*Math.tan(fov/2))*Math.max(1,1/camera.aspect)*1.25;
 controls.target.copy(c);camera.position.copy(c).add(new T.Vector3(0,span*.05,d));camera.near=Math.max(.000001,span/10000);camera.far=Math.max(span*100,d*20);camera.updateProjectionMatrix();controls.minDistance=span*.004;controls.maxDistance=d*12;controls.update();setLights();draw();
}
function clean(o){
 if(!o)return;
 o.traverse(x=>{if(!x.isMesh)return;x.geometry?.dispose();const ms=Array.isArray(x.material)?x.material:[x.material];for(const m of ms)m?.dispose()});
}
function disposeRoot(){
 stopMechanical();
 if(!root)return;
 scene.remove(root);
 const geometries=new Set(),mats=new Set(),textures=new Set();
 root.traverse(o=>{if(!o.isMesh)return;if(o.geometry)geometries.add(o.geometry);const m=original.get(o);for(const q of [...(Array.isArray(m)?m:[m]),...(Array.isArray(o.material)?o.material:[o.material])])if(q){mats.add(q);for(const v of Object.values(q))if(v?.isTexture)textures.add(v)}});
 for(const t of textures)t.dispose();for(const m of mats)m.dispose();for(const g of geometries)g.dispose();
 root=null;objects=[];original.clear();selected=null;
}
function materialKey(n){return n.replace(/^VH_F_/i,'').replace(/_[LR]$/i,'').replace(/^(left|right)-/i,'').replace(/-/g,'_')}
function materials(){
 for(const o of objects){
  if(o.userData.gmMaterial){o.userData.gmMaterial.dispose();delete o.userData.gmMaterial}
  const src=original.get(o);
  if(ui.mode.value==='original'){
   o.material=src;
   for(const m of (Array.isArray(src)?src:[src])){m.wireframe=!!ui.wireState;m.needsUpdate=true}
  }else{
   const color=ui.mode.value==='atlas'?(colorTable[materialKey(o.name)]||0xb6c1c6):0xc4c7c9;
   const m=new T.MeshStandardMaterial({color,roughness:.84,metalness:0,side:T.DoubleSide,wireframe:!!ui.wireState});
   o.material=m;o.userData.gmMaterial=m;
  }
 }
}
function syncLayers(){
 for(const row of ui.layers.children){
  const n=Number(row.dataset.index),o=objects[n];row.querySelector('input').checked=!!o?.visible;
  row.querySelector('button').setAttribute('aria-pressed',String(selected===o));
 }
}
function layerList(){
 ui.layers.replaceChildren();
 objects.forEach((o,i)=>{
  const checked=el('input',{type:'checkbox','aria-label':getLabel(o.name)});checked.checked=o.visible;
  checked.onchange=()=>{o.visible=checked.checked;draw()};
  const focus=el('button',{type:'button',text:'Zbliż',title:o.name||'Siatka '+(i+1),'aria-pressed':'false'});
  focus.onclick=()=>{selected=o;o.visible=true;syncLayers();fit(o)};
  const row=el('div',{class:'gm-layer','data-index':String(i)},[checked,el('span',{text:getLabel(o.name)||'Siatka '+(i+1)}),focus]);
  ui.layers.append(row);
 });
}
async function load(id){
 if(!scene)return;ui.mechanicalBtn.disabled=true;const version=++gen,file=imported.get(id),m=models.find(x=>x.id===id);
 if(!file&&!m)return;
 ui.remove.disabled=!file;ui.status.textContent='Odczyt geometrii…';ui.metrics.textContent='';ui.source.replaceChildren();ui.layers.replaceChildren();disposeRoot();draw();
 try{
  let next;
  if(file){
   const ext=file.name.split('.').pop().toLowerCase();
   if(ext==='glb'){
    const manager=new T.LoadingManager();
    manager.setURLModifier(u=>{if(/^(blob:|data:)/i.test(u))return u;throw Error('GLB musi zawierać własne zasoby; zewnętrzne odwołania zablokowane.')});
    next=(await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')).scene;
   }else if(ext==='obj')next=new OBJLoader().parse(await file.text());
   else{
    const geometry=ext==='stl'?new STLLoader().parse(await file.arrayBuffer()):new PLYLoader().parse(await file.arrayBuffer());
    if(!geometry.attributes.normal)geometry.computeVertexNormals();
    next=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xc4c7c9,roughness:.8,vertexColors:!!geometry.attributes.color,side:T.DoubleSide}));
    next.name=file.name;
   }
  }else if(m.format==='stl'){
   const geometry=await new STLLoader().loadAsync(m.url,e=>{if(version===gen&&e.total)ui.status.textContent='Pobieranie STL: '+Math.round(e.loaded/e.total*100)+'%'});
   if(!geometry.attributes.normal)geometry.computeVertexNormals();
   next=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xc4c7c9,roughness:.84,metalness:0,side:T.DoubleSide}));next.name=m.name;
  }else{
   next=(await new GLTFLoader().loadAsync(m.url,e=>{if(version===gen&&e.total)ui.status.textContent='Pobieranie: '+Math.round(e.loaded/e.total*100)+'%'})).scene;
  }
  if(version!==gen||!open){clean(next);return}
  const meshes=[];
  next.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position)meshes.push(o)});
  if(!meshes.length)throw Error('Nie znaleziono siatek trójkątów.');
  root=next;root.userData.gmOriginalRotation=root.quaternion.clone();objects=meshes;let nv=0,nt=0;
  for(const o of meshes){const g=o.geometry;nv+=g.attributes.position.count;nt+=(g.index?.count||g.attributes.position.count)/3;original.set(o,o.material);if(!g.attributes.normal)g.computeVertexNormals()}
  scene.add(root);root.updateMatrixWorld(true);
  ui.metrics.textContent='Wierzchołki: '+nv.toLocaleString('pl-PL')+'\nTrójkąty: '+Math.round(nt).toLocaleString('pl-PL')+'\nOsobne siatki: '+meshes.length;
  ui.source.textContent=file?'Lokalny plik: '+file.name+' (nie jest przesyłany)':m.source;
  if(m?.doi)ui.source.append(document.createTextNode(' · '),el('a',{href:m.doi,target:'_blank',rel:'noopener noreferrer',text:'Źródło i autorzy'}),document.createTextNode(' · '),el('a',{href:m.url,target:'_blank',rel:'noopener noreferrer',text:'Plik źródłowy'}));
  ui.mode.value='original';ui.wireState=false;ui.wire.textContent='Siatka: nie';materials();layerList();selected=null;fit(root);
  ui.status.textContent='Gotowe. Oryginalna topologia bez morfowania.';
  ui.mechanicalBtn.disabled=id!=='paired';ui.mechanicalInfo.textContent=id==='paired'?'Dostępny eksperymentalny test sprężystości geometrii HRA z oryginalnym solverem JiggleLab.':'Tryb referencyjny: bez solvera. Test mechaniczny dostępny dla sparowanego modelu HRA.';
 }catch(e){if(version===gen){ui.status.textContent='Nie udało się otworzyć modelu: '+(e.message||e);if(m){ui.source.replaceChildren(document.createTextNode('Pobierz plik z oficjalnego źródła i użyj importu lokalnego: '),el('a',{href:m.url,target:'_blank',rel:'noopener noreferrer',text:'Pobierz plik'}));if(m.doi)ui.source.append(document.createTextNode(' · '),el('a',{href:m.doi,target:'_blank',rel:'noopener noreferrer',text:'Opis modelu i licencja'}))}draw()}}
}

function stopMechanical(){
 ++mechanicalToken;
 if(mechanicalRAF)cancelAnimationFrame(mechanicalRAF);mechanicalRAF=0;
 if(mechanical){
  for(const a of mechanical.parts){const p=a.o.geometry.attributes.position;p.array.set(a.rest);p.needsUpdate=true;a.o.geometry.computeVertexNormals();a.o.geometry.computeBoundingSphere()}
  mechanical=null;
 }
 if(ui.mechanicalBtn){ui.mechanicalBtn.textContent='Test sprężystości HRA';ui.mechanicalBtn.disabled=ui.select.value!=='paired'||!root}
 draw();
}
async function startMechanical(){
 if(!root||ui.select.value!=='paired'||mechanical)return;
 const token=++mechanicalToken,current=root,bridge=new JiggleBridge();
 ui.mechanicalBtn.disabled=true;ui.mechanicalInfo.textContent='Ładowanie oryginalnego solvera JiggleLab…';
 try{
  if(!await bridge.load())throw Error(bridge.error||'Moduł niedostępny');
  if(token!==mechanicalToken||root!==current||!open)return;
  const parts=[],total=objects.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
  const rest=new Float32Array(total*3),w=new Float32Array(total),sides=new Uint8Array(total);
  const back=[Infinity,Infinity],front=[-Infinity,-Infinity];let index=0;
  for(const o of objects){
   const a=o.geometry.attributes.position,side=o.name.startsWith('right-')?0:1;
   const source=new Float32Array(a.array);parts.push({o,rest:source,start:index});
   for(let i=0;i<a.count;i++){const j=(index+i)*3;rest[j]=a.getX(i)/16;rest[j+1]=a.getY(i)/16;rest[j+2]=a.getZ(i)/16;sides[index+i]=side;back[side]=Math.min(back[side],rest[j+2]);front[side]=Math.max(front[side],rest[j+2])}index+=a.count;
  }
  for(let i=0;i<total;i++){const k=sides[i],t=Math.max(0,Math.min(1,(rest[i*3+2]-back[k])/Math.max(.0001,front[k]-back[k])));w[i]=t*t*(3-2*t)}
  bridge.bind(rest,w,sides,mechanicalP);
  if(!bridge.offsets||bridge.bodies.length!==2)throw Error('Nie udało się powiązać węzłów');
  mechanical={parts,bridge,last:0,t:0};
  ui.mechanicalBtn.textContent='Zatrzymaj test';ui.mechanicalBtn.disabled=false;
  ui.mechanicalInfo.textContent='JiggleLab: 120 Hz, HRA, obciążenie okresowe 2 Hz. Wagi mocowania szacowane na podstawie głębokości. Model edukacyjny.';
  mechanicalRAF=requestAnimationFrame(mechanicalStep);
 }catch(e){if(token===mechanicalToken){ui.mechanicalBtn.disabled=false;ui.mechanicalInfo.textContent='Nie uruchomiono testu: '+e.message;}}
}
function mechanicalStep(now){
 mechanicalRAF=0;
 const m=mechanical;if(!m||!open)return;
 if(m.last&&now-m.last<32){mechanicalRAF=requestAnimationFrame(mechanicalStep);return}
 const dt=m.last?Math.min(.045,(now-m.last)/1000):1/60;m.last=now;m.t+=dt;
 try{
  if(!m.bridge.advance(dt,{x:.9*Math.sin(m.t*4*Math.PI),y:2.5*Math.cos(m.t*4*Math.PI),z:.4*Math.sin(m.t*4*Math.PI)},mechanicalP))throw Error('Solver zatrzymany');
  const offsets=m.bridge.offsets;
  for(const a of m.parts){
   const g=a.o.geometry,p=g.attributes.position;
   for(let i=0;i<p.array.length;i++)p.array[i]=a.rest[i]+16*offsets[a.start*3+i];
   p.needsUpdate=true;if(a.o.visible)g.computeVertexNormals();g.computeBoundingSphere();
  }
  draw();mechanicalRAF=requestAnimationFrame(mechanicalStep);
 }catch(e){stopMechanical();ui.mechanicalInfo.textContent='Błąd testu: '+e.message}
}

function openLibrary(){
 if(!dialog)makeUI();
 if(open)return;
 open=true;dialog.hidden=false;
 const pause=document.getElementById('pause');pausedByLibrary=!!pause&&pause.textContent.trim()==='Ⅱ';if(pausedByLibrary)pause.click();
 try{if(!renderer)initScene();load(ui.select.value);ui.close.focus()}catch(e){ui.status.textContent='WebGL niedostępny: '+e.message}
}
function closeLibrary(){
 if(!open)return;open=false;++gen;dialog.hidden=true;disposeRoot();
 if(raf)cancelAnimationFrame(raf);raf=0;
 if(pausedByLibrary&&document.getElementById('pause')?.textContent.trim()==='▶')document.getElementById('pause').click();
 pausedByLibrary=false;button?.focus();
}


const skinPalette=[
 ['porcelain','Bardzo jasna','#f1d4c2'],['light','Jasna','#e2b79d'],['peach','Brzoskwiniowa','#d6a185'],['natural','Naturalna','#c69b80'],['olive','Oliwkowa','#ac8c68'],['tan','Opalona','#a77856'],['brown','Brązowa','#825239'],['deep','Głęboki brąz','#503229']
];
const skinDefaults={skinColor:'#c69b80',skinTexture:.65,skinVariation:.12,skinWarmth:.06,skinRough:.65,skinMicro:.8,skinScale:1,skinGloss:.1};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f,a,b)=>Number.isFinite(+v)?clamp(+v,a,b):f;
function sanitizeSkin(p){
 return {skinColor:/^#[0-9a-f]{6}$/i.test(p.skinColor||'')?p.skinColor:skinDefaults.skinColor,
 skinTexture:finite(p.skinTexture,.65,0,1),skinVariation:finite(p.skinVariation,.12,0,.4),skinWarmth:finite(p.skinWarmth,.06,-.2,.2),
 skinRough:finite(p.skinRough,.65,.25,.95),skinMicro:finite(p.skinMicro,.8,0,2),skinScale:finite(p.skinScale,1,.4,2.5),skinGloss:finite(p.skinGloss,.1,0,.3)};
}
const fragment=`
varying vec3 gSkinRest;
uniform float gSkinTexture,gSkinVariation,gSkinWarmth,gSkinMicro,gSkinScale,gSkinGloss;
float gSkinHash(vec3 p){
 p=fract(p*0.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float gSkinNoise(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(gSkinHash(i),gSkinHash(i+vec3(1,0,0)),f.x),mix(gSkinHash(i+vec3(0,1,0)),gSkinHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(gSkinHash(i+vec3(0,0,1)),gSkinHash(i+vec3(1,0,1)),f.x),mix(gSkinHash(i+vec3(0,1,1)),gSkinHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float gSkinBand(vec3 p){
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 return 1.0-smoothstep(0.35,1.15,footprint);
}
vec2 gSkinGradient(vec3 p){
 vec3 a=p*(1400.0*gSkinScale), b=p*(430.0*gSkinScale);
 float pore=pow(clamp(gSkinNoise(a),0.0,1.0),5.0);
 float fine=(gSkinNoise(b)-0.5);
 return (-0.000035*vec2(dFdx(pore),dFdy(pore))*gSkinBand(a)+0.000028*vec2(dFdx(fine),dFdy(fine))*gSkinBand(b))*gSkinMicro;
}
vec3 gSkinPerturb(vec3 point,vec3 n,vec2 gradient,float facing){
 vec3 sx=dFdx(point),sy=dFdy(point),r1=cross(sy,n),r2=cross(n,sx);
 float det=dot(sx,r1)*facing;
 vec3 grad=sign(det)*(gradient.x*r1+gradient.y*r2);
 vec3 result=abs(det)*n-grad;
 return dot(result,result)>1e-22?normalize(result):n;
}
`;
function makeSkinController(T,P){
 const u={gSkinTexture:{value:.65},gSkinVariation:{value:.12},gSkinWarmth:{value:.06},gSkinMicro:{value:.8},gSkinScale:{value:1},gSkinGloss:{value:.1}};
 const installed=new WeakSet();
 function attach(material,geometry){
  if(!material||!geometry?.attributes?.position||!(material.isMeshStandardMaterial||material.isMeshPhysicalMaterial))return false;
  if(!geometry.getAttribute('gelSkinRest'))geometry.setAttribute('gelSkinRest',new T.BufferAttribute(new Float32Array(geometry.attributes.position.array),3));
  if(installed.has(material))return true;
  installed.add(material);
  const old=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.()||'';
  material.onBeforeCompile=function(shader,renderer){
   old?.call(this,shader,renderer);
   for(const [k,v] of Object.entries(u))shader.uniforms[k]=v;
   const check=(s,x,y)=>{if(!s.includes(x))throw Error('Brak fragmentu shadera: '+x);return s.replace(x,()=>y)};
   shader.vertexShader=check(shader.vertexShader,'#include <common>','#include <common>\nattribute vec3 gelSkinRest;\nvarying vec3 gSkinRest;');
   shader.vertexShader=check(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\ngSkinRest=gelSkinRest;');
   shader.fragmentShader=check(shader.fragmentShader,'#include <common>','#include <common>\n'+fragment);
   shader.fragmentShader=check(shader.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,gSkinTexture);
   float gTone=gSkinNoise(gSkinRest*46.0)-0.5;
   float gToneFine=(gSkinNoise(gSkinRest*175.0)-0.5)*gSkinBand(gSkinRest*175.0);
   diffuseColor.rgb*=max(vec3(0.0),vec3(1.0+gSkinVariation*(gTone+0.35*gToneFine))*vec3(1.0+gSkinWarmth,1.0+gSkinWarmth*0.08,1.0-gSkinWarmth*0.65));`);
   shader.fragmentShader=check(shader.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor-gSkinGloss*(0.5+0.5*gSkinNoise(gSkinRest*83.0)),0.25,1.0);`);
   shader.fragmentShader=check(shader.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 gGradient=gSkinGradient(gSkinRest);
   normal=gSkinPerturb(-vViewPosition,normal,gGradient,faceDirection);`);
  };
  material.customProgramCacheKey=()=>priorKey+'|gelatin-skin-v37';
  material.needsUpdate=true;
  return true;
 }
 function sync(){
  const p=sanitizeSkin(P);
  u.gSkinTexture.value=p.skinTexture;u.gSkinVariation.value=p.skinVariation;u.gSkinWarmth.value=p.skinWarmth;
  u.gSkinMicro.value=p.skinMicro;u.gSkinScale.value=p.skinScale;u.gSkinGloss.value=p.skinGloss;
  return p;
 }
 function update(material){
  if(!material)return;
  material.color?.set(P.skinColor);
  if(installed.has(material)){
   material.roughness=finite(P.skinRough,.65,.25,.95);
   material.metalness=0;
  }
 }
 return {attach,sync,update};
}

export {skinPalette,skinDefaults,sanitizeSkin,makeSkinController};

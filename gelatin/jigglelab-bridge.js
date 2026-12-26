export const JIGGLELAB_REF='fc46484707b152d2a1f06779612667ff322a928a';
const URL='https://cdn.jsdelivr.net/gh/dubiousvibecoder/JiggleLab@'+JIGGLELAB_REF+'/src/physics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const H=1/120;
const base=()=>({grid:6,iterations:4,hz:120,mass:.5,elastic:60,viscosity:35,density:950,rigidity:50,stretch:50,compress:32,volume:85,size:7.5,depth:118,roundness:100,spacing:15.6,height:7,asym:2,breastSize:100,sag:25,fullness:65,gland:40,ligament:52,skin:55,cloth:false,garment:'sport',support:55,compression:48,gravity:9.81,drag:10,radius:4.5,grip:75,pressure:65,friction:55});
const bounds=()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
function include(b,a,i){for(let q=0;q<3;q++){b.lo[q]=Math.min(b.lo[q],a[i+q]);b.hi[q]=Math.max(b.hi[q],a[i+q])}}
const extent=(b,q)=>Math.max(1e-8,b.hi[q]-b.lo[q]);
export class JiggleBridge{
 constructor(){this.Tissue=null;this.bodies=[];this.params=base();this.acc=0;this.offsets=null;this.input=null;this.rotation={translation:[0,0,0],rate:new Float64Array(9),accel:new Float64Array(9)};this.force=[0,-981,0];this.error='';}
 get ready(){return !!this.Tissue}
 async load(){if(this.ready)return true;try{const m=await import(URL);if(typeof m.Tissue!=='function')throw Error('Brak eksportu Tissue');this.Tissue=m.Tissue;if(this.input)this.bind(...this.input);return true}catch(e){this.Tissue=null;this.error=String(e?.message||e);return false}}
 configure(P){
  const p=this.params;
  p.elastic=clamp(60+25*(P.freq-2),0,100);
  p.viscosity=clamp(35+90*(P.damping-.12),0,100);
  p.rigidity=clamp(50+25*(P.xpStiff-1),0,100);
  p.sag=clamp(25+45*P.sag,0,100);
  p.breastSize=clamp(100+20*P.cup,55,150);
 }
 bind(rest,weights,sides,P){
  this.input=[rest,weights,sides,P];
  if(!this.ready||!rest?.length)return;
  this.configure(P);this.params.grid=6;
  this.bodies=[-1,1].map(side=>new this.Tissue(this.params,side));
  this.reset();
  const bnds=[bounds(),bounds()],fallback=[bounds(),bounds()];
  for(let i=0;i<weights.length;i++){
   const k=sides[i]===0?0:1;
   if(weights[i]>.02)include(fallback[k],rest,i*3);
   if(weights[i]>.25)include(bnds[k],rest,i*3);
  }
  this.mapping=this.bodies.map((b,k)=>{
   const source=bnds[k].lo.every(Number.isFinite)?bnds[k]:fallback[k],dest=bounds();
   for(let j=0;j<b.rest.length;j+=3)include(dest,b.rest,j);
   const scales=[0,1,2].map(q=>source.lo.every(Number.isFinite)?clamp(extent(source,q)/extent(dest,q),.0025,.035):.01);
   const norm=new Float32Array(b.rest.length);
   for(let j=0;j<norm.length;j+=3)for(let q=0;q<3;q++)norm[j+q]=(b.rest[j+q]-dest.lo[q])/extent(dest,q);
   return {source,dest,scales,norm};
  });
  this.ids=new Uint32Array(weights.length*4);this.blend=new Float32Array(weights.length*4);
  this.offsets=new Float32Array(rest.length);
  for(let i=0;i<weights.length;i++){
   if(weights[i]<=.001)continue;
   const k=sides[i]===0?0:1,m=this.mapping[k],b=this.bodies[k],r=i*3;
   if(!m.source.lo.every(Number.isFinite))continue;
   const x=clamp((rest[r]-m.source.lo[0])/extent(m.source,0),0,1),y=clamp((rest[r+1]-m.source.lo[1])/extent(m.source,1),0,1),z=clamp((rest[r+2]-m.source.lo[2])/extent(m.source,2),0,1);
   const best=[Infinity,Infinity,Infinity,Infinity],ix=[0,0,0,0];
   for(let j=0;j<b.rest.length;j+=3){
    const d=(m.norm[j]-x)**2+(m.norm[j+1]-y)**2+(m.norm[j+2]-z)**2;
    if(d>=best[3])continue;
    let h=3;while(h>0&&d<best[h-1]){best[h]=best[h-1];ix[h]=ix[h-1];h--}best[h]=d;ix[h]=j;
   }
   let total=0;for(let j=0;j<4;j++){const h=i*4+j;this.ids[h]=ix[j];this.blend[h]=1/(best[j]+.0001);total+=this.blend[h]}
   for(let j=0;j<4;j++)this.blend[i*4+j]*=weights[i]/total;
  }
 }
 reset(){
  if(!this.ready||this.bodies.length!==2)return;
  this.acc=0;this.rotation.translation.fill(0);this.force[0]=0;this.force[1]=-981;this.force[2]=0;
  for(const b of this.bodies){b.x.set(b.rest);b.prev.set(b.rest);b.vel.fill(0);b.resetSlide()}
  for(let i=0;i<180;i++)for(const b of this.bodies)b.step(H,this.params,this.force,[],this.rotation);
  this.neutral=this.bodies.map(b=>b.x.slice());this.offsets?.fill(0);
 }
 advance(dt,drive,P){
  if(!this.ready||this.bodies.length!==2||!this.neutral)return false;
  this.configure(P);
  const a=this.rotation.translation;
  a[0]=clamp(drive.x*100,-4200,4200);a[1]=clamp(drive.y*100,-4200,4200);a[2]=clamp(drive.z*100,-4200,4200);
  this.force[0]=a[0];this.force[1]=-981+a[1];this.force[2]=a[2];
  this.acc=Math.min(.1,this.acc+Math.max(0,dt));
  while(this.acc+1e-10>=H){for(const b of this.bodies)b.step(H,this.params,this.force,[],this.rotation);this.acc-=H}
  if(this.offsets&&this.mapping){
   const [,weights,sides]=this.input,limit=clamp(P.travel/1000,.01,.065)*Math.max(1,P.over||1);
   for(let i=0;i<weights.length;i++){
    const j=i*3,k=sides[i]===0?0:1,b=this.bodies[k],base=this.neutral[k],m=this.mapping[k];
    for(let q=0;q<3;q++){let d=0;for(let h=0;h<4;h++){const id=i*4+h,n=this.ids[id]+q;d+=(b.x[n]-base[n])*this.blend[id]}this.offsets[j+q]=clamp(d*m.scales[q],-limit,limit)}
   }
  }
  return true;
 }
 tip(k){const b=this.bodies[k],n=this.neutral?.[k];if(!b||!n)return [0,0,0];const a=b.tip,s=this.mapping?.[k]?.scales||[.01,.01,.01];return [0,1,2].map(q=>(b.x[a+q]-n[a+q])*s[q])}
 nudge(k,x,y,z){
  const b=this.bodies[k];if(!b)return;
  const a=b.tip,sc=this.mapping?.[k]?.scales||[.01,.01,.01],v=[x/sc[0],y/sc[1],z/sc[2]];
  for(let j=0;j<b.rest.length;j+=3){
   if(!b.weight[j])continue;
   const d=(b.rest[j]-b.rest[a])**2+(b.rest[j+1]-b.rest[a+1])**2+(b.rest[j+2]-b.rest[a+2])**2,w=Math.exp(-d/28);
   for(let q=0;q<3;q++)b.vel[j+q]=clamp(b.vel[j+q]+v[q]*w,-250,250);
  }
 }
}

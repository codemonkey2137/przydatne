
/* Shared reference mesh and solver adapters. All engines consume the same geometry, drive and boundary. */
const RADIUS=[.66,.61,1.05], CENTER=[0,0,.26], UNITS=10, FPS=60;
function buildMesh(rings=8,segs=24){
 const verts=[0,0,RADIUS[2]], triangles=[], pinned=[];
 for(let r=1;r<=rings;r++){
  let t=(Math.PI*.5)*r/rings;
  for(let i=0;i<segs;i++){let p=2*Math.PI*i/segs;verts.push(RADIUS[0]*Math.sin(t)*Math.cos(p),RADIUS[1]*Math.sin(t)*Math.sin(p),RADIUS[2]*Math.cos(t)); if(r===rings)pinned.push(1+(r-1)*segs+i);}
 }
 for(let i=0;i<segs;i++)triangles.push(0,1+i,1+(i+1)%segs);
 for(let r=1;r<rings;r++)for(let i=0;i<segs;i++){let a=1+(r-1)*segs+i,b=1+(r-1)*segs+(i+1)%segs,c=1+r*segs+i,d=1+r*segs+(i+1)%segs;triangles.push(a,c,b,b,c,d)}
 let back=verts.length/3, base=1+(rings-1)*segs;verts.push(0,0,0);pinned.push(back);
 for(let i=0;i<segs;i++)triangles.push(back,base+(i+1)%segs,base+i);
 let inner=verts.length/3;verts.push(...CENTER);
 let tetIds=[],edges=new Set();
 const p=(i)=>verts.slice(i*3,i*3+3),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
 for(let k=0;k<triangles.length;k+=3){let [a,b,c]=triangles.slice(k,k+3);let ids=[inner,a,b,c];if(dot(cross(sub(p(a),p(inner)),sub(p(b),p(inner))),sub(p(c),p(inner)))<0)ids=[inner,a,c,b];
  tetIds.push(...ids);for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)edges.add([ids[i],ids[j]].sort((a,b)=>a-b).join(','));
 }
 return {verts:new Float32Array(verts),tetIds:new Uint32Array(tetIds),tetEdgeIds:new Uint32Array([...edges].flatMap(e=>e.split(',').map(Number))),tetSurfaceTriIds:triangles,pinned,inner};
}
const modeDrive=(mode,t,f,a)=>{const ph=2*Math.PI*f*t;
 if(mode==='rest')return [0,0,0];
 if(mode==='impulse')return [0,a*Math.exp(-(((t-.8)/.12)**2)),0];
 if(mode==='turn')return [a*.4*Math.sin(ph),0,a*.25*Math.cos(ph)];
 return [.2*a*Math.sin(ph*.5),a*Math.cos(ph),.15*a*Math.sin(ph)];};
class SpringSolver {
 constructor(mesh){this.rest=mesh.verts.slice();this.pos=mesh.verts.slice();this.prevPos=this.pos.slice();this.vel=new Float32Array(this.pos.length);this.invMass=new Float32Array(this.pos.length/3).fill(1);this.edges=mesh.tetEdgeIds;this.lengths=new Float32Array(this.edges.length/2);for(let i=0;i<this.lengths.length;i++){let a=3*this.edges[2*i],b=3*this.edges[2*i+1];this.lengths[i]=Math.hypot(this.pos[a]-this.pos[b],this.pos[a+1]-this.pos[b+1],this.pos[a+2]-this.pos[b+2]);}this.force=new Float32Array(this.pos.length);}
 // Explicit spring network; force on BOTH nodes, actual semi-implicit integration.
 apply(dt,softness,damping,drive){let k=900/softness,p=this.pos,v=this.vel,f=this.force;f.fill(0);for(let i=0;i<p.length;i++)f[i]=drive[i%3]*UNITS - 180/softness*(p[i]-this.rest[i]) - damping*3*v[i];for(let e=0;e<this.lengths.length;e++){let a=this.edges[e*2]*3,b=this.edges[e*2+1]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],len=Math.hypot(x,y,z);if(len<1e-8)continue;let u=[x/len,y/len,z/len],speed=u.reduce((s,n,j)=>s+n*(v[b+j]-v[a+j]),0),mag=k*(len-this.lengths[e])+speed*damping*2.0;for(let j=0;j<3;j++){f[a+j]+=u[j]*mag;f[b+j]-=u[j]*mag;}}for(let i=0;i<p.length;i++)if(this.invMass[i/3|0]){v[i]=(v[i]+dt*f[i])*Math.exp(-dt*damping*4);p[i]+=dt*v[i];}}
}
function makeSolver(name,mesh){let s=name==='muller'?new MullerSolver(mesh):name==='neo'?new NeoSolver(mesh):new SpringSolver(mesh);if(name==='muller'){const mass=new Float64Array(s.numParticles);for(let t=0;t<s.numTets;t++)for(let j=0;j<4;j++)mass[s.tetIds[t*4+j]]+=s.restVol[t]/4;for(let i=0;i<mass.length;i++)s.invMass[i]=1/Math.max(1e-8,mass[i]);}if(name!=='spring'){const masses=[...s.invMass].filter(x=>x>0).sort((a,b)=>a-b),mid=masses[Math.floor(masses.length/2)]||1;for(let i=0;i<s.invMass.length;i++)s.invMass[i]/=mid;}for(const n of mesh.pinned)s.invMass[n]=0;return s;}
function tickSolver(s,name,mesh,dt,drive,softness,damping,substeps=10){
 let h=dt/substeps;
 for(let k=0;k<substeps;k++){
  if(name==='spring')s.apply(h,softness,damping,drive);
  else{
   // Inertial forcing in the support frame; fixed boundary. World gravity omitted for
   // matched standing reference (NatuPy reports displacement relative to equilibrium).
   s.edgeCompliance=.000012*softness;s.volCompliance=name==='neo'?.000004*softness:.0000002;
   s.devCompliance=.00003*softness;
   for(let p=0;p<s.pos.length;p++){if(!s.invMass[p/3|0])continue;s.prevPos[p]=s.pos[p];s.vel[p]=(s.vel[p]+h*drive[p%3]*UNITS)*Math.exp(-h*damping*2.5);s.pos[p]+=h*s.vel[p];}
   s.solve(h);
   for(let p=0;p<s.pos.length;p++)if(s.invMass[p/3|0])s.vel[p]=(s.pos[p]-s.prevPos[p])/h;
  }
  for(const n of mesh.pinned)for(let j=0;j<3;j++){let i=3*n+j;s.pos[i]=mesh.verts[i];s.vel[i]=0;}
 }
 return s.pos;
}
function makeNatWeights(mesh,rest,points){
 // Original point geometry is centered at the measured mid-point, then converted from m
 // to laboratory units. Use smooth inverse-distance interpolation, clamped to attached rim.
 const x0=.080,y0=.024;
 const coords=points.map(k=>[(rest[k][0]-x0)*10,(rest[k][1]-y0)*10,rest[k][2]*10]);
 let pinned=new Set(mesh.pinned),weights=[];
 for(let i=0;i<mesh.verts.length/3;i++){let q=mesh.verts.slice(3*i,3*i+3),ws=coords.map(c=>1/(.045+(q[0]-c[0])**2+(q[1]-c[1])**2+(q[2]-c[2])**2)**2),sum=ws.reduce((a,b)=>a+b,0),strength=pinned.has(i)?0:Math.min(1,Math.max(0,q[2]/.5));weights.push(ws.map(w=>w*strength/sum));}
 return weights;
}
function natFrame(mesh,weights,frames,t,gain=1,out=new Float32Array(mesh.verts.length)){
 // Crossfade final 0.2 s to first frame only at the playback boundary.
 let count=frames.length, f=((t*FPS)%count+count)%count,i=Math.floor(f),frac=f-i, A=frames[i],B=frames[(i+1)%count], blend=Math.max(0,(f-(count-12))/12);
 for(let k=0;k<weights.length;k++)for(let j=0;j<3;j++){let d=0;for(let p=0;p<weights[k].length;p++)d+=weights[k][p]*((A[p][j]*(1-frac)+B[p][j]*frac)*(1-blend)+frames[0][p][j]*blend);out[3*k+j]=mesh.verts[3*k+j]+UNITS*d*gain;}
 return out;
}
if(typeof module!=='undefined'){Object.assign(globalThis,require('./upstream-solvers.js'));module.exports={buildMesh,modeDrive,makeSolver,tickSolver,makeNatWeights,natFrame};}
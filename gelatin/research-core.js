export const Core=(()=>{
/* GELATIN research core. Demonstration model, not clinical FEM. SI units. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const V=(p,a,b,c,d)=>{a*=3;b*=3;c*=3;d*=3;const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2],i=p[d]-p[a],j=p[d+1]-p[a+1],k=p[d+2]-p[a+2];return (x*(v*k-w*j)+y*(w*i-u*k)+z*(u*j-v*i))/6};
function defaults(){return {seed:2137,height:1.68,mass:65,under:.82,chestWidth:.30,chestDepth:.20,shoulder:.39,torso:.48,kyphosis:0,shoulderRotation:0,age:30,linked:true,volumeL:450,volumeR:450,ptosisL:0,ptosisR:0,stiffL:1,stiffR:1,projection:1,baseWidth:1,baseHeight:1,shape:2,upper:.5,spacing:.018,mountY:.05,axis:0,fat:.65,gland:.32,gradient:.65,skinMm:1.5,lactation:0,young:1,skinE:100,stiffA:5,stiffB:20,fiber:1.5,tau1:.12,tau2:1.2,g1:.18,g2:.12,bulk:50,globalVolume:true,implant:"none",implantMl:250,implantPosition:"gland",implantE:6,support:"none",supportLevel:.5,cover:"#728696",gravity:"earth",gx:0,gy:-9.81,gz:0,pose:0,windX:0,windY:0,windZ:0,activity:"stand",cadence:110,amplitude:.5,asymmetry:0,sensorGain:1,sensor:false,skin:"#c69b80",roughness:.65,background:"#19252e",quality:"medium",substeps:3,iterations:4,tempo:1,wire:false,heat:false,locks:{}}}
function mulberry32(a){return ()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function cross(ax,ay,az,bx,by,bz,out,i){out[i]=ay*bz-az*by;out[i+1]=az*bx-ax*bz;out[i+2]=ax*by-ay*bx;}
function makeTissue(P,side,old){
 const n=P.quality==="high"?5:P.quality==="low"?3:4,N=(n+1)**3,S=side<0?"L":"R",age=(P.age-18)/57;
 const target=(P["volume"+S]*(1+.35*P.lactation)+(P.implant==="none"?0:P.implantMl)) * 1e-6;
 const pt=P["ptosis"+S],baseR=Math.cbrt(target/(2*Math.PI/3)),rx=baseR*P.baseWidth/Math.sqrt(P.projection),ry=baseR*P.baseHeight/Math.sqrt(P.projection),rz=baseR*P.projection;
 let center=side*(rx+P.spacing/2);const mount=P.mountY+(P.height-1.68)*.08,z0=P.chestDepth/2;
 const r=new Float64Array(N*3),p=new Float64Array(N*3),v=new Float64Array(N*3),prev=new Float64Array(N*3),mass=new Float64Array(N),inv=new Float64Array(N),fat=new Float32Array(N),fixed=new Uint8Array(N);
 const idx=(x,y,z)=>x+(n+1)*(y+(n+1)*z);
 // Map a cube to a hemisphere; a smooth depth-dependent ptoza changes reference geometry.
 const exp=2/P.shape,angle=(P.axis*side+P.shoulderRotation)*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle);
 for(let z=0;z<=n;z++)for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const i=idx(x,y,z),j=3*i,a=2*x/n-1,b=2*y/n-1,t=z/n,A=a*a,B=b*b,T=t*t;
  let X=a*Math.sqrt(Math.max(0,1-B/2-T/2+B*T/3)),Y=b*Math.sqrt(Math.max(0,1-A/2-T/2+A*T/3)),Z=t*Math.sqrt(Math.max(0,1-A/2-B/2+A*B/3));
  X=Math.sign(X)*Math.abs(X)**exp*rx;Y=Math.sign(Y)*Math.abs(Y)**exp*ry;Z=Math.abs(Z)**exp*rz;
  Y+=ry*(P.upper-.5)*.8*t-.22*pt*ry*t*t;
  const yy=Y*Math.cos(P.kyphosis*Math.PI/180)-Z*Math.sin(P.kyphosis*Math.PI/180);
  r[j]=center+X*ca+Z*sa;r[j+1]=mount+yy;r[j+2]=z0-X*sa+Z*ca;
  fixed[i]=z===0?1:0;fat[i]=clamp(P.fat/Math.max(.05,P.fat+P.gland)+age*.12-P.lactation*.1+(t-.5)*P.gradient*.45,0.05,.95);
 }
 const tets=[],faces=new Map(),edges=new Map();
 function face(a,b,c){const key=[a,b,c].sort((a,b)=>a-b).join(",");if(faces.has(key))faces.delete(key);else faces.set(key,[a,b,c]);}
 function tet(a,b,c,d){let vol=V(r,a,b,c,d);if(vol<0){[b,c]=[c,b];vol=-vol}if(vol<1e-13)return;tets.push(a,b,c,d);face(a,c,b);face(a,b,d);face(a,d,c);face(b,c,d);}
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=idx(x,y,z),b=idx(x+1,y,z),c=idx(x,y+1,z),d=idx(x+1,y+1,z),e=idx(x,y,z+1),f=idx(x+1,y,z+1),g=idx(x,y+1,z+1),h=idx(x+1,y+1,z+1);tet(a,b,d,h);tet(a,d,c,h);tet(a,c,g,h);tet(a,g,e,h);tet(a,e,f,h);tet(a,f,b,h);}
 let total=0;for(let i=0;i<tets.length;i+=4)total+=V(r,...tets.slice(i,i+4));
 const sc=Math.cbrt(target/total);
 for(let i=0;i<N;i++){const j=i*3;r[j]=center+(r[j]-center)*sc;r[j+1]=mount+(r[j+1]-mount)*sc;r[j+2]=z0+(r[j+2]-z0)*sc;}
 // Recenter after volume normalization so the reference mesh never overlaps the medial collision plane.
 let medial=Infinity;for(let i=0;i<N;i++)medial=Math.min(medial,side*r[i*3]);const shift=side*(P.spacing/2-medial);center+=shift;for(let i=0;i<N;i++)r[i*3]+=shift;
 const ts=new Uint32Array(tets),vols=new Float64Array(ts.length/4),faceArr=new Uint32Array([...faces.values()].flat()),surface=new Set(faceArr),skinEdges=new Set(),areas=new Float64Array(N);
 for(let i=0;i<faceArr.length;i+=3){const a=faceArr[i],b=faceArr[i+1],c=faceArr[i+2];if(fixed[a]&&fixed[b]&&fixed[c])continue;const A=a*3,B=b*3,C=c*3,ux=r[B]-r[A],uy=r[B+1]-r[A+1],uz=r[B+2]-r[A+2],vx=r[C]-r[A],vy=r[C+1]-r[A+1],vz=r[C+2]-r[A+2],area=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;areas[a]+=area/3;areas[b]+=area/3;areas[c]+=area/3;for(const [u,w] of [[a,b],[b,c],[c,a]])skinEdges.add(Math.min(u,w)*N+Math.max(u,w));}
 let restVol=0;
 for(let k=0;k<vols.length;k++){const a=ts[k*4],b=ts[k*4+1],c=ts[k*4+2],d=ts[k*4+3],vol=V(r,a,b,c,d);vols[k]=vol;restVol+=vol;const density=1050-130*(fat[a]+fat[b]+fat[c]+fat[d])/4;for(const i of [a,b,c,d])mass[i]+=density*vol/4;for(const [u,w] of [[a,b],[a,c],[a,d],[b,c],[b,d],[c,d]]){const l=Math.min(u,w),h=Math.max(u,w),key=l*N+h;if(!edges.has(key))edges.set(key,{a:l,b:h,vol:0,skin:skinEdges.has(key)});edges.get(key).vol+=vol/6;}}
 const el=[...edges.values()];for(let i=0;i<N;i++){mass[i]+=areas[i]*P.skinMm*.001*1100;inv[i]=fixed[i]?0:1/Math.max(1e-8,mass[i]);}
 const skinAge=1-.65*age,coop=1+5*age,stiff=P["stiff"+S]*P.young;let eMean=0;
 for(const e of el){const a=e.a*3,b=e.b*3,x=r[a]-r[b],y=r[a+1]-r[b+1],z=r[a+2]-r[b+2];e.L=Math.hypot(x,y,z);const f=(fat[e.a]+fat[e.b])/2,mat=(.5*f+10*(1-f)*(1+.5*P.lactation))*1000*stiff;const centerDepth=(r[a+2]+r[b+2])/2-z0;const implant=P.implant!=="none"&&centerDepth>rz*(P.implantPosition==='muscle'?.08:.20)&&centerDepth<rz*(P.implantPosition==='muscle'?.65:.85);const E=implant?(P.implant==='gel'?P.implantE*1000:1000):mat;const area=e.vol/Math.max(e.L,1e-8);const fiber=1+(P.fiber-1)*(x/e.L)**2;
 e.k=Math.max(.02,E*area/e.L+(e.skin?P.skinE*1000*skinAge*P.skinMm*.001*Math.sqrt(area)/e.L*fiber:0));eMean+=e.k;e.lambda=0;e.q1=0;e.q2=0;}
 p.set(r);
 if(old){for(let i=0;i<N;i++){const x=i%(n+1),y=Math.floor(i/(n+1))%(n+1),z=Math.floor(i/(n+1)**2);const u=Math.round(x/n*old.n),w=Math.round(y/n*old.n),t=Math.round(z/n*old.n),oi=(u+(old.n+1)*(w+(old.n+1)*t))*3;for(let d=0;d<3;d++){p[i*3+d]+=clamp(old.p[oi+d]-old.r[oi+d],-.07,.07);v[i*3+d]=clamp(old.v[oi+d],-2,2);}}}
 let invalid=false;for(let k=0;k<vols.length;k++){const j=k*4;if(V(p,ts[j],ts[j+1],ts[j+2],ts[j+3])<vols[k]*.10){invalid=true;break;}}if(invalid){p.set(r);v.fill(0);}
 let apex=0;for(let i=1;i<N;i++)if(r[i*3+2]>r[apex*3+2])apex=i;
 return {side,n,N,p,r,v,prev,mass,inv,fixed,ts,vols,faces:faceArr,surface:[...surface],edges:el,restVol,target,center,mount,z0,apex,coop,age,lamV:new Float64Array(vols.length),grad:new Float64Array(N*3),tmp:new Float64Array(12),strain:new Float32Array(N),eMean:eMean/el.length,anchorForce:0,dissipated:0,inversionCorrections:0,backtracks:0,foldHits:0,foldClock:0};
}
function buildBody(P,old=[]){return {torso:{width:P.chestWidth,depth:P.chestDepth,height:P.torso,shoulder:P.shoulder,heightM:P.height,massKg:P.mass,under:P.under},tissues:[makeTissue(P,-1,old[0]),makeTissue(P,1,old[1])]}}
function gradient(p,a,b,c,d,g){a*=3;b*=3;c*=3;d*=3;let ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],wx=p[d]-p[a],wy=p[d+1]-p[a+1],wz=p[d+2]-p[a+2];cross(vx,vy,vz,wx,wy,wz,g,3);cross(wx,wy,wz,ux,uy,uz,g,6);cross(ux,uy,uz,vx,vy,vz,g,9);for(let i=3;i<12;i++)g[i]/=6;for(let i=0;i<3;i++)g[i]=-g[i+3]-g[i+6]-g[i+9];}
function measure(B){let vol=0,min=Infinity;for(let k=0;k<B.vols.length;k++){const i=k*4,v=V(B.p,B.ts[i],B.ts[i+1],B.ts[i+2],B.ts[i+3]);vol+=v;min=Math.min(min,v/B.vols[k]);}let ek=0,es=0,strain=0;B.strain.fill(0);for(let i=0;i<B.N;i++)ek+=.5*B.mass[i]*(B.v[i*3]**2+B.v[i*3+1]**2+B.v[i*3+2]**2);for(const e of B.edges){const i=e.a*3,j=e.b*3,l=Math.hypot(B.p[i]-B.p[j],B.p[i+1]-B.p[j+1],B.p[i+2]-B.p[j+2]),q=Math.abs(l/e.L-1);strain=Math.max(strain,q);B.strain[e.a]=Math.max(B.strain[e.a],q);B.strain[e.b]=Math.max(B.strain[e.b],q);es+=.5*e.k*(l-e.L)**2;}return {vol,min,ek,es,strain,ed:B.dissipated,force:B.anchorForce}}

function closest(p,a,b,c,x,y,z,out){
 const ax=p[a*3],ay=p[a*3+1],az=p[a*3+2],ux=p[b*3]-ax,uy=p[b*3+1]-ay,uz=p[b*3+2]-az,vx=p[c*3]-ax,vy=p[c*3+1]-ay,vz=p[c*3+2]-az,wx=x-ax,wy=y-ay,wz=z-az;
 const d00=ux*ux+uy*uy+uz*uz,d01=ux*vx+uy*vy+uz*vz,d11=vx*vx+vy*vy+vz*vz,d20=wx*ux+wy*uy+wz*uz,d21=wx*vx+wy*vy+wz*vz,den=d00*d11-d01*d01;
 let best=Infinity,bu=0,bv=0;
 function trial(u,v){const dx=ax+u*ux+v*vx-x,dy=ay+u*uy+v*vy-y,dz=az+u*uz+v*vz-z,d=dx*dx+dy*dy+dz*dz;if(d<best){best=d;bu=u;bv=v;}}
 if(den>1e-20){const u=(d11*d20-d01*d21)/den,v=(d00*d21-d01*d20)/den;if(u>=0&&v>=0&&u+v<=1)trial(u,v);}
 trial(clamp(d20/Math.max(1e-20,d00),0,1),0);trial(0,clamp(d21/Math.max(1e-20,d11),0,1));const t=clamp((d21-d20+d00-d01)/Math.max(1e-20,d00+d11-2*d01),0,1);trial(1-t,t);
 out[0]=ax+bu*ux+bv*vx;out[1]=ay+bu*uy+bv*vy;out[2]=az+bu*uz+bv*vz;out[3]=1-bu-bv;out[4]=bu;out[5]=bv;return best;
}
function foldContact(B,P){
 if(!P.foldCollision||P.quality==='low')return;
 const side=B.side<0?'L':'R';if(P['ptosis'+side]<1&&P['volume'+side]<750)return;
 const {p,r,faces,inv,fixed}=B,cell=.012,thick=.0025,hash=new Map(),tmp=new Float64Array(6),ref=new Float64Array(6);let work=0,hits=0;
 const key=(x,y,z)=>x+','+y+','+z;
 for(let j=0;j<faces.length;j+=3){const a=faces[j],b=faces[j+1],c=faces[j+2];if(fixed[a]&&fixed[b]&&fixed[c])continue;if((r[a*3+1]+r[b*3+1]+r[c*3+1])/3>B.mount+.012)continue;
 const x0=Math.floor((Math.min(p[a*3],p[b*3],p[c*3])-thick)/cell),x1=Math.floor((Math.max(p[a*3],p[b*3],p[c*3])+thick)/cell),y0=Math.floor((Math.min(p[a*3+1],p[b*3+1],p[c*3+1])-thick)/cell),y1=Math.floor((Math.max(p[a*3+1],p[b*3+1],p[c*3+1])+thick)/cell),z0=Math.floor((Math.min(p[a*3+2],p[b*3+2],p[c*3+2])-thick)/cell),z1=Math.floor((Math.max(p[a*3+2],p[b*3+2],p[c*3+2])+thick)/cell);
 if((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>512)continue;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){const k=key(x,y,z);let arr=hash.get(k);if(!arr)hash.set(k,arr=[]);arr.push(j);}
 }
 for(const i of B.surface){if(!inv[i]||r[i*3+1]>B.mount+.015)continue;const j=i*3,arr=hash.get(key(Math.floor(p[j]/cell),Math.floor(p[j+1]/cell),Math.floor(p[j+2]/cell)));if(!arr)continue;
 for(const fi of arr){if(++work>12000){B.foldHits+=hits;return;}const a=faces[fi],b=faces[fi+1],c=faces[fi+2];if(i===a||i===b||i===c)continue;const d=closest(p,a,b,c,p[j],p[j+1],p[j+2],tmp);if(d>=thick*thick)continue;
 if(closest(r,a,b,c,r[j],r[j+1],r[j+2],ref)<.009**2)continue;
 const len=Math.sqrt(d);if(len<1e-8)continue;const ids=[a,b,c],nx=(p[j]-tmp[0])/len,ny=(p[j+1]-tmp[1])/len,nz=(p[j+2]-tmp[2])/len;
 let den=inv[i];for(let q=0;q<3;q++)den+=inv[ids[q]]*tmp[q+3]**2;if(den<=0)continue;const dl=(thick-len)*.85/den;p[j]+=nx*dl*inv[i];p[j+1]+=ny*dl*inv[i];p[j+2]+=nz*dl*inv[i];for(let q=0;q<3;q++){const k=ids[q]*3,w=inv[ids[q]]*tmp[q+3]*dl;p[k]-=nx*w;p[k+1]-=ny*w;p[k+2]-=nz*w;}hits++;
 }
 }B.foldHits+=hits;
}

function step(B,P,h,g,base,grabs){
 const {p,r,v,prev,inv,ts,vols,tmp}=B;prev.set(p);B.anchorForce=0;
 const damping=(P.gravity==="water"?15:1)*(1.2+B.age*1.5+P.g1+P.g2),decay=Math.exp(-damping*h);
 for(let i=0;i<B.N;i++){let j=i*3;if(!inv[i]){for(let k=0;k<3;k++)p[j+k]=r[j+k]+base[k];continue;}const old=v[j]**2+v[j+1]**2+v[j+2]**2;for(let k=0;k<3;k++){v[j+k]=(v[j+k]+g[k]*h)*decay;p[j+k]+=v[j+k]*h;}B.dissipated+=Math.max(0,.5*B.mass[i]*old*(1-decay*decay));}
 for(const e of B.edges){e.lambda=0;const i=e.a*3,j=e.b*3,l=Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2]),d=l-e.L;e.q1+=(d-e.q1)*(1-Math.exp(-h/P.tau1));e.q2+=(d-e.q2)*(1-Math.exp(-h/P.tau2));}
 B.lamV.fill(0);let glambda=0;
 for(let it=0;it<P.iterations;it++){
  for(const e of B.edges){const a=e.a,b=e.b,i=a*3,j=b*3,x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2],l=Math.hypot(x,y,z);if(l<1e-9)continue;const s=l/e.L-1,k=e.k*(e.skin?1+P.stiffA*s*s+P.stiffB*s**4:1),alpha=1/(k*h*h),C=l-e.L-P.g1*e.q1-P.g2*e.q2,dl=(-C-alpha*e.lambda)/(inv[a]+inv[b]+alpha);e.lambda+=dl;const f=dl/l;p[i]+=inv[a]*f*x;p[i+1]+=inv[a]*f*y;p[i+2]+=inv[a]*f*z;p[j]-=inv[b]*f*x;p[j+1]-=inv[b]*f*y;p[j+2]-=inv[b]*f*z;if(it===P.iterations-1&&(!inv[a]||!inv[b]))B.anchorForce+=Math.abs(e.lambda)/(h*h);}
  B.grad.fill(0);let volume=0;
  for(let k=0;k<vols.length;k++){const i=k*4,a=ts[i],b=ts[i+1],c=ts[i+2],d=ts[i+3],vol=V(p,a,b,c,d),ref=vols[k];gradient(p,a,b,c,d,tmp);const ids=[a,b,c,d];let denom=0;
   // Actual signed volume constraint; stiffer correction for inverted tetrahedra.
   const alpha=(vol<0?1e-4:1)*ref/(Math.max(1000,P.bulk*1000)*h*h);
   for(let q=0;q<4;q++){const j=3*q;denom+=inv[ids[q]]*(tmp[j]**2+tmp[j+1]**2+tmp[j+2]**2);}
   const dl=(-(vol-ref)-alpha*B.lamV[k])/(denom+alpha+1e-20);B.lamV[k]+=dl;
   for(let q=0;q<4;q++){const j=3*q,u=ids[q]*3;for(let d0=0;d0<3;d0++){p[u+d0]+=clamp(inv[ids[q]]*dl*tmp[j+d0],-.012,.012);B.grad[u+d0]+=tmp[j+d0];}}
   volume+=vol;
  }
  if(P.globalVolume){let den=0;for(let i=0;i<B.N;i++){const j=i*3;den+=inv[i]*(B.grad[j]**2+B.grad[j+1]**2+B.grad[j+2]**2);}const alpha=B.restVol/(500000*h*h),dl=(-(volume-B.restVol)-alpha*glambda)/(den+alpha+1e-20);glambda+=dl;for(let i=0;i<B.N;i++)for(let k=0;k<3;k++)p[i*3+k]+=clamp(inv[i]*dl*B.grad[i*3+k],-.004,.004);}
  for(let i=0;i<B.N;i++){if(!inv[i])continue;const j=i*3,anchor=Math.exp(-Math.max(0,(r[j+2]-B.z0))/.035),f=clamp(anchor*.035/B.coop/P.iterations,0,.2);for(let k=0;k<3;k++)p[j+k]+=(r[j+k]+base[k]-p[j+k])*f;
   p[j+2]=Math.max(p[j+2],B.z0+base[2]+.0005);const x0=base[0];p[j]=B.side<0?Math.min(p[j],x0-.001):Math.max(p[j],x0+.001);
   if(P.support!=="none"){const sf=P.supportLevel*(P.support==="sport"?.16:.06)/P.iterations;for(let k=0;k<3;k++)p[j+k]+=(r[j+k]+base[k]-p[j+k])*sf;if(P.support==="push")p[j+1]+=.0006*P.supportLevel/P.iterations;}
  }
  for(const grab of grabs){if(grab.B!==B)continue;for(let i=0;i<B.N;i++){if(!inv[i])continue;const j=i*3,dx=r[j]-r[grab.i*3],dy=r[j+1]-r[grab.i*3+1],dz=r[j+2]-r[grab.i*3+2],w=Math.exp(-(dx*dx+dy*dy+dz*dz)/.0012)*.24;for(let k=0;k<3;k++)p[j+k]+=clamp((grab.target[k]+r[j+k]-r[grab.i*3+k]-p[j+k])*w,-.007,.007);}}
 }
 if((B.foldClock++%3)===0)foldContact(B,P);
 // A unilateral signed-volume barrier. After the ordinary solver, repair severely compressed elements.
 for(let it=0;it<4;it++){let count=0;for(let k=0;k<vols.length;k++){const j=k*4,a=ts[j],b=ts[j+1],c=ts[j+2],d=ts[j+3],limit=vols[k]*.12,vol=V(p,a,b,c,d);if(vol>=limit)continue;count++;gradient(p,a,b,c,d,tmp);const ids=[a,b,c,d];let den=0;for(let q=0;q<4;q++){const z=q*3;den+=inv[ids[q]]*(tmp[z]**2+tmp[z+1]**2+tmp[z+2]**2);}if(den<1e-22)continue;const dl=(limit-vol)/den;for(let q=0;q<4;q++){const z=q*3,u=ids[q]*3;for(let axis=0;axis<3;axis++)p[u+axis]+=clamp(inv[ids[q]]*dl*tmp[z+axis],-.004,.004);}}B.inversionCorrections+=count;if(!count)break;}
 // If the local barrier cannot restore orientation, line-search toward the last valid configuration.
 function valid(){for(let k=0;k<vols.length;k++){const j=k*4;if(!(V(p,ts[j],ts[j+1],ts[j+2],ts[j+3])>=vols[k]*.015))return false;}return true;}
 if(!valid()){B.backtracks++;for(let trial=0;trial<8&&!valid();trial++){for(let i=0;i<p.length;i++)p[i]=(p[i]+prev[i])*.5;}if(!valid())p.set(prev);}
 for(let i=0;i<B.N;i++)for(let k=0;k<3;k++){const j=i*3+k;if(!Number.isFinite(p[j])||Math.abs(p[j]-r[j])>.45){p[j]=r[j]+base[k];v[j]=0;}else v[j]=inv[i]?clamp((p[j]-prev[j])/h,-4,4):0;}
}
return {defaults,mulberry32,buildBody,step,measure,V,clamp};

})();

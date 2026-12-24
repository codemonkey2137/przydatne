/* Educational thermal/physiology module: lumped graph finite-volume approximation. */
export const Physio=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const defaults={nacEnabled:true,nacHeight:6,nacDiameter:12,areolaDiameter:38,ductCount:17,montgomery:12,circ:.18,rad:.15,elongation:.45,tauOn:8,tauOff:50,threshold:.4,sigmoidGain:8,ks:1,tonus:.05,stress:0,afferent:1,autonomic:1,inversion:0,nerve:4,thermalCase:'A',perfusion:.004,ambient:25,humidity:50,airflow:0,convection:6,wet:false,clothing:'none',no:0,thermalMap:false,sensationMap:false,anatomy:false,section:false,sectionPos:0,thermalSpeed:1,ita:35,melanin:.35,hemoglobin:.35,undertone:0,carotene:.12,tan:0,pigment:-.12,pores:.3,freckles:.1,stretchMarks:.1,weightCycles:0,births:0,cycleDay:14,cooper:1,skinFactor:1,plasticity:0,typicality:.75,profileName:'Profil 1'};
function state(B,P){const a=B.apex*3,rad=P.areolaDiameter*.0005,T=new Float64Array(B.N),C=new Float64Array(B.N),area=new Float64Array(B.N),w=new Float64Array(B.N),surf=new Set(B.surface);
 for(let i=0;i<B.N;i++){const j=i*3,d=Math.hypot(B.r[j]-B.r[a],B.r[j+1]-B.r[a+1],B.r[j+2]-B.r[a+2]);w[i]=Math.exp(-d*d/(rad*rad));T[i]=surf.has(i)?34+.6*w[i]:36;C[i]=Math.max(.00001,B.mass[i]*3600);}
 const surfaceT=34.6+(P.thermalCase==='B'?.4:-1);T[B.apex]=34.6;
 for(let j=0;j<B.faces.length;j+=3){const a=B.faces[j],b=B.faces[j+1],c=B.faces[j+2];if(B.fixed[a]&&B.fixed[b]&&B.fixed[c])continue;const p=B.r,x=a*3,y=b*3,z=c*3,ux=p[y]-p[x],uy=p[y+1]-p[x+1],uz=p[y+2]-p[x+2],vx=p[z]-p[x],vy=p[z+1]-p[x+1],vz=p[z+2]-p[x+2],ar=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/6;area[a]+=ar;area[b]+=ar;area[c]+=ar;}
 const edges=B.edges.map(e=>({a:e.a,b:e.b,G:.29*e.vol/(e.L*e.L),L:e.L,k:e.k,w:(w[e.a]+w[e.b])*.5}));
 return {T,C,area,w,edges,e:0,S:0,O:0,perf:P.perfusion,cold:0,touch:0,nac:surfaceT,surfaceT,surfaceArea:Math.PI*rad*rad,surfaceCap:Math.PI*rad*rad*.0015*1000*3600,breast:34,heatTime:0};}
function update(B,q,P,dt,touch=0,pump=0){
 const {T,C,area,edges,w}=q; q.touch=clamp(touch,0,1)*P.afferent;
 q.cold=clamp((31-q.surfaceT)/6,0,1);q.S=clamp(P.tonus+P.stress*.65+q.cold*.85*P.autonomic+q.touch*.6,0,1);
 const thr=clamp(P.threshold+(P.age-30)*.0015+((B.side||1)*.012),.1,.9);
 const target=1/(1+Math.exp(-P.sigmoidGain*(q.S-thr))),tau=target>q.e?P.tauOn:P.tauOff;
 q.e=target+(q.e-target)*Math.exp(-dt/tau);
 q.O=P.lactation>0?clamp(q.O*Math.exp(-dt/2400)+pump*.05,0,1):0;
 q.perf=P.perfusion*clamp(1-.8*q.S+2*q.O+P.no, .2,3);
 const ins={none:0,shirt:.04,sweater:.12,sport:.07}[P.clothing]||0,h=1/(1/(P.convection+4*Math.pow(P.airflow,.6)+5.5)+ins),Tamb=P.ambient;
 // Pairwise exact conductive exchange conserves C*T in an insulated graph.
 for(const edge of edges){const a=edge.a,b=edge.b,ca=C[a],cb=C[b],f=1-Math.exp(-edge.G*(1/ca+1/cb)*dt),heat=(T[b]-T[a])*f/(1/ca+1/cb);T[a]+=heat/ca;T[b]-=heat/cb;}
 let sum=0,n=0;
 for(let i=0;i<B.N;i++){const k=q.perf*(.35+.65*w[i]),loss=h*area[i]/C[i],evap=P.wet?area[i]*(1-P.humidity/100)*40/C[i]:0;
 const rate=k+loss,eq=rate?(37*k+Tamb*loss-evap)/rate:T[i];T[i]=clamp(eq+(T[i]-eq)*Math.exp(-rate*dt),-5,45);if(area[i]>0){sum+=T[i];n++}}
 // Separate thin surface control volume for NAC; paired exchange with underlying apex node.
 const i=B.apex,ca=q.surfaceCap,cb=C[i],G=.2*q.surfaceArea/.005,exchange=(T[i]-q.surfaceT)*(1-Math.exp(-G*(1/ca+1/cb)*dt))/(1/ca+1/cb);
 q.surfaceT+=exchange/ca;T[i]-=exchange/cb;
 const loss=h*q.surfaceArea/ca,k=q.perf,evap=P.wet?q.surfaceArea*(1-P.humidity/100)*40/ca:0,rate=k+loss,eq=(37*k+Tamb*loss-evap)/rate;
 q.surfaceT=clamp(eq+(q.surfaceT-eq)*Math.exp(-rate*dt),-5,45);
 q.nac=q.surfaceT;q.breast=sum/Math.max(1,n);q.heatTime+=dt;
 // Local active-rest-length proxy. NOT a full multiplicative active deformation gradient.
 for(let i=0;i<B.edges.length;i++){const e=B.edges[i],ref=edges[i],active=P.nacEnabled?q.e*ref.w:0;e.L=ref.L*(1-(P.circ+P.rad)*.5*active);e.k=ref.k*(1+P.ks*active);}
 return q;
}
function labColor(P){const mel=clamp(P.melanin*.65+(75-P.ita)/125*.35+P.tan*.18,0,1),hb=P.hemoglobin;const rgb=[Math.exp(-(.75*mel+.23*hb)),Math.exp(-(1.45*mel+.5*hb)),Math.exp(-(2.15*mel+.38*hb+P.carotene*.25))];return rgb.map((v,i)=>clamp(v*(i===0?1:i===1?1-P.undertone*.04:1-P.undertone*.1),.01,.98));}
function sampleProfile(P,random){const norm=()=>Math.sqrt(-2*Math.log(Math.max(1e-8,random())))*Math.cos(2*Math.PI*random()),z=norm(),b=norm(),a=norm(),f=norm(),p={...P,locks:{...P.locks}},scale=1.6-.9*P.typicality;
 const age=clamp(43+15*z*scale,18,80),bmi=clamp(25+5*b*scale,17,43),v=clamp(500+230*(.55*b+.835*f)*scale,100,2000);
 const vals={age,height:clamp(1.67+.08*norm()*scale,1.45,2),volumeL:Math.round(v),volumeR:Math.round(clamp(v*(1+.12*norm()),100,2000)),ptosisL:Math.round(clamp(1.1+.65*z+.35*f+.45*a,0,3)),under:clamp(.83+.10*b*scale,.60,1.30),skinFactor:clamp(1-.22*z+.1*norm(),.35,1.5),cooper:clamp(2+1.15*z+.5*a,1,6),fat:clamp(.6+.13*b+.08*z,.1,.9),ita:clamp(24+30*norm()*scale,-50,75),births:Math.round(clamp(1+.7*z+.8*norm(),0,5))};vals.mass=clamp(bmi*vals.height**2,40,140);vals.ptosisR=vals.ptosisL;vals.gland=clamp(.97-vals.fat,.02,.9);vals.plasticity=clamp(.08*vals.births+.08*a,0,1);for(const [k,v] of Object.entries(vals))if(!p.locks[k])p[k]=v;p.linked=false;return p;}
function tests(){let T=5,other=35,c=3,d=4;const start=c*T+d*other;for(let i=0;i<100;i++){const q=(other-T)*(1-Math.exp(-.3*(1/c+1/d)*.05))/(1/c+1/d);T+=q/c;other-=q/d;}let e=0;for(let i=0;i<200;i++)e=1+(e-1)*Math.exp(-.05/8);return {energyError:Math.abs((c*T+d*other)/start-1)*100,responseError:Math.abs(e-(1-Math.exp(-10/8)))*100};}
return {defaults,state,update,labColor,sampleProfile,tests};
})();

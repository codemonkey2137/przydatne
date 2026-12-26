import * as T from 'three';

export function refineData(input,faces,sizes,posIndex,nacIndex,passes=4){
 const a=input.map(x=>Array.from(x)),p=a[posIndex],n=a[nacIndex];
 let f=Array.from(faces),count=p.length/3,centers=[null,null],scores=[-Infinity,-Infinity];
 for(let i=0;i<count;i++){
  const side=p[i*3]<0?0:1;
  if(n[i]>scores[side]){scores[side]=n[i];centers[side]=p.slice(i*3,i*3+3)}
 }
 if(!centers.every(Boolean))return {arrays:a,index:f,count,refined:0};
 const start=count;
 for(let pass=0;pass<passes;pass++){
  const mids=new Map(),edges=new Set(),out=[],key=(u,v)=>Math.min(u,v)*4294967296+Math.max(u,v);
  // A single shared edge registry ensures adjacent triangles use identical midpoints.
  function mark(u,v){
   const k=key(u,v);if(edges.has(k))return;
   const i=u*3,j=v*3,x=(p[i]+p[j])*.5,y=(p[i+1]+p[j+1])*.5,z=(p[i+2]+p[j+2])*.5,c=centers[x<0?0:1];
   const r=Math.hypot(x-c[0],y-c[1]);
   if(r>.034||z<c[2]-.040)return;
   const maxEdge=r<.012?.00055:r<.024?.00105:.0019;
   if(Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2])>maxEdge)edges.add(k);
  }
  for(let i=0;i<f.length;i+=3){mark(f[i],f[i+1]);mark(f[i+1],f[i+2]);mark(f[i+2],f[i])}
  if(!edges.size||count+edges.size>75000)break;
  function mid(u,v){
   const k=key(u,v);if(!edges.has(k))return -1;
   if(mids.has(k))return mids.get(k);
   const id=count++;mids.set(k,id);
   for(let j=0;j<a.length;j++){const vtx=a[j],s=sizes[j];for(let q=0;q<s;q++)vtx.push((vtx[u*s+q]+vtx[v*s+q])*.5)}
   return id;
  }
  for(let i=0;i<f.length;i+=3){
   const u=f[i],v=f[i+1],w=f[i+2],x=mid(u,v),y=mid(v,w),z=mid(w,u),m=(x>=0?1:0)|(y>=0?2:0)|(z>=0?4:0);
   switch(m){
    case 0:out.push(u,v,w);break;
    case 1:out.push(u,x,w,x,v,w);break;
    case 2:out.push(u,v,y,u,y,w);break;
    case 3:out.push(u,x,w,x,y,w,x,v,y);break;
    case 4:out.push(u,v,z,z,v,w);break;
    case 5:out.push(u,x,z,x,v,w,x,w,z);break;
    case 6:out.push(u,v,y,u,y,z,z,y,w);break;
    case 7:out.push(u,x,z,x,v,y,z,y,w,x,y,z);break;
   }
  }
  f=out;
 }
 return {arrays:a,index:f,count,refined:count-start};
}
export function refineAnatomy(geo){
 const attr=Object.entries(geo.attributes).filter(([k])=>['position','normal','uv','_motion','_nac','_MOTION','_NAC'].includes(k));
 const pos=attr.findIndex(([k])=>k==='position'),nac=attr.findIndex(([k])=>k.toLowerCase()==='_nac');
 if(pos<0||nac<0||!geo.index)return geo;
 const morph=geo.morphAttributes.position||[],all=[...attr.map(x=>x[1]),...morph];
 const data=refineData(all.map(x=>x.array),geo.index.array,all.map(x=>x.itemSize),pos,nac);
 const out=new T.BufferGeometry();
 for(let i=0;i<attr.length;i++)out.setAttribute(attr[i][0],new T.Float32BufferAttribute(data.arrays[i],all[i].itemSize));
 out.morphAttributes.position=morph.map((_,i)=>new T.Float32BufferAttribute(data.arrays[attr.length+i],3));
 out.morphTargetsRelative=geo.morphTargetsRelative;
 out.setIndex(data.index);out.computeVertexNormals();out.computeBoundingSphere();
 out.userData.refinedVertices=data.refined;geo.dispose();return out;
}
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
export function surfaceRelief(r,theta,nipple,areola,n,w,side,amount){
 const k=Number.isFinite(amount)?Math.max(0,Math.min(2,amount)):0;
 if(k===0||w<.001||r>areola*1.1)return 0;
 const a=r/Math.max(.003,nipple),b=r/Math.max(.008,areola),ph=side?0.65:-.48;
 // Illustrative surface folds, not a reconstruction of individual anatomy.
 const env=smooth(.12,.43,a)*(1-smooth(1.06,1.62,a))*n;
 const phase=7*theta+.72*Math.sin(3*theta+ph)+1.7*a+.32*Math.sin(5*theta-a*2);
 const valley=Math.pow(.5+.5*Math.cos(phase),5);
 const shoulders=Math.pow(.5+.5*Math.cos(phase+Math.PI),2);
 const fine=-.00043*valley+.00011*shoulders;
 const ring=smooth(.22,.4,b)*(1-smooth(.83,1.03,b))*w;
 const radial=.00012*Math.sin(17*theta+7*b+Math.sin(4*theta+ph))*ring;
 return k*(fine*env+radial);
}

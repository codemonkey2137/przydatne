/* NatuPy MIT engine, original files vendored. Worker only orchestrates the model. */
importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
let runtime;
const pinned='534d8fec3f7889a4628ad308ebef43e2917c99d5';
const files=['__init__.py','model.py','drive.py'];
async function get(url){let r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status+' '+url);return await r.text()}
async function init(){
 if(runtime)return runtime;
 const py=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});
 py.FS.mkdir('/natupy');py.FS.mkdir('/natupy/data');
 for(const f of files)py.FS.writeFile('/natupy/'+f,await get(new URL('natupy/'+f,location.href)));
 py.runPython("import sys; sys.path.insert(0,'/'); import natupy, math, json");
 runtime=py;return py;
}
onmessage=async({data})=>{
 try{
  postMessage({type:'state',msg:'Ładowanie oryginalnego kodu Python i współczynników…'});
  let py=await init();let {volume,condition,softness,damping,mode,amplitude,frequency}=data;
  if(![100,200,300,400,534.21,635.07,743.54,859.93,984.55].includes(volume)||!['none','bra','sports','bikini'].includes(condition))throw Error('Nieobsługiwany wariant');
  const file=volume+'_'+condition+'.json', vpath='/natupy/data/'+file;
  if(!py.FS.analyzePath(vpath).exists){let url=(file==='400_bra.json')?new URL('natupy/data/'+file,location.href):'https://raw.githubusercontent.com/mino-minomushi/NatuPy/'+pinned+'/src/natupy/data/'+file;py.FS.writeFile(vpath,await get(url));}
  py.globals.set('params_json',JSON.stringify(data));
  postMessage({type:'state',msg:'Obliczenia SwayModel – 360 klatek, 60 FPS…'});
  const out=py.runPython(`
p=json.loads(params_json)
m=natupy.SwayModel(p["volume"],p["condition"],adult=True,softness=p["softness"],damping=p["damping"])
frames=[]
for i in range(360):
 t=i/60
 phase=2*math.pi*p["frequency"]*t
 a=p["amplitude"]
 if p["mode"]=="rest": d=natupy.AT_REST; arm=0.
 elif p["mode"]=="impulse":
  pulse=a*math.exp(-((t-.8)/.12)**2)
  d=(0.,-natupy.GRAVITY+pulse,0.,0.,0.,0.,0.,0.,0.); arm=0.
 elif p["mode"]=="turn":
  w=a*.2*math.sin(phase)
  d=(0.,-natupy.GRAVITY,0.,0.,w,0.,0.,a*.2*2*math.pi*p["frequency"]*math.cos(phase),0.); arm=0.
 else:
  d=(.2*a*math.sin(phase*.5),-natupy.GRAVITY+a*math.cos(phase),.15*a*math.sin(phase),0.,0.,0.,0.,0.,0.)
  arm=.25*math.sin(phase*.5)
 disp=m.step(1/60,d,arm)
 frames.append([list(disp[k]) for k in natupy.POINTS])
json.dumps({"points":list(natupy.POINTS),"rest":m.rest,"frames":frames,"version":natupy.__version__})
`);
  postMessage({type:'result',data:JSON.parse(out)});
 }catch(e){postMessage({type:'error',msg:String(e)})}
};
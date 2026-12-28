import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createCanvas,loadImage} from '@napi-rs/canvas';
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()));
globalThis.document={createElement:n=>{if(n==='canvas')return createCanvas(32,32);throw Error(n)}};
globalThis.ProgressEvent=class ProgressEvent {constructor(type,props){Object.assign(this,props);this.type=type}};
const html=fs.readFileSync('import-1.2.html','utf8');
const src=html.slice(html.indexOf('const cap='),html.indexOf('async function ingest('));
const code=src.slice(0,src.indexOf('async function parseZip'))+src.slice(src.indexOf('function texturePixels'));
const convert=new Function('T',code+';return convert;')(T);
const slugs=['025-pikachu','006-charizard','009-blastoise','003-venusaur','094-gengar','095-onix'];
const data=[];
for(const slug of slugs){
 const page='https://www.nostalgia64.com/assets/pokemon-stadium-2/models/'+slug+'/';
 const res=await fetch(page); if(!res.ok)throw Error(page+' '+res.status);
 const content=await res.text();
 const urls=[...new Set(content.match(/https?:[^"'<>\s]+\.glb/g)||[])];
 const url=urls.find(x=>x.includes(slug));if(!url)throw Error('Missing model '+slug);
 const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const buf=await r.arrayBuffer();
 const g=await new GLTFLoader().parseAsync(buf,'');
 const model=convert(g);data.push(model);
 console.log(slug,url,JSON.stringify({bytes:model.bytes.length,verts:model.verts,tri:model.tri,tex:model.tex,clips:model.clips}));
}
const tpl=Buffer.from(html.match(/id="rom-template" type="application\/octet-stream">([A-Za-z0-9+/=]+)</)[1],'base64');
const base=65536,align=n=>(n+3)&~3;let end=base+32;const off=[];
for(const m of data){off.push(end-base);end=align(end+m.bytes.length)}
let size=1;while(size<end)size*=2;if(size>32*1024*1024)throw Error('too big');
const out=Buffer.alloc(size,255);tpl.copy(out);out.writeUInt32LE(0x324d5453,base);out.writeUInt32LE(6,base+4);
data.forEach((m,i)=>{out.writeUInt32LE(off[i],base+8+i*4);Buffer.from(m.bytes).copy(out,base+off[i])});
fs.writeFileSync('Pokemon_Stadium_Advance_PL_1.2.gba',out);console.log('ROM',size,'header',out[0xb2],'checksum',out[0xbd]);

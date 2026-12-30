import * as THREE from './three.module.min.js';
import {gif} from './gif.js?v=1.1';

function context(width,height,read = false) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d',{alpha:false,willReadFrequently:read});
  if (!ctx) throw Error('Brak obsługi obrazu 2D.');
  return ctx;
}
function caption(ctx, size, i, name, side, custom) {
  const x = i * size, color = side ? '#cefb79' : '#91ddef';
  ctx.save();
  ctx.translate(x,0);
  ctx.scale(size / 320, size / 320);
  const fade = ctx.createLinearGradient(0,0,0,47);
  fade.addColorStop(0,'#101417');
  fade.addColorStop(.58,'#101417f8');
  fade.addColorStop(1,'#10141700');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,320,47);
  ctx.fillStyle = color;
  ctx.fillRect(12,9,21,21);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#101417';
  ctx.fillText('AB'[side],22.5,20);
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#f0f4f6';
  ctx.fillText(name,41,20,260);
  if (custom) {
    ctx.fillStyle = '#101417ef';
    ctx.fillRect(0,298,320,22);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(custom,10,310,300);
  }
  ctx.restore();
  if (i) {
    ctx.fillStyle = '#394249';
    ctx.fillRect(x,0,1,size);
  }
}

export async function renderGif({renderer, views, side, phase, seconds, draw, progress, signal, custom}) {
  const width = side * views.length;
  const ticks = Math.round(seconds * 100);
  const count = Math.min(180, Math.max(Math.min(18,Math.floor(ticks/2)), Math.round(ticks/4)));
  const ctx = context(width,side,true), pane = context(side,side);
  const rgba = pane.createImageData(side,side);
  const pixels = new Uint8Array(rgba.data.buffer);
  const encoder = gif(width,side);
  const target = new THREE.WebGLRenderTarget(side,side,{
    samples:Math.min(4,renderer.capabilities.maxSamples),
    colorSpace:THREE.SRGBColorSpace, depthBuffer:true, stencilBuffer:false
  });
  const oldColor = renderer.getClearColor(new THREE.Color()), oldAlpha = renderer.getClearAlpha();
  const oldTarget = renderer.getRenderTarget();
  try {
    renderer.setClearColor(0x101417,1);
    progress(0,count);
    for (let frame = 0; frame < count; frame++) {
      await new Promise(resolve => setTimeout(resolve,0));
      if (signal.aborted) throw new DOMException('Anulowano', 'AbortError');
      if (renderer.getContext().isContextLost()) throw Error('Utracono połączenie z WebGL.');
      const time = (phase + frame/count) % 1;
      for (let i = 0; i < views.length; i++) {
        const view = views[i];
        renderer.setRenderTarget(target);
        draw(view.figure,time);
        renderer.readRenderTargetPixels(target,0,0,side,side,pixels);
        pane.putImageData(rgba,0,0);
        ctx.setTransform(1,0,0,-1,i*side,side);
        ctx.drawImage(pane.canvas,0,0);
        ctx.resetTransform();
        caption(ctx,side,i,view.name,view.index,custom);
      }
      renderer.setRenderTarget(oldTarget);
      const delay = Math.round(ticks*(frame+1)/count) - Math.round(ticks*frame/count);
      encoder.add(ctx.getImageData(0,0,width,side).data,delay);
      progress(frame+1,count);
    }
    return encoder.finish();
  } finally {
    renderer.setRenderTarget(oldTarget);
    renderer.setClearColor(oldColor,oldAlpha);
    target.dispose();
  }
}

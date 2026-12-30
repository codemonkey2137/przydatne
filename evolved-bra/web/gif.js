function palette(rgba) {
  const bins = new Map();
  for (let j = 0; j < rgba.length; j += 4) {
    const r = rgba[j], g = rgba[j+1], b = rgba[j+2];
    const id = (r >> 2) * 4096 + (g >> 2) * 64 + (b >> 2);
    let bin = bins.get(id);
    if (!bin) bins.set(id, bin = [0,0,0,0]);
    bin[0] += r; bin[1] += g; bin[2] += b; bin[3]++;
  }
  const points = [...bins.values()];
  for (const p of points) {
    for (let i = 0; i < 3; i++) p[i] /= p[3];
    p[3] = Math.sqrt(p[3]);
  }
  function box(list) {
    const min = [255,255,255], max = [0,0,0];
    let load = 0;
    for (const p of list) {
      load += p[3];
      for (let i = 0; i < 3; ++i) {
        min[i] = Math.min(min[i], p[i]);
        max[i] = Math.max(max[i], p[i]);
      }
    }
    const span = max.map((m,i) => (m - min[i]) * [1,1.2,.95][i]);
    const size = Math.max(...span);
    return {list, axis:span.indexOf(size), load, score:size * Math.sqrt(load)};
  }
  const boxes = [box(points)];
  while (boxes.length < 256) {
    let pick = 0;
    for (let j = 1; j < boxes.length; j++) if (boxes[j].score > boxes[pick].score) pick = j;
    const {list, axis, load, score} = boxes[pick];
    if (!score || list.length < 2) break;
    list.sort((a,b) => a[axis] - b[axis]);
    let cut = 0, sum = 0;
    while (sum < load / 2 && cut < list.length - 1) sum += list[cut++][3];
    boxes[pick] = box(list.slice(0,cut));
    boxes.push(box(list.slice(cut)));
  }
  const rgb = new Uint8Array(768);
  boxes.forEach(({list,load}, i) => {
    for (let k = 0; k < 3; k++) rgb[i*3+k] = Math.round(list.reduce((s,p) => s + p[k] * p[3], 0) / load);
  });
  const cache = new Uint16Array(262144);
  function index(r, g, b) {
    const key = (r >> 2) * 4096 + (g >> 2) * 64 + (b >> 2);
    if (cache[key]) return cache[key] - 1;
    let dist = Infinity, best = 0;
    for (let i = 0; i < boxes.length; i++) {
      const dr = r - rgb[3*i], dg = g - rgb[3*i+1], db = b - rgb[3*i+2];
      const d = 3*dr*dr + 4*dg*dg + 2*db*db;
      if (d < dist) { best = i; dist = d; if (!dist) break; }
    }
    cache[key] = best + 1;
    return best;
  }
  return {rgb,index};
}

function compress(input) {
  const out = new Uint8Array(input.length * 2 + 1024);
  const keys = new Uint32Array(8192), codes = new Uint16Array(8192);
  let length = 0, bits = 0, buffer = 0, size = 9, next = 258;
  function emit(code) {
    buffer |= code << bits;
    bits += size;
    while (bits >= 8) { out[length++] = buffer & 255; bits -= 8; buffer >>>= 8; }
  }
  emit(256);
  let prefix = input[0];
  for (let i = 1; i < input.length; i++) {
    const suffix = input[i], id = 1 + (prefix << 8) + suffix;
    let pos = Math.imul(id, 0x9e3779b1) >>> 19;
    while (keys[pos] && keys[pos] !== id) pos = (pos+1) & 8191;
    if (keys[pos]) {
      prefix = codes[pos];
      continue;
    }
    emit(prefix);
    if (next === 1 << size && size < 12) size++;
    if (next < 4096) {
      keys[pos] = id; codes[pos] = next++;
    } else {
      emit(256); keys.fill(0); size = 9; next = 258;
    }
    prefix = suffix;
  }
  emit(prefix);
  if (next === 1 << size && size < 12) size++;
  emit(257);
  if (bits) out[length++] = buffer & 255;
  const blocks = new Uint8Array(length + Math.ceil(length/255) + 1);
  let j = 0;
  for (let i = 0; i < length; i += 255) {
    const n = Math.min(length-i,255);
    blocks[j++] = n; blocks.set(out.subarray(i,i+n),j); j += n;
  }
  return blocks;
}

export function gif(width, height) {
  const chunks = [], pixels = new Uint8Array(width*height);
  const bytes = (...a) => chunks.push(Uint8Array.from(a));
  const size = [width & 255, width >> 8, height & 255, height >> 8];
  let colors;
  function add(data, delay) {
    if (!colors) {
      colors = palette(data);
      chunks.push('GIF89a');
      bytes(...size, 247, 0, 0);
      chunks.push(colors.rgb);
      bytes(33,255,11);
      chunks.push('NETSCAPE2.0');
      bytes(3,1,0,0,0);
    }
    for (let i = 0, j = 0; i < pixels.length; i++, j += 4) pixels[i] = colors.index(data[j], data[j+1], data[j+2]);
    bytes(33,249,4,4,delay & 255,delay >> 8,0,0,44,0,0,0,0,...size,0,8);
    chunks.push(compress(pixels));
  }
  function finish() {
    bytes(59);
    return new Blob(chunks, {type:'image/gif'});
  }
  return {add,finish};
}

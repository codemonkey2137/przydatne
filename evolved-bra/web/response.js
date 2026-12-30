const tau = 2 * Math.PI;
const limit = (x, a, b) => Math.min(b, Math.max(a, x));
const square = x => x * x;

function impulse(count, period, frequency, loss, stiffness, damping, mass) {
  const kernel = new Float64Array(count);
  const drag = 2 * loss * damping * Math.sqrt(mass * stiffness);
  for (let h = 1; h <= Math.floor(count / 2); ++h) {
    const w = h / (period * frequency);
    const x = 1 - w * w, y = 2 * loss * w;
    const u = stiffness - mass * w * w, v = drag * w;
    const scale = mass / (u * u + v * v);
    const re = scale * (x * u + y * v), im = scale * (y * u - x * v);
    const gain = Math.hypot(re, im);
    const safe = gain > 1.25 ? (1.25 + .45 * Math.tanh((gain - 1.25) / .45)) / gain : 1;
    const factor = (2 * h === count ? 1 : 2) * safe / count;
    for (let j = 0; j < count; ++j) {
      const t = tau * j * h / count;
      kernel[j] += factor * (re * Math.cos(t) - im * Math.sin(t));
    }
  }
  return kernel;
}

export function prepareResponse(info, c, data) {
  const n = c.frames, width = c.nodes * 3, tips = info.tip.map(i => i - info.off);
  const mean = new Float64Array(width), weight = new Float32Array(c.nodes);
  for (let i = 0; i < data.length; i++) mean[i % width] += data[i] / n;
  for (let j = 0; j < c.nodes; j++) {
    let energy = 0;
    const p = j * 3;
    for (let f = 0; f < n; f++) {
      const q = f * width + p;
      energy += square(data[q] - mean[p]) + square(data[q+1] - mean[p+1]) + square(data[q+2] - mean[p+2]);
    }
    weight[j] = Math.sqrt(energy / n);
  }
  const peak = Math.max(1, (weight[tips[0]] + weight[tips[1]]) * .5);
  for (let j = 0; j < weight.length; ++j) {
    const x = Math.min(1, weight[j] / peak);
    weight[j] = x * x * (3 - 2 * x);
  }
  const support = limit(1 - c.sway / 100, .25, 1);
  const freq = info.free.freq / Math.sqrt(support);
  const loss = info.free.zeta / Math.sqrt(support);
  const mix = new Float64Array(n), values = new Float64Array(width);
  let kernel, drop;
  function set({gravity, firmness, damping, mass}) {
    const k = 1 + (firmness - 1) * support;
    kernel = impulse(n, c.period, freq, loss, k, damping, mass);
    const sag = info.drop_mm * .001 * support * (mass * gravity / k - 1);
    drop = .045 * Math.tanh(sag / .045) / info.sc;
  }
  function gravityAt(f) {
    const [,,,x,y,z,w] = c.chest[f];
    return [-2 * (x*y + z*w) * drop, (2 * (x*x + z*z) - 1) * drop, 2 * (x*w - y*z) * drop];
  }
  function sample(a, b, t) {
    for (let f = 0; f < n; f++) {
      mix[f] = kernel[(a+n-f) % n] * (1-t) + kernel[(b+n-f) % n] * t;
    }
    values.set(mean);
    for (let f = 0; f < n; f++) {
      const m = mix[f], start = width * f;
      for (let j = 0; j < width; j++) values[j] += m * data[start+j];
    }
    const p = gravityAt(a), q = gravityAt(b);
    const x = p[0]*(1-t)+q[0]*t, y = p[1]*(1-t)+q[1]*t, z = p[2]*(1-t)+q[2]*t;
    for (let i = 0; i < weight.length; ++i) {
      const j = i*3, w = weight[i];
      values[j] += x*w;
      values[j+1] += y*w;
      values[j+2] += z*w;
    }
    return values;
  }
  function ranges() {
    const g = Array.from({length:n}, (_, f) => gravityAt(f));
    return tips.map(i => [0,1,2].map(axis => {
      let lo = Infinity, hi = -Infinity;
      for (let f = 0; f < n; f++) {
        let v = weight[i] * g[f][axis];
        for (let s = 0; s < n; s++) v += kernel[(f+n-s)%n] * data[s * width + 3*i + axis];
        lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      return (hi - lo) * info.sc * 1000;
    }));
  }
  return {set, sample, ranges};
}

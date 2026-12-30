// export.py が書き出した立体を、2つ並べて動かす
import * as THREE from './three.module.min.js';
import { torso } from './torso.js';
import { prepareResponse } from './response.js?v=1.1';

export const BG = '#101417';
const LO = -.35, SC = .7 / 65535;
export const FABRIC = [
  [.3, '#8fdcf2', '≤ 0,3'], [.9, '#55b7bd', '0,3–0,9'], [1.45, '#a9c95c', '0,9–1,45'],
  [2, '#f0bd45', '1,45–2'], [2.8, '#f58b45', '2–2,8'], [99, '#ff5f4d', '> 2,8'],
];
const color = v => FABRIC.find(f => v <= f[0])[1];

// Share the torso and rest pose across every design.
export function makeFigureClass(info, raw, stand) {
const { nx, ny, off } = info, NS = nx * ny, body = torso(raw, nx, ny);
const grid = [];
for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; grid.push(a, a + 1, a + nx + 1, a + nx); }
const tris = q => { const o = []; for (let e = 0; e < q.length; e += 4) o.push(q[e], q[e + 1], q[e + 2], q[e], q[e + 2], q[e + 3]); return o; };
const edges = q => {
  const seen = new Set(), o = [];
  for (let e = 0; e < q.length; e += 4) for (let k = 0; k < 4; k++) {
    const a = q[e + k], b = q[e + (k + 1) % 4], key = Math.min(a, b) * 1e6 + Math.max(a, b);
    if (!seen.has(key)) { seen.add(key); o.push(a, b); }
  }
  return o;
};
// 計算範囲の端を、見た目のため人の形へ寄せる量
const morph = Float32Array.from(body.shape, (v, i) => v - LO - SC * stand[off * 3 + i]);
const isArm = v => body.move[v * 3] > .5;
const solid = [], joint = [];
for (let i = 0; i < body.quads.length; i += 4) {
  const q = body.quads.slice(i, i + 4);
  if (q.some(isArm)) continue;                               // 振れる腕は線だけ。布の横が見えるように
  if (q.some(v => body.move[v * 3] > .02) && q.some(v => body.tone[v] < .75)) { joint.push(...q); continue; }      // 肩の付け根は、奥を隠すだけの面
  if (q.every(v => body.tone[v] > .6)) solid.push(...q);
}
const skinF = grid.filter((_, i) => { const e = i - i % 4; return [0, 1, 2, 3].some(k => body.show[grid[e + k]] > .02); });

// 走りに合わせた肩・腕・骨盤の動き（見た目だけ）。角度は度、どれも片側の振れ幅
const GAIT = { arm: 34.4, armBack: 12, armOpen: 12, armIn: 6, armLag: 38, girdle: .006, girdleLag: 14, lift: .007, pelYaw: 5, pelRoll: 6.5, pelPitch: 3.1 };
const SWING = { walk: [.5, .5], up: [.4, .8], down: [.35, .7], jog: [.9, 1], run: [1, 1], fast: [1.15, 1.1], quick: [1, 1], jump: [.55, 0], cut: [.8, .8], bend: [.4, .5] };
const rad = Math.PI / 180, JOINT = [.164, .113, 0], LUMBAR = new THREE.Vector3(0, -.30, -.05), ONE = new THREE.Quaternion();
const turn = (x, y, z) => { const v = new THREE.Vector3(x, y, z).multiplyScalar(rad), l = v.length(); return new THREE.Quaternion().setFromAxisAngle(l ? v.divideScalar(l) : v.set(1, 0, 0), l); };
function gait(t, chest, move) {
  const w = 2 * Math.PI * t, m = Math.PI * .265 / .72, [ka, kp] = SWING[move], arm = GAIT.arm * ka;
  if (move === 'jump') { const c = Math.cos(2 * (w - 2 * Math.PI * .136) + .6), a = (arm * c + GAIT.armBack) * rad; return { pel: ONE, side: [-1, 1].map(s => ({ a, b: s * GAIT.armOpen * rad, dy: 0, dz: 0 })) }; }
  const pel = chest.clone().invert().multiply(turn(GAIT.pelPitch * kp * Math.cos(2 * (w - m)), -GAIT.pelYaw * kp * Math.cos(w), GAIT.pelRoll * kp * Math.cos(w - m)));
  return { pel, side: [-1, 1].map(s => {
    const c = -s * Math.cos(w - GAIT.armLag * rad), d = -s * Math.cos(w - GAIT.girdleLag * rad);
    return { a: -(arm * c - GAIT.armBack) * rad, b: s * (GAIT.armOpen - GAIT.armIn * c) * rad, dz: GAIT.girdle * d, dy: GAIT.lift * (1 - c) / 2 };
  }) };
}
const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion();
function posed(out, base, W, g) {
  for (let i = 0; i < base.length; i += 3) {
    let x = base[i], y = base[i + 1], z = base[i + 2];
    const wa = W[i], ws = W[i + 1], wp = W[i + 2];
    if (ws || wa) {
      const s = g.side[x > 0 ? 1 : 0];
      if (wa) {
        let c = Math.cos(s.a * wa), n = Math.sin(s.a * wa), u = y - JOINT[1], v = z - JOINT[2]; y = JOINT[1] + u * c - v * n; z = JOINT[2] + u * n + v * c;
        const j = x > 0 ? JOINT[0] : -JOINT[0]; c = Math.cos(s.b * wa); n = Math.sin(s.b * wa); u = x - j; v = y - JOINT[1]; x = j + u * c - v * n; y = JOINT[1] + u * n + v * c;
      }
      y += s.dy * ws; z += s.dz * ws;
    }
    if (wp) { v3.set(x, y, z).sub(LUMBAR).applyQuaternion(q4.copy(ONE).slerp(g.pel, wp)).add(LUMBAR); x = v3.x; y = v3.y; z = v3.z; }
    out[i] = x; out[i + 1] = y; out[i + 2] = z;
  }
}

const face = o => new THREE.MeshBasicMaterial({ side: 2, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 3000, ...o });
const line = o => new THREE.LineBasicMaterial({ transparent: true, ...o });
const toned = (hex, tone) => { const c = new THREE.Color(hex).toArray(); return new THREE.Float32BufferAttribute(tone.flatMap(t => [...c, t]), 4); };
// 奥行きだけ手前にして描く（画面での位置は変わらない）。布が、体の面に数 mm 入っても欠けないように
const shift = (m, k) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nmvPosition.xyz *= 1. - (${k.toFixed(3)}) / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;`); }; m.customProgramCacheKey = () => String(k); return m; }, nearer = m => shift(m, .035);

return class Figure {
  constructor(c, d) {
    this.c = c; this.d = d;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(BG, 1.10, 2.00);
    this.g = new THREE.Group(); this.scene.add(this.g);
    const attr = n => new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const add = (kind, pos, idx, mat, col) => { const g = new THREE.BufferGeometry().setAttribute('position', pos); g.setIndex(idx); if (col) g.setAttribute('color', col); const o = new kind(g, mat); o.frustumCulled = false; this.g.add(o); return o; };
    this.skin = attr(NS); this.body = attr(body.n);
    add(THREE.Mesh, this.skin, tris(skinF), face({ color: BG }));
    add(THREE.LineSegments, this.skin, edges(skinF), line({ color: '#cfdbe4', opacity: c.quad ? .22 : .55 }));
    add(THREE.Mesh, this.body, tris(solid), face({ color: BG }));
    add(THREE.Mesh, this.body, tris(joint.filter((_, i) => joint.slice(i - i % 4, i - i % 4 + 4).every(v => body.tone[v] > .1))), shift(face({ colorWrite: false }), -.05));
    add(THREE.LineSegments, this.body, body.lines, line({ vertexColors: true, depthWrite: false }), toned('#506069', body.tone));
    if (!c.quad) return;
    this.cloth = attr(c.nodes - NS);
    const next = new Map(c.chain), ends = new Set(c.chain.map(e => e[1]));
    this.straps = c.chain.filter(e => !ends.has(e[0])).map(([v]) => { const p = [v]; while (next.has(p.at(-1))) p.push(next.get(p.at(-1))); return p; });
    this.fit();
    const group = {};
    c.mpa.forEach((v, e) => (group[color(v)] ??= []).push(...c.quad.slice(e * 4, e * 4 + 4).map(i => i - NS)));
    for (const [k, q] of Object.entries(group)) {
      add(THREE.Mesh, this.cloth, tris(q), nearer(face({ color: k, transparent: true, opacity: .5, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
      add(THREE.LineSegments, this.cloth, edges(q), nearer(line({ color: k, opacity: .75 })));
    }
    // 肩の上より後ろのひもは薄く
    const front = [], rear = [];
    for (const p of this.straps) { const y = p.map(v => this.at0(v, 1)), top = y.indexOf(Math.max(...y)); for (let i = 1; i < p.length; i++) (i <= top ? front : rear).push(p[i - 1] - NS, p[i] - NS); }
    add(THREE.LineSegments, this.cloth, rear, nearer(line({ color: color(c.strap_mpa), opacity: .32 })));
    add(THREE.LineSegments, this.cloth, front, nearer(line({ color: color(c.strap_mpa), opacity: .8 })));
  }
  at0(v, k) { return LO + SC * this.d[v * 3 + k]; }
  // 皮膚の見た目の寄せに布もついて行く。背中の布は、見た目の背中の面のすぐ外まで出す
  fit() {
    const { c } = this, n = c.nodes - NS, M = this.shift = new Float32Array(n * 3);
    const cols = c.columns, col = new Map(c.back.map((v, i) => [v - NS, i % cols])), first = c.back[0] - NS, ease = u => { u = Math.min(Math.max(u, 0), 1); return u * u * (3 - 2 * u); };
    for (let v = 0; v < n; v++) {
      const p = [0, 1, 2].map(k => this.at0(v + NS, k)), near = [];
      for (let i = 0; i < NS; i++) {
        const dx = p[0] - this.at0(i, 0), dy = p[1] - this.at0(i, 1), dz = p[2] - this.at0(i, 2);
        const e = dx * dx + dy * dy + dz * dz;
        if (near.length === 4 && e >= near[3][0]) continue;
        let j = near.length;
        while (j > 0 && e < near[j - 1][0]) {
          near[j] = near[j - 1];
          j--;
        }
        near[j] = [e, i];
        if (near.length > 4) near.length = 4;
      }
      let s = 0; for (const [e, i] of near) { const w = 1 / (e + 1e-6); s += w; for (let k = 0; k < 3; k++) M[v * 3 + k] += w * morph[i * 3 + k]; }
      for (let k = 0; k < 3; k++) M[v * 3 + k] /= s;
      const h = Math.hypot(p[0], p[2]), low = .004 * Math.min(Math.max((-.06 - p[1]) / .03, 0), 1);
      M[v * 3] += p[0] / h * low; M[v * 3 + 2] += p[2] / h * low;      // 下の帯が皮膚の線に埋もれないように
      if (v < first) continue;
      const t = Math.atan2(p[0], p[2]), j = col.get(v), u = ease(j === undefined ? (Math.abs(t) - 1.5) / .35 : (Math.min(j, cols - 1 - j) + 1) / 5);
      const o = p[1] < .118 ? Math.max(body.back(p[1], t < 0 ? t + 2 * Math.PI : t) + .004 - h, 0) : 0;
      [p[0] / h, 0, p[2] / h].forEach((e, k) => { M[v * 3 + k] = M[v * 3 + k] * (1 - u) + o * e * u; });
    }
    // 肩ひもは計算した点のまま描き、両端の6点だけ、付いている布の寄せになじませる
    for (const p of this.straps) for (let i = 1, L = p.length - 1; i < L; i++) for (let k = 0; k < 3; k++)
      M[(p[i] - NS) * 3 + k] = M[(p[0] - NS) * 3 + k] * Math.max(1 - i / 6, 0) + M[(p[L] - NS) * 3 + k] * Math.max(1 - (L - i) / 6, 0);
  }
  tune(settings) {
    this.custom = Boolean(settings);
    if (!this.custom) return this.c;
    this.response ??= prepareResponse(info, this.c, this.d);
    this.response.set(settings);
    return {mm:this.response.ranges()};
  }
  at(t, fix, move) {
    const { c, d } = this, N = c.frames, f = (t * N - 1 + N) % N, a = Math.floor(f), w = f - a, b = (a + 1) % N, n = c.nodes * 3;
    const sample = this.custom && this.response.sample(a, b, w);
    const fill = (attr, o, add) => {
      const A = attr.array, p = a * n + o * 3, q = b * n + o * 3;
      if (sample) {
        for (let i = 0; i < A.length; i++) A[i] = LO + SC * sample[o * 3 + i] + add[i];
      } else {
        for (let i = 0; i < A.length; i++) A[i] = LO + SC * (d[p + i] * (1 - w) + d[q + i] * w) + add[i];
      }
      attr.needsUpdate = true;
    };
    fill(this.skin, 0, morph); if (this.cloth) fill(this.cloth, NS, this.shift);
    const P = c.chest[a], Q = c.chest[b], q = new THREE.Quaternion(...P.slice(3)).slerp(new THREE.Quaternion(...Q.slice(3)), w);
    posed(this.body.array, body.base, body.move, gait(t, q, move)); this.body.needsUpdate = true;
    if (fix) { this.g.position.set(0, 0, 0); this.g.quaternion.identity(); } else { this.g.position.set(...[0, 1, 2].map(k => P[k] * (1 - w) + Q[k] * w)); this.g.quaternion.copy(q); }
  }
};
}

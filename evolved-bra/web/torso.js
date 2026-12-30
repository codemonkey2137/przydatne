// 胸のまわりの体（body_shape.py が人体モデルから作った body.json）。計算はせず、胸の皮膚につながる所だけ一緒に動く
export function torso(d, nx, ny) {
  const n = d.pos.length / 3, link = [];                    // link: 計算の網目に乗っている点 [点, 網目の番号4つ, 重み4つ]
  for (let v = 0; v < n; v++) {
    const i = d.uv[v * 2], j = d.uv[v * 2 + 1];
    if (i < 0) continue;
    const a = Math.min(Math.floor(i), nx - 2), c = Math.min(Math.floor(j), ny - 2), p = i - a, q = j - c, k = c * nx + a;
    link.push([v, k, k + 1, k + nx, k + nx + 1, (1 - p) * (1 - q), p * (1 - q), (1 - p) * q, p * q]);
  }
  const { y: ys, t: ts, r: R } = d.back, at = (a, v) => { const f = Math.min(Math.max((v - a[0]) / (a[1] - a[0]), 0), a.length - 1.001), i = Math.floor(f); return [i, f - i]; };
  const back = (y, t) => { const [j, q] = at(ys, y), [i, p] = at(ts, t); return (R[j][i] * (1 - p) + R[j][i + 1] * p) * (1 - q) + (R[j + 1][i] * (1 - p) + R[j + 1][i + 1] * p) * q; };
  return {
    base: Float32Array.from(d.pos), n, link, quads: d.quads, lines: d.lines, tone: d.tone, shape: d.shape, show: d.show, move: d.move, back,
    // 脇の点 l（左）から背中を回って r（右）まで。w = 0〜1
    around(l, r, w) {
      const A = Math.atan2(l[0], l[2]), B = 2 * Math.PI + Math.atan2(r[0], r[2]), t = A + (B - A) * w, y = l[1] * (1 - w) + r[1] * w;
      const e = Math.max(1 - 5 * w, 0), g = Math.max(5 * w - 4, 0);
      const h = back(y, t) + .004 + e * e * (Math.hypot(l[0], l[2]) - back(l[1], A) - .004) + g * g * (Math.hypot(r[0], r[2]) - back(r[1], B) - .004);
      return [h * Math.sin(t), y, h * Math.cos(t)];
    },
    // 背中の表面の奥行き
    behind(x, y) { let t = Math.PI - x / .1; for (let k = 0; k < 6; k++) t = Math.PI - Math.asin(Math.min(Math.max(x / back(y, t), -1), 1)); return (back(y, t) + .003) * Math.cos(t); },
    // 肩ひもの通り道：横位置 x で、鎖骨の下から肩の上を越えて背中へ
    over(x) {
      const [i, p] = at(d.over.x, Math.abs(x)), P = d.over.p;
      return P[i].map((a, k) => { const q = P[i + 1][k], [y, z] = [1, 2].map(m => a[m] * (1 - p) + q[m] * p), L = Math.hypot(y - .08, z + .005); return [x, y + (y - .08) / L * .005, z + (z + .005) / L * .005]; });
    },
  };
}

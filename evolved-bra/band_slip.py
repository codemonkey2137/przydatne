"""下の帯が、走り続けるうちに上へずれていくかを測る：python band_slip.py [周の数]  → results/band_slip.json
胴に対する帯の下の縁の高さ mm。前は胸の下、脇は端、背中は中央。「皮膚に対して」は、はじめに真下にあった皮膚の点との差"""
import json, sys, time
import numpy as np
import model as M, multi
from pathlib import Path
from pick import pick
N = int(sys.argv[1]) if len(sys.argv) > 1 else 30
S, W = pick("sports"), pick("regular")
CASE = [("スポブラ Standard", S["standard"]["g"], None), ("スポブラ Evolved", S["evolved"]["g"], None), ("普通のブラ Evolved", W["evolved"]["g"], None)]
out = {}
for cond in (("normal",), ("sweat",)):
    lab = multi.Scene("11", ["run"], cond, True, "l"); NB = len(lab.X); b = lab.b
    print("条件", multi.COND[cond[0]][0], time.strftime("%T"), flush=True)
    for name, g, mod in CASE:
        if cond[0] == "sweat" and "Standard" in name: continue
        multi.MOD = mod; s, r = lab.dress(g); multi.MOD = None; gm = s.garment
        low = gm.band[:65] if gm.kind != "bra" else np.asarray(gm.band)[:65]
        low = np.asarray(low) + NB; near = s.con[1].numpy()[np.asarray(low) - NB]; skin = b.off + near[:, 1] * M.NX + near[:, 0]
        bk = np.asarray(gm.back["ids"])[0]; mid = int(bk[len(bk) // 2])
        x0 = s.pos().copy()
        for m in ("run", "jump"):
            M.set_move(m); st0 = s.stick.numpy()
            s.x.assign(x0.astype(np.float32)); s.v.zero_(); s.count = 0
            T = 2 * M.STEP_T; tab = M.run_motion(s.dt, T * N); s.set_pose(tab)
            if s.strap and M.GIRDLE_ON: s.set_girdle(M.girdle(s.dt, T * N))
            e = int(round(T / M.FPS_STRIDE / s.dt)); Y = []
            for k in range(M.FPS_STRIDE * N):
                s.run(e); i = (k + 1) * e; p = M.to_chest(s.pos(), tab[0][i], tab[1][i])
                Y.append([p[low, 1].mean() - x0[low, 1].mean(), p[low[:3], 1].mean() / 2 + p[low[-3:], 1].mean() / 2 - x0[low[:3], 1].mean() / 2 - x0[low[-3:], 1].mean() / 2, p[mid, 1] - x0[mid, 1], (p[low, 1] - p[skin, 1]).mean() - (x0[low, 1] - x0[skin, 1]).mean()])
            Y = np.array(Y).reshape(N, -1, 4) * 1000; av, pp = Y.mean(1), np.ptp(Y, axis=1)
            out[f"{name}｜{cond[0]}｜{m}"] = dict(mean=av.tolist(), pp=pp.tolist())
            pick = [0, 1, 4, 9, 14, 19, 29]; pick = [q for q in pick if q < N]
            print(f"{name}｜{m}｜前の平均の高さ {[round(float(av[q, 0]), 1) for q in pick]}（周 {[q + 1 for q in pick]}）脇 {av[-1, 1]:.1f} 背中 {av[-1, 2]:.1f} 皮膚に対して {av[1, 3]:.1f}→{av[-1, 3]:.1f}｜1周の中の上下 前 {pp[-1, 0]:.1f} 背中 {pp[-1, 2]:.1f} mm　{time.strftime('%T')}", flush=True)
            s.stick.assign(st0)
        M.set_move("run")
        json.dump(out, open(Path(__file__).parent / "results/band_slip.json", "w", encoding="utf8"), ensure_ascii=False)
print("終わり", flush=True)

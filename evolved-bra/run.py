"""体を立たせ、ブラを着せ、運動をさせる"""
import hashlib, json
from pathlib import Path
import numpy as np
import model as M
from solver import Solver, hex_ref, quad_ref

HERE = Path(__file__).parent
DT = 4e-5
G = np.array([0, -9.81, 0])
GAP = 0.002
TISSUE_KEYS = ("fat", "gland", "muscle", "skin_k1", "skin_k2", "skin_h", "lig_E", "lig_phi", "septum", "slack")


def bare(b, Xref, dt=DT):
    mat, rho = b.materials()
    nq = len(b.quad)
    return Solver(Xref, b.hex, mat, b.fibers(Xref), rho, quads=b.quad, qmat=b.skin_mat(),
                  qrho=np.full(nq, M.V["skin_h"] * 1e-3 * M.RHO["skin"]), qcomp=b.skin_comp(), qpre=np.ones((nq, 2)),
                  fixed=b.fixed, selfc=(b.off, M.NX, M.NY), dt=dt)


def settle(s, g, t=0.5, alpha=25.):
    s.set(g=g, alpha=alpha)
    s.run(int(t / s.dt))
    s.set(alpha=0.)
    return s.pos()


def zero_g(b, iters=5, log=None):
    """立った形から重力の分を逆算して、力のかかっていない形を求める。
    要素がつぶれないよう、ずれをならしながら少しずつ戻す"""
    X = b.stand.copy()
    w0 = hex_ref(X, b.hex, True)
    best = (9, X)
    for k in range(iters):
        x = settle(bare(b, X), G, 0.35)
        d = x - b.stand
        err = np.linalg.norm(d[b.off:], axis=1).max()
        if log:
            log(f"  逆算 {k + 1}: 立った形とのずれ（皮膚）最大 {err * 1000:.2f} mm", flush=True)
        if err < best[0]:
            best = (err, X.copy())
        D = d.reshape(b.nl, M.NY, M.NX, 3).copy()
        for _ in range(2):
            D[:, 1:-1, 1:-1] = (4 * D[:, 1:-1, 1:-1] + D[:, :-2, 1:-1] + D[:, 2:, 1:-1]
                                + D[:, 1:-1, :-2] + D[:, 1:-1, 2:]) / 8
        D = D.reshape(-1, 3)
        D[b.fixed] = 0
        h = 0.8
        while h > 0.02 and (hex_ref(X - h * D, b.hex, True) / w0).min() < 0.2:
            h *= 0.6
        X = X - h * D
    return best[1]


def reference(b, log=None):
    key = json.dumps([{k: M.V[k] for k in TISSUE_KEYS}, M.NX, M.NY, M.H, M.RA, M.RB_U, M.RB_L, M.C_S, "v3", M.TH, M.Y0, M.Y1, M.PEAR, M.FULL, M.DROOP, *([M.SIDE] if M.SIDE != M.EVEN else [])])
    f = HERE / "cache" / (hashlib.md5(key.encode()).hexdigest()[:10] + ".npz")
    f.parent.mkdir(exist_ok=True)
    if f.exists():
        return np.load(f)["X"]
    X = zero_g(b, log=log)
    np.savez(f, X=X)
    return X


def gravity_levels(b, Xref, dt=DT, n=11):
    s = bare(b, Xref, dt)
    return [settle(s, G * r, 0.3) for r in np.linspace(0, 1, n)]


def free_drop(b, Xref, start):
    """胸を持ち上げて離し、先端の揺れの減り方を見る（減衰比と振動数）"""
    s = bare(b, Xref)
    s.x.assign(start.astype(np.float32))
    settle(s, G * 0.35, 0.3)
    s.v.zero_()
    s.set(g=G, alpha=0.)
    y = []
    for _ in range(400):
        s.run(75)
        y.append(s.pos()[b.tip, 1].mean())
    y = np.array(y)
    t = np.arange(len(y)) * 75 * s.dt
    end = y[-60:].mean()
    lo = [i for i in range(2, len(y) - 2) if y[i] == y[max(0, i - 8):i + 9].min()]
    hi = [i for i in range(2, len(y) - 2) if y[i] == y[max(0, i - 8):i + 9].max() and i > lo[0]]
    a0, a1 = y[0] - end, y[hi[0]] - end if hi else 0
    if a1 <= 0:
        return dict(zeta=1.0, freq=0, lift=a0 * 1000)
    d = np.log(a0 / a1)
    return dict(zeta=float(d / np.sqrt(4 * np.pi ** 2 + d * d)), freq=float(1 / (t[hi[0]] - t[0])), lift=float(a0 * 1000))


def dressed(b, Xref, levels, kind, tight, dt=DT, design=None, quick=False, sewn=None):
    """sewn=(体, 重力の段階)：ブラを縫うときに使った標準の体。None なら、着る体そのものに合わせて縫う"""
    g = M.Garment(b, kind, tight, design)
    # 縫った形：先端が少し持ち上がる弱い重力のときの形（重力の段階のあいだを補間）
    up = np.array([(l - levels[-1])[b.tip, 1].mean() for l in levels])
    q = np.interp(-min(M.LIFT[kind] * M.H / 0.052, up.max() * 0.95), -up, np.arange(len(levels)))
    i = min(int(q), len(levels) - 2)
    fit = levels[i] + (levels[i + 1] - levels[i]) * (q - i)
    g0 = q / (len(levels) - 1)
    P0 = b.on_skin(fit, g.ij, GAP)
    nb = len(Xref)
    PS = P0
    if sewn:
        b1, l1 = sewn
        up1 = np.array([(l - l1[-1])[b1.tip, 1].mean() for l in l1])
        q1 = np.interp(-min(M.LIFT[kind] * M.H / 0.052, up1.max() * 0.95), -up1, np.arange(len(l1)))
        i1 = min(int(q1), len(l1) - 2)
        PS = b1.on_skin(l1[i1] + (l1[i1 + 1] - l1[i1]) * (q1 - i1), g.ij, GAP)
    sij, spar, anc = g.springs(PS, nb)                       # 布・肩ひも・帯の長さは、縫った形から
    X = np.concatenate([Xref, P0, anc])
    mat, rho = b.materials()
    nq = len(b.quad)
    ar, ms = np.zeros(g.n), np.zeros(g.n)
    ae = quad_ref(PS, g.quad)[1].sum(1)
    for k in range(4):
        np.add.at(ar, g.quad[:, k], ae / 4)
        np.add.at(ms, g.quad[:, k], ae / 4 * g.rho)
    loose = np.zeros(len(anc), bool)                         # 肩に載った肩ひもの節点（背中の端のほかは動ける）
    if g.ride:
        loose[g.ride["idx"] - nb - g.n] = True
    bk = g.back
    if bk:
        loose[bk["idx"] - nb - g.n] = True
    fixed = np.concatenate([b.fixed, np.zeros(g.n, bool), ~loose])
    near = np.clip(np.round(g.ij), 1, [M.NX - 2, M.NY - 2]).astype(int)
    con = dict(idx=nb + np.arange(g.n), near=near, area=ar, nx=M.NX, ny=M.NY, off=b.off,
               gap=GAP, kp=1.5e6, cp=300., fric=M.fric())
    # 小さい升目の節点が軽くなりすぎないよう下限をつけ、ワイヤー（鋼）の重さを足す
    ex = np.zeros(len(X))
    ex[nb:nb + g.n] = np.maximum(8e-5 - ms, 0)
    ex[nb + g.n:][loose] = 8e-5
    for w in g.wire:
        ex[np.array(w) + nb] += 1.2e-4 * (g.wire_k > 0) * (1 if g.wire_k == 1 else 0.2)
    g.nb = nb
    Q, back = {i: [getattr(g, i)] for i in ("mat", "comp", "pre", "rho")}, None
    if bk:                                                   # 背中の布は、前の布より先に並べる（前の布を最後の番号のまま使えるように）
        w = quad_ref(X, bk["quad"])[1].sum(1)
        ab, mb = np.zeros(len(X)), np.zeros(len(X))
        for k in range(4):
            np.add.at(ab, bk["quad"][:, k], w / 4); np.add.at(mb, bk["quad"][:, k], w / 4 * bk["rho"])
        ex[bk["idx"]] = np.maximum(8e-5 - mb[bk["idx"]], 0)
        st = g.ride["idx"]                                   # 肩ひもの後ろ側も背中に載る
        ab[st] = g.strap_w * 0.018 / len(g.strap[0])
        i = np.concatenate([bk["idx"], st])
        back = dict(idx=i, area=ab[i], table=bk["table"], y=bk["y"], t=bk["t"], gap=GAP, fric=M.fric())
        for k in Q:
            Q[k].insert(0, bk[k])
    s = Solver(X, b.hex, mat, b.fibers(Xref), rho, extra_mass=ex,
               quads=np.concatenate([b.quad, *([bk["quad"]] if bk else []), g.quad + nb]), qmat=np.concatenate([b.skin_mat(), *Q["mat"]]),
               qrho=np.concatenate([np.full(nq, M.V["skin_h"] * 1e-3 * M.RHO["skin"]), *Q["rho"]]),
               qcomp=np.concatenate([b.skin_comp(), *Q["comp"]]),
               qpre=np.concatenate([np.ones((nq, 2)), *Q["pre"]]), fixed=fixed, springs=sij, spar=spar, contact=con, strap=g.ride, back=back, qX=np.concatenate([Xref, PS, anc]) if sewn else None,
               selfc=(b.off, M.NX, M.NY), dt=dt)
    s.garment, s.area_c = g, ar
    s.x.assign(np.concatenate([fit, P0, anc]).astype(np.float32))
    # その形で着けてから、締め付けと重力を少しずつかける
    s.set(alpha=20.)
    for r in np.linspace(0, 1, 26)[1:]:
        s.set(g=G * (g0 + (1 - g0) * r), ramp=r)
        s.run(int((0.010 if quick else 0.016) / dt))
    s.run(int((0.20 if quick else 0.35) / dt))
    s.set(alpha=0.)
    return s


def under_pressure(b, s):
    """胸の下側（先端より下の範囲）を押す圧力 kPa"""
    near = s.con[1].numpy()
    r, y = b.r[near[:, 1], near[:, 0]], b.Y[near[:, 1], near[:, 0]]
    m = (r < 1.0) & (y < -0.02)
    p = s.press.numpy()
    return float((p * s.area_c)[m].sum() / s.area_c[m].sum() / 1000)


def running(b, s, strides=6):
    dt = s.dt
    T = 2 * M.STEP_T
    tab = M.run_motion(dt, T * strides)
    s.set_pose(tab)
    if s.strap and M.GIRDLE_ON:
        s.set_girdle(M.girdle(dt, T * strides))
    every = int(round(T / M.FPS_STRIDE / dt))
    fr, chest, press = [], [], []
    for k in range(M.FPS_STRIDE * strides):
        if k < M.FPS_STRIDE * (strides - 2):                 # 使うのは最後の2周だけ
            s.run(every)
            continue
        s.run(every)
        i = (k + 1) * every
        fr.append(M.to_chest(s.pos(), tab[0][i], tab[1][i]))
        chest.append(np.concatenate([tab[0][i], tab[1][i]]))
        if s.contact:
            press.append(under_pressure(b, s))
    return np.array(fr), np.array(chest), press


def measure(fr, b, stand, at=None):
    """実測と同じ扱い：10 Hz の低域フィルター（2次を往復）をかけた1周の先端の動き"""
    out = []
    for a in (fr[:M.FPS_STRIDE], fr[-M.FPS_STRIDE:]):
        tr = a[:, b.tip if at is None else at] - stand[b.tip]
        F = np.fft.rfft(tr, axis=0)
        f = np.arange(len(F)) / (2 * M.STEP_T)
        tr = np.fft.irfft(F / (1 + (f / 10) ** 4)[:, None, None], len(a), axis=0)
        out.append((np.ptp(tr, axis=0).mean(0) * 1000, -tr[:, :, 1].min(0).mean() * 1000))
    (p0, _), (p1, ext) = out
    return p1, ext, float(np.abs(p0 / p1 - 1).max())


def pack(a, lo, sc):
    return np.round((a - lo) / sc).clip(0, 65535).astype("<u2")

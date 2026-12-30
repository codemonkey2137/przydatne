"""胸のまわりの見た目用の体（首・肩・腕・背中・腰）を作り、web/data/body.json に書き出す（背中の面は data/back.json として計算でも使う）

形は MakeHuman の人体モデル（CC0）の、若い成人女性・標準体型。胸の計算範囲の端に合うようになめらかに変形させる。
"""
import json, os, sys
from pathlib import Path
import numpy as np

SIZE = sys.argv[1] if len(sys.argv) > 1 else "l"              # 胸の大きさ s m l
PRE = "" if SIZE == "l" else SIZE + "_"
SRC = Path(os.environ.get("MAKEHUMAN", "makehuman"))           # MakeHuman の data フォルダ（3dobjs・targets・rigs）の場所
OUT = Path(os.environ.get("CHEST_DATA") or Path(__file__).parent / "web" / "data")
T = SRC / "targets"
ARM_DOWN, CUP = 38., "female-young-averagemuscle-averageweight-mincup-averagefirmness"
smooth = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))

V, F, g = [], [], ""
for ln in open(SRC / "3dobjs/base.obj", encoding="utf8"):
    p = ln.split()
    if not p:
        continue
    if p[0] == "v":
        V.append([float(a) for a in p[1:4]])
    elif p[0] == "g":
        g = p[1]
    elif p[0] == "f" and g == "body":
        F.append([int(a.split("/")[0]) - 1 for a in p[1:]])
V = np.array(V)
F = np.array([f if len(f) == 4 else f + [f[-1]] for f in F])
for t in ("macrodetails/universal-female-young-averagemuscle-averageweight", "macrodetails/asian-female-young",
          "breast/" + CUP):
    for ln in open(T / (t + ".target"), encoding="utf8"):
        p = ln.split()
        if len(p) == 4 and p[0] != "#":
            V[int(p[0])] += [float(a) for a in p[1:]]
V *= 0.1

# 腕を下ろす（肩の関節まわりの回転を、骨の重みで配る）
skel = json.load(open(SRC / "rigs/default.mhskel"))
wts = json.load(open(SRC / "rigs/default_weights.mhw"))["weights"]
for s, sg in (("L", 1), ("R", -1)):
    full, part = np.zeros(len(V)), np.zeros(len(V))
    for b, w in wts.items():
        if not b.endswith("." + s):
            continue
        if b.startswith(("upperarm", "lowerarm", "wrist", "metacarpal", "finger")):
            for i, a in w:
                full[i] += a
        elif b.startswith("shoulder"):
            for i, a in w:
                part[i] += a
    J = V[skel["joints"][f"upperarm01.{s}____head"]].mean(0)
    a = np.radians(ARM_DOWN) * -sg * np.clip(full + 0.35 * part, 0, 1)
    d = V - J
    c, n = np.cos(a), np.sin(a)
    V = J + np.stack([c * d[:, 0] - n * d[:, 1], n * d[:, 0] + c * d[:, 1], d[:, 2]], 1)
    if sg > 0:
        JL = J
arm, shl = np.zeros(len(V)), np.zeros(len(V))             # 腕と、肩まわり（鎖骨・肩甲骨）の骨の重み
for b, w in wts.items():
    if b.startswith(("upperarm", "lowerarm", "wrist", "metacarpal", "finger")):
        for i, a in w:
            arm[i] += a
    elif b.startswith(("clavicle", "shoulder")):
        for i, a in w:
            shl[i] += a

# 計算範囲の皮膚（立った形）
info = json.loads((OUT / "info.json").read_text("utf8"))
nx, ny, NB = info["nx"], info["ny"], info["nodes"]
S = (np.fromfile(OUT / f"{PRE}stand.bin", "<u2").reshape(NB, 3) * info["sc"] + info["lo"])[info["off"]:].reshape(ny, nx, 3)

# 位置合わせ：先端の高さ、胸の中心の奥行き。大きさは計算範囲の胸郭に合わせる（身長で 1.7 m ほどに当たる）
SCALE = 1.14
front = np.unique(F)
front = front[(np.abs(V[front, 0]) < 0.14) & (V[front, 1] < JL[1] - 0.06) & (V[front, 1] > JL[1] - 0.25)]
V = (V - [0, V[front[np.argmax(V[front, 2])], 1], 0]) * SCALE
mid = front[np.argmax(V[front, 2] - 9 * (np.abs(V[front, 0]) > 0.012) - 9 * (np.abs(V[front, 1]) > 0.03))]
V[:, 2] += S[int(np.argmin(np.abs(S[:, nx // 2, 1]))), nx // 2, 2] - V[mid, 2]
JL = V[skel["joints"]["upperarm01.L____head"]].mean(0)

# 使う範囲だけ残す（あごの下から腰まで、腕は上腕の途中まで）
NECK, HIP, ELBOW = 0.262, -0.40, 0.215
down = np.where(arm > 0.5, JL[1] - V[:, 1], 0)
keep = (V[:, 1] < NECK) & (V[:, 1] > HIP) & (down < ELBOW) & ~((arm > 0.5) & (np.abs(V[:, 0]) < 0.1))
F = F[keep[F].all(1)]


def subdivide(V, F, attr):
    """カトマル・クラーク細分。面・辺・点の順に新しい点を作る"""
    n, m = len(V), len(F)
    E = np.concatenate([F[:, [k, (k + 1) % 4]] for k in range(4)])
    key, inv, cnt = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel()
    ne = len(key)
    fp = V[F].mean(1)
    fs = np.zeros((ne, V.shape[1]))
    np.add.at(fs, inv, np.tile(fp, (4, 1)))
    em = V[key].mean(1)
    ep = np.where((cnt == 2)[:, None], (em + fs / np.maximum(cnt, 1)[:, None]) / 2, em)
    q, r, val = np.zeros_like(V), np.zeros_like(V), np.zeros(n)
    np.add.at(q, F.ravel(), np.repeat(fp, 4, 0)); np.add.at(val, F.ravel(), 1)
    ec = np.zeros(n)
    for k in (0, 1):
        np.add.at(r, key[:, k], em); np.add.at(ec, key[:, k], 1)
    v1, e1 = np.maximum(val, 1)[:, None], np.maximum(ec, 1)[:, None]
    vp = (q / v1 + 2 * r / e1 + (v1 - 3) * V) / v1
    rim = np.unique(key[cnt == 1])
    vp[rim] = V[rim]
    ei = inv.reshape(4, m).T + n + m
    f = np.arange(m) + n
    G = np.concatenate([np.stack([F[:, k], ei[:, k], f, ei[:, (k + 3) % 4]], 1) for k in range(4)])
    seg = np.concatenate([np.stack([key[:, 0], np.arange(ne) + n + m], 1), np.stack([np.arange(ne) + n + m, key[:, 1]], 1)])
    at = np.concatenate([attr, attr[F].mean(1), attr[key].mean(1)])
    return np.concatenate([vp, fp, ep]), G, seg, at


u, f = np.unique(F, return_inverse=True)
V, F, SEG, bone = subdivide(V[u], f.reshape(-1, 4), np.stack([arm, shl], 1)[u])
arm, shl = bone.T


def cast(o, d, tri):
    """半直線 o + t d が最初に当たる距離。当たらなければ nan"""
    a, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    out = np.full(len(o), np.nan)
    for i in range(len(o)):
        p = np.cross(d[i], e2)
        det = (e1 * p).sum(1)
        det = np.where(np.abs(det) < 1e-14, 1e-14, det)
        s = o[i] - a
        b1 = (s * p).sum(1) / det
        q = np.cross(s, e1)
        b2 = (q * d[i]).sum(1) / det
        t = (e2 * q).sum(1) / det
        ok = (b1 > -1e-6) & (b2 > -1e-6) & (b1 + b2 < 1 + 1e-6) & (t > 0.01)
        if ok.any():
            out[i] = t[ok].min()
    return out


tris = lambda F: np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
body = V[tris(F[arm[F].max(1) < 0.6])]

# 乳房からの離れ具合 r（1 が縁）。左右をなめらかに一つにまとめた丸い輪郭
import model as M
M.set_size(SIZE)
b = M.Body()
X = b.stand[b.off:].reshape(ny, nx, 3)
k = 5.
ang = np.arctan2(X[..., 0], X[..., 2])
Yf = b.Y[:, :1] * np.ones((1, nx)) if b.Y.shape == (ny, nx) else b.Y
r0 = b.r
side = np.arange(nx) - nx // 2
rl = np.where(side >= 0, r0, np.nan)                         # それぞれの側の r。反対側は横位置から求める
ro = np.sqrt(r0 ** 2 + (4 * np.abs(b.S if hasattr(b, "S") else X[..., 0]) * M.C_S / M.RA ** 2))
r = -np.log(np.exp(-k * r0) + np.exp(-k * ro)) / k
w = smooth((r - 1.12) / 0.45)

print('範囲', V.min(0), V.max(0), '面', len(F), '胴の面', len(body), '関節', JL, flush=True)
# 計算範囲の皮膚と、同じ向きにある人体モデルの皮膚との差
o = np.stack([0 * S[..., 0], S[..., 1], 0 * S[..., 0]], -1).reshape(-1, 3)
d = (S * [1, 0, 1]).reshape(-1, 3)
L = np.linalg.norm(d, axis=1)
hit = cast(o, d / L[:, None], body)
hit = np.where(np.isfinite(hit), hit, L).reshape(ny, nx)
R = L.reshape(ny, nx)
diff = (1 - w) * (R - hit)                                    # 人体側を外へ動かす量（半径方向）
shape = S * np.stack([(R + w * (hit - R)) / R, np.ones_like(R), (R + w * (hit - R)) / R], -1)

# 人体モデルの各点が、計算の網目のどこに当たるか（向きと高さで引く）
from scipy.interpolate import LinearNDInterpolator
th = np.arctan2(S[..., 0], S[..., 2])
ok = (r > 0.9).ravel()
P2 = np.stack([th.ravel(), S[..., 1].ravel() * 6], 1)[ok]
I, J = np.meshgrid(np.arange(nx), np.arange(ny))
val = np.stack([I.ravel(), J.ravel()], 1)[ok].astype(float)
tm = np.arctan2(V[:, 0], V[:, 2])
Q = np.stack([tm, V[:, 1] * 6], 1)
uv = LinearNDInterpolator(P2, val)(Q)
inside = np.isfinite(uv[:, 0]) & (arm < 0.6) & (np.abs(tm) < np.interp(V[:, 1], S[:, -1, 1], th[:, -1]))
uv = np.where(np.isfinite(uv), uv, 0)


def bil(A, uv):
    i, j = np.clip(uv[:, 0], 0, nx - 1.001), np.clip(uv[:, 1], 0, ny - 1.001)
    a, c = i.astype(int), j.astype(int)
    p, q = i - a, j - c
    if A.ndim > 2:
        p, q = p[:, None], q[:, None]
    return (A[c, a] * (1 - p) + A[c, a + 1] * p) * (1 - q) + (A[c + 1, a] * (1 - p) + A[c + 1, a + 1] * p) * q


# 計算範囲の横の端から背中へ向けて、差をゆっくり消す
edge = np.interp(V[:, 1], S[:, -1, 1], (diff[:, 0] + diff[:, -1]) / 2, left=0, right=0)
te = np.interp(V[:, 1], S[:, -1, 1], th[:, -1])
out = edge * (1 - smooth((np.abs(tm) - te) / 1.2)) * (1 - smooth((arm - 0.05) / 0.4))
mv = np.where(inside, bil(diff, uv), out)
rad = np.hypot(V[:, 0], V[:, 2])
V = V * np.stack([(rad + mv) / rad, np.ones(len(V)), (rad + mv) / rad], 1)

# 線の濃さ：計算の網目は乳房のまわりの丸い範囲だけ。外側は体の線へ移る
I2 = np.minimum(I, nx - 1 - I) / 7
show = (1 - smooth((r - 1.12) / 0.4)) * smooth(I2)
tone = np.where(inside, smooth(1 - 1.6 * bil(show, uv)), 1.)
tone *= smooth((V[:, 1] - HIP) / 0.13) * smooth((NECK - V[:, 1]) / 0.07)
dn = JL[1] - V[:, 1]
tone *= np.where(arm > 0.5, 1 - smooth((dn - 0.06) / (ELBOW - 0.07)), 1)
hole = inside & (bil(np.where(I2 > 1, r, 2), uv) < 1.2)
F2 = F[~hole[F].any(1)]
SEG = SEG[(tone[SEG].max(1) > 0.02) & ~hole[SEG].any(1)]

# 走りに合わせて動かす重み（腕、肩まわり、骨盤）。計算の網目を見せている所は動かさない
held = inside & (bil(show, uv) > 0.01)
girdle = np.where(held, 0, np.clip(arm + shl, 0, 1))
deg = np.maximum(np.bincount(SEG.ravel(), minlength=len(V)), 1)
for _ in range(25):                                        # 境目で折れないよう、まわりとならす
    m = (np.bincount(SEG[:, 0], girdle[SEG[:, 1]], len(V)) + np.bincount(SEG[:, 1], girdle[SEG[:, 0]], len(V))) / deg
    girdle = np.where(held, 0, np.where(arm > 0.5, girdle, (girdle + m) / 2))
move = np.stack([arm, girdle, smooth((-0.15 - V[:, 1]) / 0.19)], 1)

# 背中側の帯と肩ひもの通り道
body = V[tris(F2[arm[F2].max(1) < 0.6])]
ys = np.arange(-0.16, 0.121, 0.01)
ta = np.linspace(1.2, 2 * np.pi - 1.2, 41)
yy, tt = np.meshgrid(ys, ta, indexing="ij")
rr = cast(np.stack([0 * yy, yy, 0 * yy], -1).reshape(-1, 3), np.stack([np.sin(tt), 0 * tt, np.cos(tt)], -1).reshape(-1, 3), body).reshape(yy.shape)
print('帯の当たり', np.isfinite(rr).mean(1).round(2), 'mv', mv.min(), mv.max(), np.isnan(V).sum(), 'inside', inside.sum(), hole.sum(), flush=True)
for q in rr:
    m = np.isfinite(q)
    q[~m] = np.interp(ta[~m], ta[m], q[m])
full = V[tris(F2)]
xs = np.arange(0.05, 0.1601, 0.01)
pa = np.radians(np.linspace(15, 175, 33))
over = []
for x in xs:
    c = np.array([x, 0.08, -0.005])
    dr = np.stack([0 * pa, np.sin(pa), np.cos(pa)], 1)
    t = cast(np.tile(c, (len(pa), 1)), dr, full)
    m = np.isfinite(t)
    over.append((c + dr * np.interp(pa, pa[m], t[m])[:, None]).round(4).tolist())

# 使っている点だけに詰める
u = np.unique(F2)
new = np.zeros(len(V), int)
new[u] = np.arange(len(u))
SEG = SEG[np.isin(SEG, u).all(1)]
rd = lambda a, n=4: np.round(np.asarray(a, float), n).ravel().tolist()
json.dump(dict(pos=rd(V[u]), quads=new[F2].ravel().tolist(), lines=new[SEG].ravel().tolist(), tone=rd(tone[u], 3), move=rd(move[u], 3),
               uv=rd(np.where(inside[u][:, None], uv[u], -1), 3), shape=rd(shape), show=rd(show, 3),
               back=dict(y=rd(ys), t=rd(ta), r=rr.round(4).tolist()), over=dict(x=rd(xs), p=over)),
          open(OUT / f"{PRE}body.json", "w"))
print("点", len(u), "面", len(F2), "線", len(SEG), "端での最大の寄せ", np.abs(diff).max(), "肩の関節", JL.round(3))

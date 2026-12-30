"""第3回の設計図：柔らかい生地を土台に、硬い生地を効く所だけに置くスポブラ。硬さ6段階と、伸びにくい向き"""
import numpy as np

GX, GY = 6, 5                                # 硬さの地図の制御点（中央→脇、下→上）。左右対称
N_MAP = GX * GY
DX, DY = 4, 3                                # 伸びにくい向きの地図の制御点
REST = [(f"dir{i}", -1.0, 1.0) for i in range(DX * DY)] + [
    ("ease_cup", 0.00, 0.10), ("ease_band", 0.05, 0.20), ("strap_w", 0.015, 0.050), ("strap_pos", 0.062, 0.098),
    ("strap_p", 1.0e3, 4.5e3), ("neck", -0.010, 0.030), ("strap", 0, 6), ("band", 0, 6)]
N = N_MAP + len(REST)
CUT = tuple(k / 6 for k in range(1, 6))
# 測った生地：ヤング率 [Pa]、厚さ [m]、重さ [kg/m2]。1段目は Sun ら 表3 の F2（縦横の平均）、ほかは Liu ら 表1 の単層 F5・F3・F1・F2・F4
CLOTHS = [(0.205e6, 0.46e-3, 0.0741), (0.6328e6, 0.811e-3, 0.2515), (1.3429e6, 0.783e-3, 0.2202),
          (1.6761e6, 0.804e-3, 0.2309), (2.5132e6, 0.831e-3, 0.3102), (3.1025e6, 0.822e-3, 0.3056)]
KE = np.array([E * h for E, h, _ in CLOTHS])
COST = (KE - KE[0]) / (KE[-1] - KE[0])       # 硬さの減点：いちばん柔らかい生地が 0、いちばん硬い生地が 1。引っぱり剛性に比例
ANISO = 2.0                                  # 縦と横の硬さの比は最大 2 倍まで（平均の硬さは変えない。上限は仮定）


def _net(z, x, y):
    f = lambda t, n: np.exp(-0.5 * ((t[..., None] * (n - 1) - np.arange(n)) / 0.55) ** 2)
    a, b = f(np.asarray(x, float), z.shape[1]), f(np.asarray(y, float), z.shape[0])
    a, b = a / a.sum(-1, keepdims=True), b / b.sum(-1, keepdims=True)
    return np.einsum("...i,...j,ji->...", a, b, z)


def field(g, x, y):
    return _net(np.asarray(g[:N_MAP]).reshape(GY, GX), x, y)


def decode(g):
    g = np.clip(np.asarray(g, float), 0, 1)
    d = {k: lo + (hi - lo) * v for (k, lo, hi), v in zip(REST, g[N_MAP:])}
    z = np.array([d.pop(f"dir{i}") for i in range(DX * DY)]).reshape(DY, DX)
    d["strap"], d["band"] = min(int(d["strap"]), 5), min(int(d["band"]), 5)
    d["cloths"] = CLOTHS
    d["map"] = lambda x, y: np.digitize(field(g, x, y), CUT)
    d["aniso"] = lambda x, y: ANISO ** _net(z, x, y)          # 縦÷横。1 より大きいと縦に伸びにくい
    return d


def from_first(g):
    """第2回（3段階）の設計図を、この6段階の設計図に直す"""
    g = np.asarray(g, float)
    m = np.interp(g[:30], [0, 0.45, 0.55, 0.70, 0.80, 1.0], [1.2 / 6, 1.9 / 6, 3.1 / 6, 3.9 / 6, 5.1 / 6, 1.0])
    r = g[30:].copy()
    r[-2:] = (np.array([1, 3, 5])[np.minimum((g[-2:] * 3).astype(int), 2)] + 0.5) / 6
    return np.concatenate([m, np.full(DX * DY, 0.5), r])


def standard():
    import design
    s = from_first(design.standard()); s[:N_MAP] = 3.5 / 6
    return s


def sample(rng):
    """柔らかい生地を土台に、硬い所がまばらに入る"""
    g = rng.random(N)
    base, amp = rng.uniform(0.05, 0.35), rng.uniform(0.15, 0.6)
    g[:N_MAP] = np.clip(base + amp * rng.normal(0, 1, N_MAP) * 0.6, 0, 1)
    g[N_MAP:N_MAP + DX * DY] = np.clip(0.5 + rng.uniform(0, 0.4) * rng.normal(0, 1, DX * DY), 0, 1)
    return g

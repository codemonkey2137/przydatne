"""ブラの設計図：0〜1 の数の並び（遺伝子）を、生地の配置と寸法に直す"""
import numpy as np

GX, GY = 6, 5                                # 硬さの地図の制御点（中央→脇、下→上）。左右対称
N_MAP = GX * GY
REST = [("ease_cup", 0.00, 0.10), ("ease_band", 0.05, 0.20), ("strap_w", 0.015, 0.050), ("strap_pos", 0.062, 0.098),
        ("strap_p", 1.0e3, 4.5e3), ("neck", -0.010, 0.030), ("strap", 0, 3), ("band", 0, 3)]
N = N_MAP + len(REST)
CUT = (0.50, 0.75)                           # 地図の値がこれを超えると、中くらい・硬い生地になる


def field(g, x, y):
    """x, y は 0〜1。制御点のあいだをなめらかにつなぐ"""
    z = np.asarray(g[:N_MAP]).reshape(GY, GX)
    f = lambda t, n: np.exp(-0.5 * ((t[..., None] * (n - 1) - np.arange(n)) / 0.55) ** 2)
    a, b = f(np.asarray(x, float), GX), f(np.asarray(y, float), GY)
    a, b = a / a.sum(-1, keepdims=True), b / b.sum(-1, keepdims=True)
    return np.einsum("...i,...j,ji->...", a, b, z)


def decode(g):
    g = np.clip(np.asarray(g, float), 0, 1)
    d = {k: lo + (hi - lo) * v for (k, lo, hi), v in zip(REST, g[N_MAP:])}
    d["strap"], d["band"] = min(int(d["strap"]), 2), min(int(d["band"]), 2)
    d["map"] = lambda x, y: np.digitize(field(g, x, y), CUT)
    return d


def standard():
    """今のスポブラに近い型（比べる基準）"""
    g = np.full(N, 0.62)
    want = dict(ease_cup=0.07, ease_band=0.15, strap_w=0.040, strap_pos=0.080, strap_p=3.3e3, neck=0., strap=1.5, band=1.5)
    for i, (k, lo, hi) in enumerate(REST):
        g[N_MAP + i] = (want[k] - lo) / (hi - lo)
    return g


def sample(rng):
    """世代0：柔らかい生地を土台に、硬い所がまばらに入る"""
    g = rng.random(N)
    base, amp = rng.uniform(0.15, 0.55), rng.uniform(0.2, 0.7)
    g[:N_MAP] = np.clip(base + amp * rng.normal(0, 1, N_MAP) * 0.6, 0, 1)
    return g

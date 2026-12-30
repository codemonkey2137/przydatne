"""普通のブラの設計図：0〜1 の数の並び（遺伝子）を、カップの生地の配置と寸法に直す"""
import numpy as np
from materials import CUPS

GX, GY = 5, 4                                # カップの生地の地図の制御点（中央→脇、下→上）。左右対称
N_MAP = GX * GY
REST = [("cup_top", 0.45, 1.00), ("cup_slope", 0.00, 0.30), ("cup_fit", 0.00, 0.10), ("ease_band", 0.05, 0.20), ("band_top", -0.060, -0.010),
        ("band_E", 0.5, 1.5), ("strap_w", 0.008, 0.035), ("strap_pos", 0.00, 0.70), ("strap_p", 1.0e3, 6.0e3), ("strap_E", 1.0, 3.0), ("wire", 0, 3), ("wing_E", 0.1, 1.5)]
N = N_MAP + len(REST)
CUT = (0.33, 0.67)                           # 地図の値：下から 柔らかい編み・発泡カップ・硬い織り
WIRE = (0.0, 0.05, 1.0)                      # なし・樹脂・鋼（曲げにくさ、鋼を 1 とする。樹脂の値は仮定）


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
    d["wire"] = min(int(d["wire"]), 2)
    d["strap"] = 0                           # 肩ひもは硬い生地に数えない（硬さは strap_E）
    d["map"] = lambda x, y: np.digitize(field(g, x, y), CUT)
    return d


def standard():
    """今の普通のブラと同じ型（比べる基準）：全面が発泡カップ、鋼のワイヤー"""
    from materials import V, SHOULDER_P
    g = np.full(N, 0.5)
    want = dict(cup_top=0.62, cup_slope=0.16, cup_fit=V["cup_fit"], ease_band=V["ease_band"], band_top=-0.028, band_E=V["band_E"], strap_w=0.012,
                strap_pos=0.35, strap_p=SHOULDER_P["bra"], strap_E=V["strap_E"], wire=2.5, wing_E=V["wing_E"])
    for i, (k, lo, hi) in enumerate(REST):
        g[N_MAP + i] = (want[k] - lo) / (hi - lo)
    return g


def sample(rng):
    g = rng.random(N)
    base, amp = rng.uniform(0.15, 0.65), rng.uniform(0.15, 0.6)
    g[:N_MAP] = np.clip(base + amp * rng.normal(0, 1, N_MAP) * 0.6, 0, 1)
    return g

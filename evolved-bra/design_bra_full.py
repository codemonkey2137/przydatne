"""普通のブラの設計図（第7回）：カップの生地の地図 20 個と、寸法・背中の 14 個。背中の中央は伸びないホック
見た目に関わる値（肩ひもの幅、カップの下の帯の長さ）は固定し、上の縁とひもの位置は普通のブラに見える範囲に狭める"""
import numpy as np
import design_bra as B, design_soft as S
from design_bra import GX, GY, N_MAP, WIRE, field
from materials import CUPS as OLD

# カップの生地：伸びにくさ（硬さ×厚さ）の順。まん中の2つはスポブラと同じ編み。前の硬い織り 4.2 MPa は、編み 3.10 とほぼ同じ伸びにくさなので外した
CUPS = [OLD[0], *[(S.CLOTHS[i][0], *S.CLOTHS[i]) for i in (2, 5)], OLD[1]]
COST = [0., float(S.COST[2]), float(S.COST[5]), 0.4]      # 硬い生地の減点の重み。編みはスポブラと同じ、発泡カップは前と同じ 0.4（決めごと）
CUT = (0.25, 0.50, 0.75)                                  # 地図の値：下から 柔らかい編み 0.2・編み 1.34・編み 3.10・発泡カップ
NEW = dict(cup_top=(0.55, 0.75), cup_slope=(0.08, 0.25), strap_pos=(0.15, 0.55), band_top=(-0.045, -0.015),     # 見た目：Standard の 0.62・0.16・0.35・-0.028 のまわり
           strap_w=(0.008, 0.045), cup_fit=(0.00, 0.15), ease_band=(0.02, 0.20))
REST = [(k, *NEW.get(k, (lo, hi))) for k, lo, hi in B.REST] + [("back_h", 0.40, 1.00), ("back_x", 0.025, 0.085)]     # 背中の中央で残す高さの割合、肩ひもの付く横位置 [m]
N = N_MAP + len(REST)
FIXED = dict(strap_w=0.016)                               # 肩ひもの幅 16 mm。Standard も学習の型も同じ


def pin(g):
    """固定した値の所を同じ数にそろえる。学習で動かず、予想の計算にも効かなくなる"""
    g = np.array(g, float)
    for i, (k, lo, hi) in enumerate(REST):
        if k in FIXED:
            g[N_MAP + i] = (FIXED[k] - lo) / (hi - lo)
    return g


def decode(g):
    g = np.clip(np.asarray(g, float), 0, 1)
    d = {k: lo + (hi - lo) * v for (k, lo, hi), v in zip(REST, g[N_MAP:])}
    d["wire"] = min(int(d["wire"]), 2)
    d["strap"], d["hook"], d["cups"], d["cost"] = 0, True, CUPS, COST
    d.update(FIXED)
    d["drop"] = 0.015                                     # カップの下端から帯の下の縁まで。見た目に関わるので固定
    d["map"] = lambda x, y: np.digitize(field(g, x, y), CUT)
    return d


def convert(g, rest):
    """前の普通のブラの型（生地3種類）を、近い生地と寸法に直す。範囲の外の寸法は端に寄せる"""
    g = np.asarray(g, float); z = g[:N_MAP]
    m = np.where(z < .33, z / .33 * .25, np.where(z < .67, .75 + (z - .33) / .34 * .25, .5 + (z - .67) / .33 * .25))
    d = {k: lo + (hi - lo) * v for (k, lo, hi), v in zip(rest, g[N_MAP:])}
    return pin(np.concatenate([m, [np.clip((d[k] - lo) / (hi - lo), 0, 1) for k, lo, hi in REST]]))


def from_sixth(g):
    """第6回の普通のブラ（34 個）から"""
    N6 = dict(strap_w=(0.008, 0.045), cup_fit=(0.00, 0.15), ease_band=(0.02, 0.20))
    g = convert(g, [(k, *N6.get(k, (lo, hi))) for k, lo, hi in B.REST] + [("back_h", 0.40, 1.00), ("back_x", 0.025, 0.085)])
    i = N_MAP + [r[0] for r in REST].index("strap_p"); g[i] = min(g[i], (1.8e3 - 1e3) / 5e3)      # 太いひも用の締め方のままだと肩が 5.9 kPa（3.2 kPa にしても 4.6）になるので、ゆるめて始める
    return g


def standard():
    """普通のブラ：全面が発泡カップ、鋼のワイヤー"""
    g = np.concatenate([B.standard(), [0, 0]]); k = [r[0] for r in REST]
    g = convert(g, B.REST + [("back_h", 0.60, 1.60), ("back_x", 0.065, 1.065)])
    g[:N_MAP] = 0.875; assert k[-2:] == ["back_h", "back_x"]
    return g


def sample(rng):
    g = rng.random(N); base, amp = rng.uniform(0.15, 0.85), rng.uniform(0.15, 0.6)
    g[:N_MAP] = np.clip(base + amp * rng.normal(0, 1, N_MAP) * 0.6, 0, 1)
    return pin(g)

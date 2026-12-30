"""第6回（完成版）の設計図：第3回の50個に、背中の3個を足した 53 個"""
import numpy as np
import design_soft as S
from design_soft import *                                    # 地図・生地・減点は第3回と同じ

BACK = [("back", 0, 6), ("back_h", 0.25, 1.0), ("back_x", 0.025, 0.085)]     # 背中の生地、中央で残す高さの割合、肩ひもの付く横位置 [m]（小さいほど中央寄り）
REST = S.REST + BACK
N = S.N + len(BACK)


def decode(g):
    g = np.clip(np.asarray(g, float), 0, 1)
    d = S.decode(g[:S.N])
    d.update({k: lo + (hi - lo) * v for (k, lo, hi), v in zip(BACK, g[S.N:])})
    d["back"] = min(int(d["back"]), 5)
    return d


def from_soft(g, back=3.5 / 6, h=1.0, x=0.67):
    return np.concatenate([np.asarray(g, float)[:S.N], [back, h, x]])


def standard():
    return from_soft(S.standard())


def sample(rng):
    return np.concatenate([S.sample(rng), rng.random(3)])

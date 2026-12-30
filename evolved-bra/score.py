"""採点：揺れを減らした分から、きつさと硬い生地の分を引く"""
REF = dict(body=1.50, side=1.51, strap=2.65)      # 今のスポブラの値（kPa、粗い計算）。きつさ 1.0 の基準
WEIGHT = dict(tight=15., hard=30.)                # 今のスポブラ並みのきつさで −15 点、全面が硬い生地で −30 点


def tight(r):
    """きつさ。1.0 = 今のスポブラ。きつい所ほど重く数える（1.5乗）。肩は 4 kPa を超えると我慢できないという報告があり、さらに重くする"""
    t = sum((max(r[k], 0) / REF[k]) ** 1.5 for k in REF) / 3
    return t + max(r["strap"] - 4.0, 0) * 2


def score(r, w=WEIGHT):
    return r["cut"] - w["tight"] * tight(r) - w["hard"] * r["hard"]

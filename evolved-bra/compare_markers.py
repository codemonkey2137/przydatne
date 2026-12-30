"""python compare_markers.py：胸の表面19点の動きを、24人の実測（32F〜36E、時速10 km、ブラなし。Milligan & Scurr 2015）と比べる
点の置き方は論文の図1から読み取った高さと列。胸骨の上端から先端までの高さを 190 mm とみて長さに直した（仮定）。行 T上端 U M N先端の高さ B下、列 1内側〜3中央〜5外側"""
import numpy as np, model as M
#      左右  上下  前後   と、左右・上下・前後のばらつき
OBS = dict(T1=(16, 18, 8, 6, 5, 4), T2=(17, 18, 17, 7, 6, 8), U1=(24, 17, 9, 9, 5, 4), U2=(28, 27, 18, 12, 11, 7), U3=(28, 28, 31, 11, 11, 11), U4=(23, 22, 44, 9, 8, 14), U5=(17, 21, 50, 5, 6, 16),
           M1=(37, 22, 13, 17, 9, 9), M2=(54, 52, 30, 21, 19, 9), M3=(53, 60, 45, 19, 18, 14), M4=(42, 50, 56, 15, 17, 16), M5=(25, 31, 58, 11, 14, 18),
           N1=(50, 31, 22, 23, 18, 16), N2=(33, 55, 16, 28, 19, 12), N3=(77, 85, 60, 28, 23, 21), N4=(62, 70, 65, 23, 23, 21), N5=(32, 37, 60, 17, 15, 20), B2=(70, 74, 49, 21, 20, 19), B3=(60, 78, 59, 19, 21, 19))
ROW = dict(T=.145, U=.110, M=.062, N=0., B=-.058)                 # 先端からの高さ [m]
COL = {"1": -1., "2": -.5, "3": 0., "4": .45, "5": .9}              # 1 は胸骨の真上、5 は脇の側


def nodes(b):
    """右・左の、19点の節点番号（皮膚の中の番号）"""
    P = b.stand[b.off:]; out = []                            # 立った形の、正面から見た位置で探す
    az = np.arctan2(P[:, 0], P[:, 2] + .02)
    for e, sg in enumerate((-1, 1)):
        t = int(b.tip[e]) - b.off; row = []
        for k in OBS:
            c = COL[k[1]]; a = sg * az[t] * (1 + c) if c <= 0 else sg * az[t] + c * (1.35 - sg * az[t])
            row.append(int(np.argmin(((sg * az - a) * .15) ** 2 + (P[:, 1] - P[t, 1] - ROW[k[0]]) ** 2)))
        out.append(row)
    return np.array(out)


def rom(fr, b, period):
    """1周の幅 mm（左右の平均）。13 Hz の低域フィルターは実測と同じ"""
    z = fr[-M.FPS_STRIDE:][:, b.off + nodes(b)]
    F = np.fft.rfft(z, axis=0); f = np.arange(len(F)) / period
    z = np.fft.irfft(F / (1 + (f / 13) ** 4).reshape(-1, 1, 1, 1), len(z), axis=0)
    return np.ptp(z, axis=0).mean(0) * 1000


def report(r, full=False):
    o = np.array(list(OBS.values()), float); m, sd = o[:, :3], o[:, 3:]
    if full:
        for k, a, q in zip(OBS, r, m):
            print(f"  {k} 左右・上下・前後 計算 {a[0]:3.0f} {a[1]:3.0f} {a[2]:3.0f}｜実測 {q[0]:3.0f} {q[1]:3.0f} {q[2]:3.0f}")
    return (f"19点の平均 {np.round(r.mean(0))}（実測 {np.round(m.mean(0))}） 大きさの比 {(r.mean(0) / m.mean(0)).round(2)} 点ごとの並びの一致 "
            f"{[round(float(np.corrcoef(r[:, k], m[:, k])[0, 1]), 2) for k in range(3)]} 実測±SDに入る割合 {(np.abs(r - m) < sd).mean():.0%}")


if __name__ == "__main__":
    import multi
    kept = {}

    class Bare(multi.Scene):
        def all_moves(self, s, keep=None):
            return super().all_moves(s, kept)

    lab = Bare("11", ["run"], ("normal",), False, "l")
    print(report(rom(kept["run"][0], lab.b, 2 * M.STEP_T), True))

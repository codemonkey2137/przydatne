"""1つの型を着せて走らせ、揺れ・きつさ・硬い生地の量を測る"""
import numpy as np
import model as M, run as R, design, design_bra, design_soft

KIND = dict(sports=design, bra=design_bra, soft=design_soft)


CLOTH = 0.1195                               # 今のスポブラに近い型の生地の量 [m2]
CLOTH_ALL, AREA_BACK = 0.188, 0.058           # 背中まで一周する普通のスポブラの、生地の量と背中に当たる面積 [m2]（第6回）
AREA = 0.0772                                # 同じく、体を覆う面積 [m2]


class Lab:
    def __init__(self, quick=True, size="l", kind="sports"):
        self.kind = kind
        self.quick, self.dt, self.strides = quick, 5e-5 if quick else R.DT, 2 if quick else 5
        if quick:
            M.NX, M.NY = 55, 41
        M.set_size(size)
        self.b = M.Body()
        self.X = R.reference(self.b)
        self.lv = R.gravity_levels(self.b, self.X, self.dt)
        s = R.bare(self.b, self.X, self.dt)
        s.x.assign(self.lv[-1].astype(np.float32)); s.set(g=R.G, alpha=0.)
        self.none = R.measure(R.running(self.b, s, self.strides)[0], self.b, self.lv[-1])[0]

    def run(self, g, keep=False):
        d = KIND[self.kind].decode(g)
        s = R.dressed(self.b, self.X, self.lv, "bra" if self.kind == "bra" else "sports", 1.0, self.dt, d, self.quick)
        r = self.comfort(s, d)
        x0 = s.pos()
        fr, ch, pr = R.running(self.b, s, self.strides)
        p, ext, _ = R.measure(fr, self.b, self.lv[-1])
        r.update(ptp=[float(v) for v in p], cut=float(100 * (1 - np.linalg.norm(p) / np.linalg.norm(self.none))), ext=float(ext), peak=float(max(pr)))
        return (r, fr, ch, s, x0) if keep else r

    def comfort(self, s, d):
        """きつさ [kPa]：体を押す圧力（強く当たる所ほど重く数える2乗平均）、脇の帯、肩"""
        gm, x = s.garment, s.pos()
        p, a = s.press.numpy() / 1000, s.area_c
        ij, par = s.spr[0].numpy(), s.spr[1].numpy()
        f = np.maximum(par[:, 0] * (np.linalg.norm(x[ij[:, 0]] - x[ij[:, 1]], axis=1) - par[:, 1]), 0)
        ns = len(gm.strap_lines)
        strap = f[:ns].sum() / 2 / (gm.strap_w * 0.05) / 1000
        if not hasattr(self, "shown"):
            self.shown = True
            print(f"（生地の量 {(np.asarray(s.area_e[-len(gm.quad):]) * np.where(gm.part == 2, 2, 1)).sum() + 2 * gm.strap_w * 0.42:.4f} m2、覆う面積 {a.sum():.4f} m2）", flush=True)
        ends = gm.ends[0]
        tall = np.ptp(x[gm.nb + ends, 1])
        side = f[ns:][par[ns:, 3] == 1].sum() / 2 / tall / 0.13 / 1000        # 張力÷体の丸みの半径 13 cm
        if gm.back:                               # 背中まで一周する帯：脇の升の張力から
            B = gm.back; I, P = B["ids"], B["pos"]; ln = lambda Z: (np.linalg.norm(Z[:-1, 1] - Z[:-1, 0], axis=1) + np.linalg.norm(Z[1:, 1] - Z[1:, 0], axis=1)) / 2
            row = np.arange(len(I) - 1) * (I.shape[1] - 1)
            T = B["mat"][row, 0] * np.maximum(ln(x[I]) / (ln(P) * B["pre"][row, 0]) - 1, 0)
            side = (T * np.linalg.norm(np.diff(x[I[:, 0]], axis=0), axis=1)).sum() / tall / 0.13 / 1000
        ae = np.asarray(s.area_e[-len(gm.quad):])
        # 生地の量：本体（下の帯は2枚重ね）に、左右の肩ひも（前後あわせて約 42 cm ずつ）を足す
        if self.kind == "bra":                    # 普通のブラ：硬い生地の面積（重みは型の cost。前の3種類では発泡カップ 0.4・硬い織り 1）。ワイヤーは鋼 0.10・樹脂 0.05 とする（決めごと）
            cost = d.get("cost", [0., 0.4, 1.]); amount = [float(ae[gm.fabric == k].sum()) for k in range(len(cost) + 1)]
            use = float(np.dot([*cost, 0.], amount) / CLOTH) + 0.05 * d["wire"]
            if gm.back:                           # 背中の布は帯（最後の番号）に数える。背中の圧力も返す。ワイヤーの線と、カップの上の縁の浮きは記録だけ
                B = gm.back; nq = len(B["quad"]); amount[-1] += float(np.asarray(s.area_e[-len(gm.quad) - nq:-len(gm.quad)]).sum())
                nb = len(B["idx"]); pb, aw = s.bpress.numpy()[:nb] / 1000, np.asarray(s.back["area"])[:nb]
                w = p[np.concatenate([np.asarray(z) for z in gm.wire])] if d["wire"] else np.zeros(1); m = 15; rim = np.concatenate([np.arange(m * m * e + m * (m - 1), m * m * (e + 1)) for e in (0, 1)])
                return dict(body=float(np.sqrt((p ** 2 * a).sum() / AREA)), back=float(np.sqrt((pb ** 2 * aw).sum() / AREA_BACK)), side=float(side), strap=float(strap), hard=use, frac=[v / CLOTH_ALL for v in amount],
                            wire=[float(w.mean()), float(np.percentile(w, 95))], gape=float((p[rim] <= 0).mean()))
            return dict(body=float(np.sqrt((p ** 2 * a).sum() / AREA)), side=float(side), strap=float(strap), hard=use, frac=[v / CLOTH for v in amount])
        if self.kind == "soft":                   # 硬さに比例した減点。先端のまわり 25 mm は2倍、脇の上の縁は1.5倍（肌に障りやすい所。倍率は決めごと）
            C, ply = design_soft.COST, np.where(gm.part == 2, 2, 1)
            q = x[gm.nb + gm.quad].mean(1)
            near = np.min([np.linalg.norm(q - x[t], axis=1) for t in self.b.tip], axis=0)
            rows = np.arange(len(gm.quad)).reshape(22, -1)
            w = np.where(near < 0.025, 2.0, 1.0)
            w[rows[15:, :6].ravel()] = w[rows[15:, -6:].ravel()] = 1.5
            amount = np.bincount(gm.fabric, ae * ply, 6)
            use = float((ae * ply * w * C[gm.fabric]).sum() + 2 * gm.strap_w * 0.42 * C[d["strap"]]) / CLOTH
            amount[d["strap"]] += 2 * gm.strap_w * 0.42
            if gm.back:                           # 背中の布も数える。下の3段は2枚重ねの帯
                B = gm.back; fb = np.repeat(np.where(np.arange(22) < 3, d["band"], d.get("back", gm.fabric.reshape(22, -1)[:, 0])), B["ids"].shape[1] - 1)
                ab = np.asarray(s.area_e[-len(gm.quad) - len(fb):-len(gm.quad)]) * np.repeat(np.where(np.arange(22) < 3, 2, 1), B["ids"].shape[1] - 1)
                amount += np.bincount(fb, ab, 6); use = (use * CLOTH + float((ab * C[fb]).sum())) / CLOTH_ALL
                pb, aw = s.bpress.numpy() / 1000, np.asarray(s.back["area"]); nb = len(B["idx"])
                pb, aw = pb[:nb], aw[:nb]
                return dict(body=float(np.sqrt((p ** 2 * a).sum() / AREA)), back=float(np.sqrt((pb ** 2 * aw).sum() / AREA_BACK)), side=float(side), strap=float(strap), hard=use, frac=[float(v) / CLOTH_ALL for v in amount], cloth=float(amount.sum()), aback=float(aw.sum()))
            return dict(body=float(np.sqrt((p ** 2 * a).sum() / AREA)), side=float(side), strap=float(strap), hard=use, frac=[float(v) / CLOTH for v in amount])
        ply = np.where(gm.part == 2, 2, 1)
        amount = [float((ae * ply)[gm.fabric == k].sum()) for k in range(3)]
        amount[d["strap"]] += 2 * gm.strap_w * 0.42
        use = float(np.dot([0., 0.4, 1.], amount) / CLOTH)
        frac = [v / CLOTH for v in amount]
        # 面積で割ると、布を広げるだけで楽に見えてしまう。決まった面積で割る
        return dict(body=float(np.sqrt((p ** 2 * a).sum() / AREA)), side=float(side), strap=float(strap), hard=use, frac=frac)


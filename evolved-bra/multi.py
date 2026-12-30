"""左右差のある体と、いろいろな動作で1つの型を試す。左右の胸は別々に測る

  python multi.py quick 11     体 11 の、ブラなしの揺れを動作ごとに測る（fine なら細かい網目）
"""
import sys, time
import numpy as np
import model as M, run as R, evaluate as E

EVEN = "even"
DT_SCALE = 1.                                                # 時間刻みを細かくする確かめ用


def body_of(key):
    """'even' は左右同じ。数字は乱数の種（同じ数字なら、いつも同じ体）"""
    return (dict(M.EVEN), 0.) if key == EVEN else M.random_side(np.random.default_rng(int(key)))


def measure_lr(fr, b, stand):
    """最後の1周の、右と左それぞれの先端の動きの幅 [mm]（左右・上下・前後）。10 Hz の低域フィルターは実測と同じ扱い"""
    tr = fr[-M.FPS_STRIDE:][:, b.tip] - stand[b.tip]
    F = np.fft.rfft(tr, axis=0)
    f = np.arange(len(F)) / (2 * M.STEP_T)
    tr = np.fft.irfft(F / (1 + (f / 10) ** 4)[:, None, None], len(tr), axis=0)
    return np.ptp(tr, axis=0) * 1000, tr


SECT = ("上", "下", "内側", "外側")


class Root:
    """乳房の付け根（縁のまわり）を、左右それぞれ上・下・内側・外側に分け、皮膚と靱帯が引っぱられる強さを出す"""
    def __init__(self, b, X):
        self.b, self.X = b, X
        self.dN = R.quad_ref(X, b.quad)[0]
        rc, s, y = b._cell(b.r), b._cell(b.S), b._cell(b.Y)
        ring = (rc > 0.75) & (rc < 1.15)
        self.breast = rc < 1.0
        self.right = s < 0
        u, w = (np.abs(s) - M.C_S) / M.RA, y / np.where(y > 0, M.RB_U, M.RB_L)      # u は外側が正
        k = np.where(np.abs(w) > np.abs(u), np.where(w > 0, 0, 1), np.where(u < 0, 2, 3))
        self.cells = [[np.where(ring & (k == j) & (self.right == rt))[0] for j in range(4)] for rt in (True, False)]
        self.rad = [np.stack([np.where(s < 0, -u, u), w], 1) / np.maximum(np.hypot(u, w), 1e-9)[:, None]]
        lay = b.lay >= 3
        n = len(rc)
        self.hex = [[np.concatenate([np.where(lay)[0][np.isin(np.where(lay)[0] % n, c)]]) for c in side] for side in self.cells]
        self.fib, self.hdN = b.fibers(X), R.hex_ref(X, b.hex)[0].mean(1)

    def __call__(self, frames):
        """皮膚の張力 [N/m]・靱帯の応力 [MPa]（区画ごとの上位 10 % の平均、1周の最大）と、皮膚の伸びの最大 [%]"""
        h, k1, k2 = M.V["skin_h"] * 1e-3, M.V["skin_k1"] * 1e3, M.V["skin_k2"] * 1e3
        skin, lig, st = np.zeros((2, 4)), np.zeros((2, 4)), np.zeros(2)
        top = lambda v: np.sort(v)[-max(len(v) // 10, 1):].mean()
        for x in frames:
            F = np.einsum("eak,eqai->eqki", x[self.b.quad], self.dN)
            l = np.sqrt(np.linalg.eigvalsh(np.einsum("eqki,eqkj->eqij", F, F))[..., 1]).mean(1)
            T = h * (k1 * np.maximum(l - 1, 0) + (k2 - k1) * np.maximum(l - M.V["slack"], 0))
            G = np.einsum("eak,eai->eki", x[self.b.hex], self.hdN)
            f = np.linalg.norm(np.einsum("eki,ei->ek", G, self.fib), axis=1)
            S = M.V["lig_E"] * np.maximum(f - M.V["slack"], 0)
            for a in range(2):
                st[a] = max(st[a], 100 * (np.percentile(l[self.breast & (self.right == (a == 0))], 99) - 1))
                for j in range(4):
                    skin[a, j] = max(skin[a, j], top(T[self.cells[a][j]])); lig[a, j] = max(lig[a, j], top(S[self.hex[a][j]]))
        return dict(skin=np.round(skin, 2).tolist(), lig=np.round(lig, 3).tolist(), strain=np.round(st, 1).tolist())


class Lab(E.Lab):
    """1つの体。着せるのは1回で、そこから動作を続けて試す"""
    def __init__(self, key, moves, quick=True, kind="soft", size="l"):
        self.key, self.moves, self.kind = key, moves, kind
        self.quick, self.dt, self.strides = quick, (5e-5 if quick else R.DT) * DT_SCALE, 2 if quick else 5
        M.NX, M.NY = (55, 41) if quick else (75, 55)
        self.size = size; M.set_size(size)
        self.side, self.dv = body_of(key)
        self.side = self.fit(self.side)
        M.set_side(self.side); M.set_move("run")
        self.b = M.Body()
        self.X = R.reference(self.b)
        self.lv = R.gravity_levels(self.b, self.X, self.dt)
        self.shown = True
        s = R.bare(self.b, self.X, self.dt)
        s.x.assign(self.lv[-1].astype(np.float32)); s.set(g=R.G, alpha=0.)
        self.root = Root(self.b, self.X)
        self.none, self.none_load = self.all_moves(s)

    def fit(self, side):
        return side

    def all_moves(self, s, keep=None):
        x0, st = s.pos().astype(np.float32), s.stick.numpy() if s.strap else None
        out, load = {}, {}
        for m in self.moves:
            M.set_move(m)
            s.x.assign(x0); s.v.zero_()
            if st is not None:
                s.stick.assign(st)
            s.count = 0
            # はじめの1周は動き出し。1周は動作で長さが違う
            fr, ch, pr = R.running(self.b, s, self.strides)
            w, tr = measure_lr(fr, self.b, self.lv[-1])
            out[m] = w
            load[m] = self.root(fr[-M.FPS_STRIDE::3])
            if s.contact:                                    # 肌ずれ：布がいちばん近い肌の点に対して動く幅 [mm]（布全体の平均と、上位5%）
                nr, z = s.con[1].numpy(), fr[-M.FPS_STRIDE::3]
                a = np.linalg.norm(np.ptp(z[:, s.garment.nb:s.garment.nb + s.garment.n] - z[:, self.b.off + nr[:, 1] * M.NX + nr[:, 0]], axis=0), axis=1) * 1000
                if s.garment.ride:                           # 肩ひもの横ずれ：肩の上の点が、外向きに動く幅の最大 [mm]
                    q = s.garment.ride; top = [t for _, t in s.garment.strap_lines]; ax = np.array([q["ax"][0 if s.garment.strap_lines.index([n, t]) < len(s.garment.strap_lines) // 2 else 1] for n, t in s.garment.strap_lines])
                    load[m]["strap"] = round(float(np.ptp((z[:, top] * ax).sum(2), axis=0).max() * 1000), 2)
                load[m]["slip"] = [round(float(a.mean()), 2), round(float(np.percentile(a, 95)), 2)]
            if keep is not None:
                keep[m] = (fr[-M.FPS_STRIDE:], ch[-M.FPS_STRIDE:], tr)
        M.set_move("run")
        return out, load

    def test(self, g, keep=None):
        M.set_size(self.size); M.set_side(self.side); M.set_move("run")
        d = E.KIND[self.kind].decode(g)
        s = R.dressed(self.b, self.X, self.lv, "bra" if self.kind == "bra" else "sports", 1.0, self.dt, d, self.quick)
        r = self.comfort(s, d)
        w, r["load"] = self.all_moves(s, keep)
        r["w"] = {m: np.round(v, 2).tolist() for m, v in w.items()}
        if keep is not None:
            keep["s"] = s
        return r


def cut(w, none):
    """揺れの減少 %。3方向を合わせた幅で、右・左それぞれ"""
    return 100 * (1 - np.linalg.norm(w, axis=1) / np.linalg.norm(none, axis=1))


def ratio(w, none):
    """残った揺れの割合。左右の平均と、悪い側の値を半分ずつ"""
    k = np.linalg.norm(w, axis=1) / np.linalg.norm(none, axis=1)
    return .5 * k.mean() + .5 * k.max()


# 着ける人と着け方の条件。値の出どころは docs/REFERENCES.md と docs/PARAMETERS.md
#   scale 体積の倍率（ブラはもとの大きさのまま＝合わないサイズ）、V 組織の値の置き換え（年齢）、ほかは model.COND
AGED = dict(skin_h=1.40, skin_k1=7.0, skin_k2=250.0, slack=1.25, gland=1.5)      # 年齢を重ねた体（皮膚が薄く、伸びやすい）
COND = dict(
    normal=("ふつう", {}), sweat=("汗をかく", dict(fric=0.43)), worn=("へたった生地", dict(soft=0.92, slack=0.76)),
    breath=("深く息を吸う", dict(girth=0.030)), big=("サイズが小さい", dict(scale=1.20)), small=("サイズが大きい", dict(scale=0.83)), aged=("皮膚の支えが弱い体", dict(V=AGED)))


MOD = None                                                   # 試し用：型の値 d を書き換える関数。ふだんは使わない


class Scene(Lab):
    """体・運動・条件の1組。帯は背中まで一周する。条件は、どの型にも同じものを当てる"""
    def __init__(self, key, moves, cond=("normal",), quick=True, size="l", kind="soft"):
        c = {}
        for k in cond:
            c.update(COND[k][1])
        self.scale, self.v, self.girth = c.pop("scale", 1.), c.pop("V", {}), c.pop("girth", 0.)
        self.cond, self.names = c, cond
        M.RIDE = M.BACK = True
        self.keep = {k: M.V[k] for k in self.v}
        M.V.update(self.v); M.set_cond()
        super().__init__(key, moves, quick, kind, size)
        M.V.update(self.keep)
        # ブラは、左右が同じで条件も「ふつう」の体に合わせて縫う。着る体には合わせ直さない
        M.set_side(); b0 = M.Body(); self.sewn = (b0, R.gravity_levels(b0, R.reference(b0), self.dt))
        M.set_side(self.side)

    def fit(self, side):
        a, b = self.scale ** 0.2, self.scale ** 0.6
        return dict(side, width=tuple(w * a for w in side["width"]), out=tuple(o * b for o in side["out"]))

    def dress(self, g):
        import design_full as F, design_bra_full as W
        bra = len(g) == W.N; self.kind = "bra" if bra else "soft"            # 型の値の数で、普通のブラかスポブラかを見分ける
        M.set_size(self.size); M.set_side(self.side); M.set_move("run"); M.RIDE = M.BACK = True
        M.V.update(self.v); M.set_cond(self.cond)
        d = W.decode(g) if bra else F.decode(g if len(g) == F.N else F.from_soft(g))
        d = MOD(d) if MOD else d
        s = R.dressed(self.b, self.X, self.lv, "bra" if bra else "sports", 1.0, self.dt, d, self.quick, self.sewn)
        if self.girth:                                       # 息を吸った形できつさを測り、吐いて戻してから動く
            def to(a, b, n=12):
                s.set(alpha=20.)
                for u in np.linspace(a, b, n + 1)[1:]:
                    s.breathe(self.girth * u); s.run(int(0.008 / self.dt))
                s.run(int(0.06 / self.dt)); s.set(alpha=0.)
            to(0, 1); r = self.comfort(s, d); to(1, 0)
        else:
            r = self.comfort(s, d)
        return s, r

    def test(self, g, keep=None):
        try:
            s, r = self.dress(g)
            w, r["load"] = self.all_moves(s, keep)
        finally:
            M.V.update(self.keep); M.set_cond()
        r["w"] = {m: np.round(v, 2).tolist() for m, v in w.items()}
        if keep is not None:
            keep["s"] = s
        return r


def load_ratio(a, none):
    """付け根の皮膚の張力がブラなしの何倍か。左右それぞれ、いちばん強く引っぱられる区画で比べ、平均と悪い側を半分ずつ。
    靱帯はブラなしの走り以外ではたるんだままで、割合が決まらないので、値の記録だけにする"""
    k = np.max(a["skin"], axis=1) / np.max(none["skin"], axis=1)
    return float(.5 * k.mean() + .5 * k.max())


# 第6回（完成版）の学習に使う場面：(体の番号, 大きさ, 条件, {運動: 重み})。重みの合計は 1。体の番号は左右差を決める乱数の種
FINAL = [("11", "l", ("normal",), {"run": .25, "jump": .20}),
         ("14", "m", ("sweat", "worn", "breath"), {"fast": .20, "cut": .15}),
         ("23", "l", ("aged", "big"), {"down": .10, "bend": .10})]


class Final:
    """第6回の採点。3つの場面で着せて動かし、1つの点にまとめる"""
    def __init__(self, scenes=FINAL, quick=True):
        import design_full as F
        self.sc = [(Scene(k, list(w), c, quick, z), w) for k, z, c, w in scenes]
        self.std = None
        self.std = self.run(F.standard())["raw"]              # きつさ 1.0 の基準：同じ場面での普通のスポブラ

    def run(self, g):
        rs = [sc.test(g) for sc, _ in self.sc]
        both = lambda v: float(.5 * np.mean(v) + .5 * np.max(v))         # 平均と、いちばんつらい場面を半分ずつ
        raw = dict(body=both([np.sqrt((r["body"] ** 2 * E.AREA + r["back"] ** 2 * E.AREA_BACK) / (E.AREA + E.AREA_BACK)) for r in rs]),
                   side=both([r["side"] for r in rs]), strap=both([r["strap"] for r in rs]))
        out = dict(raw=raw, strap=raw["strap"], hard=float(np.mean([r["hard"] for r in rs])), frac=rs[0]["frac"], scene=[{k: r[k] for k in ("body", "back", "side", "strap", "w", "load", "wire", "gape") if k in r} for r in rs])
        from score import REF
        for k in ("body", "side"):
            out[k] = raw[k] / (self.std or raw)[k] * REF[k]
        each = [(a, ratio(np.array(r["w"][m]), sc.none[m]), load_ratio(r["load"][m], sc.none_load[m])) for (sc, w), r in zip(self.sc, rs) for m, a in w.items()]
        out["sway"] = float(100 * (1 - sum(a * u for a, u, _ in each)))
        out["root"] = float(100 * (1 - sum(a * v for a, _, v in each)))
        out["cut"] = .7 * out["sway"] + .3 * out["root"]
        return out


if __name__ == "__main__":
    M.RIDE = True
    quick = "fine" not in sys.argv
    for key in [a for a in sys.argv[2:] if a != "fine"] or [EVEN, "11", "12"]:
        t = time.time()
        lab = Lab(key, list(M.MOVES), quick)
        print(f"体 {key} 左が大きい割合 {lab.dv:+.0%} 硬さ右左 {lab.side['soft']}  {time.time() - t:.0f}秒")
        for m, w in lab.none.items():
            print(f"  {M.MOVES[m][0]:8s} 右 {np.round(w[0])} 合成 {np.linalg.norm(w[0]):.0f}｜左 {np.round(w[1])} 合成 {np.linalg.norm(w[1]):.0f} mm")
            L = lab.none_load[m]; print("       皮膚の張力 上下内外 N/m 右", np.round(L["skin"][0]), "左", np.round(L["skin"][1]), "靱帯 MPa 右", np.round(L["lig"][0], 2), "左", np.round(L["lig"][1], 2), "皮膚の伸び%", L["strain"], flush=True)

"""胸部の形・材料・走りの動き・ブラ。長さは m、x=左右 y=上 z=前"""
import numpy as np

from materials import V, FAT, RHO, SLIDE_E, K_BULK, WIRE_EI, CUP_H, FOAM_M, SHOULDER_P, CUPS

NX, NY = 75, 55                  # 皮膚の面の節点数（左右・上下）
LAYERS = 9                       # 奥から 筋肉2・すべる層1・脂肪と乳腺6
PEAR = 2.0                         # 上側を薄くする度合い（0 で上下とも同じ丸み、大きいほどしずく形）
FULL = 0.3                         # 下側をふっくらさせる度合い（0 で上下とも同じ丸み）
DROOP = 0.022                      # 立ったときに先端が下がっている量 [m]（大のとき）
TH = 1.65                        # 胸郭の回り込みの半角
Y0, Y1 = -0.180, 0.215
C_S, RA, RB_U, RB_L, H = 0.090, 0.082, 0.105, 0.090, 0.052
BRA0 = (0.069, 0.080, 0.061)       # ブラの上の縁と帯の高さを決めたときの体（横・上・下の半径）
SIDE_S = 0.185                     # 前の布の脇の端（横まわりの長さ [m]）。この先は背中の布
FPS_STRIDE = 60

# 胸の大きさ：乳房の底の幅・高さの倍率と、前への出っぱり [m]。
# 体積は女性 356 人の計測の四分位（310・515 mL）と、最初から使っている 770 mL。
# 体積とよく連れ立って変わるのは底の幅より出っぱりなので（相関 0.60 と 0.96）、幅は体積の 0.2 乗だけ変える
SIZES = dict(s=("小", 0.834, 0.0216), m=("中", 0.922, 0.0357), l=("大", 1.0, 0.052))
BASE = (RA, RB_U, RB_L)

# 着けたときの条件（第6回で追加）。初めの値なら、これまでと同じ計算
#   fric 肌と布の摩擦（汗で上がる）、soft 生地の硬さの倍率・slack 締め付けの倍率（どちらも生地のへたり）、
#   girth 息を吸ったときに胸まわりが増える長さ [m]。BACK=True で、帯を背中まで一周させて摩擦だけで載せる
NORMAL = dict(fric=None, soft=1., slack=1., girth=0.)
COND, BACK = dict(NORMAL), False


def set_cond(d=None):
    COND.clear(); COND.update(NORMAL); COND.update(d or {})


def fric():
    return V["fric"] if COND["fric"] is None else COND["fric"]


# 左右の体の違い（右, 左）。width 底の幅の倍率、out 前への出っぱりの倍率、soft 脂肪・乳腺の硬さの倍率、dy 高さのずれ [m]。ブラは左右同じ形のまま着せる
EVEN = dict(width=(1., 1.), out=(1., 1.), soft=(1., 1.), dy=(0., 0.))
SIDE = dict(EVEN)


def set_side(d=None):
    SIDE.clear(); SIDE.update(EVEN); SIDE.update(d or {})


def random_side(rng):
    """左右の体積差は平均 16 %・標準偏差 12.7 %（健康な女性 100 人）。どちらが大きいかは半々。
    硬さの差（標準偏差 15 %）と高さのずれ（同 3 mm）は、数値の分布が見つからず置いた仮定"""
    k = (12.7 / 16) ** -2                                    # 0 以上で同じ平均とばらつきになるガンマ分布
    dv = min(rng.gamma(k, 0.16 / k), 0.45) * rng.choice([-1, 1])
    v = np.array([1 - dv / 2, 1 + dv / 2])
    v = 1 + (v - 1) * 1.155                                  # 皮膚の下の一定の厚みの分を見込む（できた体の体積差が狙いに合う倍率）
    w = v ** 0.2                                             # 大きさ違いと同じく、底の幅は体積の 0.2 乗、残りは出っぱり
    f = np.exp(np.clip(rng.normal(0, 0.15), -.3, .3) * np.array([-.5, .5]))
    dy = np.clip(rng.normal(0, 0.003), -.006, .006) * np.array([-.5, .5])
    r = lambda a: tuple(round(float(x), 5) for x in a)
    return dict(width=r(w), out=r(v / w ** 2), soft=r(f), dy=r(dy)), float(dv)


def set_size(k):
    global RA, RB_U, RB_L, H
    _, f, H = SIZES[k]
    RA, RB_U, RB_L = [v * f for v in BASE]


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def chest(th, y):
    a = 0.150 - 0.10 * np.maximum(y - 0.03, 0) + 0.02 * np.minimum(y, 0)
    b = 0.105 - 0.42 * np.maximum(y - 0.02, 0) ** 1.0 * smooth((y - 0.0) / 0.08) * 0.8
    return np.stack([a * np.sin(th), y, b * np.cos(th)], -1)


def nrm(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


class Body:
    def __init__(self):
        self.nx, self.ny, self.nl = NX, NY, LAYERS + 1
        u = np.linspace(-1, 1, NX)
        th = TH * (u - 0.045 * np.sin(2 * np.pi * u))       # 胸のところを少し細かく
        yy = np.linspace(Y0, Y1, NY)
        Tm, Ym = np.meshgrid(th, yy)
        B = chest(Tm, Ym)
        e = 1e-4
        N = nrm(np.cross(chest(Tm + e, Ym) - chest(Tm - e, Ym), chest(Tm, Ym + e) - chest(Tm, Ym - e)))
        s = Tm * 0.135                                       # 横まわりの長さ
        self.S, self.Y = s, Ym
        T = np.zeros_like(s)
        D = N.copy()
        self.r = np.full(s.shape, 9.)
        for e, sg in enumerate((-1, 1)):
            kw, H1 = SIDE["width"][e], H * SIDE["out"][e]
            y1 = Ym - SIDE["dy"][e]
            ds = (s - sg * C_S) / (RA * kw)
            dy = y1 / (np.where(y1 > 0, RB_U, RB_L) * kw)
            r = np.sqrt(ds ** 2 + dy ** 2)
            self.r = np.minimum(self.r, r)
            h = np.clip(1 - r ** 2, 0, 1) ** (0.72 + PEAR * np.clip(dy, 0, 1) - FULL * np.clip(-dy, 0, 1)) * H1
            T = np.maximum(T, h)
            nc = nrm(np.array([sg * 0.50, -0.02, 0.85]))
            w = (smooth(h / H1) * 0.7)[..., None]
            D = nrm(D * (1 - w) + nc * w)
        for _ in range(2):                                   # 付け根をなめらかに
            T[1:-1, 1:-1] = (4 * T[1:-1, 1:-1] + T[:-2, 1:-1] + T[2:, 1:-1] + T[1:-1, :-2] + T[1:-1, 2:]) / 8
        X = np.zeros((self.nl, NY, NX, 3))
        fat = 0.012 + T
        for k in range(self.nl):
            if k <= 2:
                X[k] = B + N * (0.004 * k)
            else:
                base = B + N * 0.011
                f = (k - 3) / (LAYERS - 3)
                X[k] = base + (N * (1 - f) + D * f) * (fat * f)[..., None]
                X[k][..., 1] -= DROOP * (H / 0.052) * f ** 2 * T / H       # 立ったときの少し下がった形
        self.stand = X.reshape(-1, 3)
        I = lambda k, j, i: (k * NY + j) * NX + i
        k, j, i = [z.ravel() for z in np.meshgrid(np.arange(LAYERS), np.arange(NY - 1), np.arange(NX - 1), indexing="ij")]
        self.hex = np.stack([I(k, j, i), I(k, j, i + 1), I(k, j + 1, i + 1), I(k, j + 1, i),
                             I(k + 1, j, i), I(k + 1, j, i + 1), I(k + 1, j + 1, i + 1), I(k + 1, j + 1, i)], 1)
        self.off = I(LAYERS, 0, 0)
        j, i = [z.ravel() for z in np.meshgrid(np.arange(NY - 1), np.arange(NX - 1), indexing="ij")]
        o = LAYERS
        self.quad = np.stack([I(o, j, i), I(o, j, i + 1), I(o, j + 1, i + 1), I(o, j + 1, i)], 1)
        # 組織の割り当て 0脂肪 1乳腺 2大胸筋 3ほかの筋肉 4すべる層
        lay = np.repeat(np.arange(LAYERS), (NY - 1) * (NX - 1))
        rc = self._cell(self.r)
        yc = self._cell(self.Y)
        rc, yc = np.tile(rc, LAYERS), np.tile(yc, LAYERS)
        t = np.zeros(len(self.hex), int)
        t[(lay >= 4) & (lay <= 7) & (rc < 0.62)] = 1
        t[lay < 2] = np.where(yc[lay < 2] > -0.045, 2, 3)
        t[lay == 2] = 4
        self.tissue, self.lay = t, lay
        # 靱帯が密な所：第5肋骨の高さの水平中隔（奥から先端へ）、乳房の縁（内外側の靱帯）、下溝
        self.dense = (lay >= 3) & (((np.abs(yc + 0.008) < 0.005) & (rc < 1))
                                   | ((rc > 0.85) & (rc < 1.12) & ((lay <= 4) | (yc < -0.03))))
        g = np.zeros((self.nl, NY, NX), bool)
        g[0] = True
        g[:, 0] = g[:, -1] = True
        g[:, :, 0] = g[:, :, -1] = True
        self.fixed = g.ravel()
        # 先端の節点（右左）と、乳房の範囲の要素
        sk = self.stand[self.off:].reshape(NY, NX, 3)
        self.tip = [self.off + np.argmin(((s - sg * C_S) / RA) ** 2 + ((Ym - SIDE["dy"][e]) / RB_L) ** 2) for e, sg in enumerate((-1, 1))]
        self.breast = (rc < 1) & (lay >= 3)
        self.side = np.tile(self._cell(self.S), LAYERS) > 0
        self.skin0 = sk

    @staticmethod
    def _cell(a):
        return ((a[1:, 1:] + a[:-1, 1:] + a[1:, :-1] + a[:-1, :-1]) / 4).ravel()

    def materials(self):
        """要素ごとの C10 C01 C11 C20 C02 体積弾性率 粘り 靱帯の硬さ たるみ、と密度"""
        t, n = self.tissue, len(self.tissue)
        rho_min = 950.
        C = np.zeros((n, 5))
        fat = np.array(FAT) * V["fat"]
        C[t == 0] = fat
        C[t == 1] = fat * V["gland"]
        C[(t == 2) | (t == 3), 0] = V["muscle"] * 1000 / 6
        C[t == 4, 0] = SLIDE_E / 6
        if SIDE["soft"] != (1., 1.):
            m = (t == 0) | (t == 1)
            C[m] *= np.where(self.side, SIDE["soft"][1], SIDE["soft"][0])[m, None]
        # 粘り [Pa s]。皮膚と靱帯の分も含めた胸全体の減衰として与える。薄い要素では計算が不安定にならない上限まで
        x = self.stand[self.hex]
        h = np.linalg.norm(x[:, 4:] - x[:, :4], axis=2).min(1)
        eta = np.minimum(np.where(t == 1, 1.5, 1.0) * V["visc"], rho_min * h ** 2 / (16 * 4e-5))
        kf = np.where(self.lay >= 3, V["lig_E"] * 1e6 * V["lig_phi"], 0.)
        kf = kf * np.where(self.dense, V["septum"], 1.)
        rho = np.array([RHO[k] for k in ("fat", "gland", "muscle", "muscle", "slide")])[t]
        return np.column_stack([C, np.full(n, K_BULK), eta, kf, np.full(n, V["slack"])]), rho

    def fibers(self, X):
        h = X[self.hex]
        return nrm(h[:, 4:].mean(1) - h[:, :4].mean(1))

    def skin_mat(self):
        h, k1, k2 = V["skin_h"] * 1e-3, V["skin_k1"] * 1e3, V["skin_k2"] * 1e3
        return np.tile([k1 * h, max(k2 - k1, 0) * h, V["slack"], 0.05], (len(self.quad), 1))

    def skin_comp(self):
        # 柔らかい土台に貼りついた膜がしわになるひずみ 0.52 (E土台/E膜)^(2/3)
        k1 = V["skin_k1"] * 1e3
        e = min(0.52 * (912. * V["fat"] / k1) ** (2 / 3), 0.5)
        return np.tile([1.0, k1 * V["skin_h"] * 1e-3 * e], (len(self.quad), 1))

    def ij(self, s, y):
        """(横まわり, 高さ) → 皮膚の網目の上の位置"""
        i = np.interp(s, self.S[0], np.arange(NX))
        j = np.interp(y, self.Y[:, 0], np.arange(NY))
        return np.stack([i, j], -1)

    def on_skin(self, X, ij, gap):
        sk = X[self.off:self.off + NX * NY].reshape(NY, NX, 3)
        gi = np.gradient(sk, axis=1)
        gj = np.gradient(sk, axis=0)
        n = nrm(np.cross(gi, gj))
        i0 = np.clip(ij[:, 0].astype(int), 0, NX - 2)
        j0 = np.clip(ij[:, 1].astype(int), 0, NY - 2)
        a, b = (ij[:, 0] - i0)[:, None], (ij[:, 1] - j0)[:, None]
        q = lambda F: ((1 - a) * (1 - b) * F[j0, i0] + a * (1 - b) * F[j0, i0 + 1]
                       + (1 - a) * b * F[j0 + 1, i0] + a * b * F[j0 + 1, i0 + 1])
        return q(sk) + gap * nrm(q(n))


# ---- 走り（時速10km） ----
STEP_T = 0.36                                 # 1歩の時間（1分に約167歩）
NOTCH = np.array([0, 0.165, 0.08])            # 胸骨の上端（胴の上下を測った所）
MU_SIDE, MU_FWD = 0.10, 0.25                  # 地面反力の左右・前後の最大（体重比、一般的な値）


# 動作ごとの胴の動き。step 1歩の秒、force 片足の床反力（着地から離れるまでを 0〜1 とした時刻と、体重比）、stance 足が着いている割合（1周に対して）、
# 角度は片側 [度]、lean 前へ傾いたままの分、mu 床反力の左右・前後の最大（体重比）、girdle 肩の動きの倍率。
# run（時速 10 km）だけは、これまでどおり materials.py の値と run_motion の作りを使う
# 歩く：体の中心は上下・左右とも約 5 cm 動く（自然な速さの歩き、J Biomech 2014 の要旨）。床反力の形で動かし、幅をこれに合わせる
WALK = dict(step=0.52, rise=50., sway=50., stance=0.62, force=[(0, 0), (.06, .45), (.22, 1.13), (.50, .75), (.78, 1.10), (.93, .45), (1, 0)], yaw=3.7, roll=2.5, pitch=1.5, lean=3., mu=(.05, .18), girdle=.6)
MOVES = {
    "walk": ("歩く", WALK),
    "up": ("階段を上る", dict(step=60 / 102.5, stance=0.64, force=[(0, 0), (.08, .50), (.25, 1.12), (.50, .75), (.78, 1.20), (.93, .50), (1, 0)], yaw=4., roll=3.5, pitch=4.5, lean=8., mu=(.05, .08), girdle=.6)),
    "down": ("階段を下りる", dict(step=60 / 110.6, stance=0.61, force=[(0, 0), (.06, .70), (.17, 1.55), (.42, .80), (.72, .92), (.92, .50), (1, 0)], yaw=4., roll=3.5, pitch=2.5, lean=3., mu=(.06, .10), girdle=.6)),
    # その場で続けて跳ぶ。実際の着地は左右でそろわないので、1回ごとに向きの変わる傾き・ねじれ 3 度と、横の力（体重の 0.05 倍）を入れる（どちらも仮定）。着いている 0.36 秒・宙にいる 0.30 秒（高さ約 11 cm）は仮定
    "jump": ("ジャンプ", dict(step=0.66, stance=0.36 / 1.32, force=[(0, 0), (.08, .95), (.26, 3.0), (.45, 2.5), (.68, 2.3), (.90, .8), (1, 0)], yaw=3., roll=3., pitch=4., lean=5., mu=(.05, .05), girdle=0.)),
    "jog": ("ゆっくり走る", dict(step=60 / 164, contact=0.29, yaw=11.0, rise=100., mu=(.09, .20), girdle=.9)),
    "run": ("走る", None),
    "fast": ("速く走る", dict(step=60 / 176, contact=0.235, yaw=13.8, rise=95., mu=(.11, .30), girdle=1.1)),
    # 左右へ踏み切って切り返し続ける。1歩 0.48 秒・着いている 0.36 秒、横の力 体重の 0.6 倍、傾き 8 度は仮定（女性の胴の実測値が見つからなかった）
    "cut": ("横へ切り返す", dict(step=0.48, rise=80., stance=0.375, force=[(0, 0), (.15, 1.0), (.45, 2.0), (.75, 1.5), (.93, .5), (1, 0)], yaw=7., roll=8., pitch=3., lean=10., mu=(.6, .05), girdle=.8)),
    # 前へ 35 度かがんだまま歩く。角度は決めごと
    "bend": ("前かがみで歩く", dict(WALK, lean=35.)),
    "quick": ("小刻みに走る", dict(step=0.36 / 1.1, contact=0.245, yaw=12.4, rise=84., mu=(.10, .25), girdle=1.)),
}
MOVE, SPEED_KEEP = "run", {}


def set_move(k):
    """動作を選ぶ。1周の時間などを使うほかの所のために、STEP_T と V も切り替える"""
    global MOVE, STEP_T, MU_SIDE, MU_FWD
    if not SPEED_KEEP:
        SPEED_KEEP.update(STEP_T=STEP_T, mu=(MU_SIDE, MU_FWD), V={i: V[i] for i in ("contact", "yaw", "rise")})
    MOVE, d = k, MOVES[k][1] or {}
    STEP_T = round(d.get("step", SPEED_KEEP["STEP_T"]) / 0.006) * 0.006;   # 1周を 60 こまで割り切れる長さにそろえる
    MU_SIDE, MU_FWD = d.get("mu", SPEED_KEEP["mu"])
    V.update(SPEED_KEEP["V"])
    if "force" not in d:
        V.update({i: d[i] for i in ("contact", "yaw", "rise") if i in d})


def soft_curve(x, pts):
    """点をなめらかに結ぶ（行き過ぎない3次曲線）"""
    px, py = np.array(pts, float).T
    h, d = np.diff(px), np.diff(py) / np.diff(px)
    m = np.zeros(len(px))
    for i in range(1, len(px) - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    i = np.clip(np.searchsorted(px, x, "right") - 1, 0, len(h) - 1)
    u = (x - px[i]) / h[i]
    y = ((1 + 2 * u) * (1 - u) ** 2 * py[i] + u * (1 - u) ** 2 * h[i] * m[i] + u * u * (3 - 2 * u) * py[i + 1] + u * u * (u - 1) * h[i] * m[i + 1])
    return np.where((x < 0) | (x > 1), 0., y)


def step_motion(dt, total, ramp=0.7):
    """歩く・階段。両足の床反力を足して体重を引き、2回積分して体の上下を出す（平均が体重になるようそろえる）。
    階段で一定の速さで上がる・下がる分は、揺れに効かないので動きに入れない"""
    d, T, g = MOVES[MOVE][1], STEP_T, 9.81
    PIVOT = np.array([0, -V["pivot"], -0.05])
    n = int(round(total / dt)) + 2
    t = np.arange(n) * dt
    N = 8000
    ph = np.linspace(0, 1, N, endpoint=False)
    a = np.zeros((3, N))
    f0 = None
    for foot, off in ((1., 0.), (-1., .5)):                  # 左足が先（左は +x）
        u = ((ph - off) % 1) / d["stance"]
        f = soft_curve(u, d["force"])
        on = u < 1
        a[1] += f
        a[0] += -foot * d["mu"][0] * np.where(on, np.sin(np.pi * np.clip(u, 0, 1)), 0)
        a[2] += -d["mu"][1] * np.where(on, np.sin(2 * np.pi * u), 0)
    a[1] /= a[1].mean()
    a *= g; a[1] -= g
    c = np.fft.rfft(a, axis=1) / N * 2
    w0, p = np.pi / T, np.zeros((n, 3))
    for k in range(1, 25):
        p += np.real(-c[:, k] / (k * w0) ** 2 * np.exp(1j * k * w0 * t)[:, None])
    one = slice(0, int(round(2 * T / dt)))
    for k, name in ((1, "rise"), (0, "sway")):
        if name in d:
            p[:, k] *= d[name] / 1000 / np.ptp(p[one, k])
    r = np.pi / 180
    mid = d["stance"] * T                                    # 着いている時間の真ん中
    env = smooth(t / ramp)[:, None]
    rot = np.stack([d.get("lean", 0) * r + d["pitch"] * r * np.cos(2 * w0 * (t - mid)), d["yaw"] * r * np.cos(w0 * t), -d["roll"] * r * np.cos(w0 * (t - mid))], 1) * env
    return pose(p * env, rot, PIVOT, dt)


def pose(p, r, PIVOT, dt):
    """体の中心の動き p に、腰まわりの回転 r を重ねて、胸郭の位置・向き・速さ・回る速さにする"""
    a = np.linalg.norm(r, axis=1, keepdims=True)
    q = np.concatenate([r * np.where(a > 1e-9, np.sin(a / 2) / np.maximum(a, 1e-12), 0.5), np.cos(a / 2)], 1)
    u = 2 * np.cross(q[:, :3], np.broadcast_to(PIVOT, (len(p), 3)))
    p = p + PIVOT - (PIVOT + q[:, 3:] * u + np.cross(q[:, :3], u))
    v = np.gradient(p, dt, axis=0)
    q2 = np.roll(q, -1, 0)
    q2[-1] = q[-1]
    return p, q, v, 2 * qmul(q2, q * [-1, -1, -1, 1])[:, :3] / dt


def run_motion(dt, total, ramp=0.7):
    if "force" in (MOVES[MOVE][1] or {}):
        return step_motion(dt, total, ramp)
    return stride_motion(dt, total, ramp)


def stride_motion(dt, total, ramp=0.7):
    """胸郭の位置と向きの表。
    体の中心の動きは地面反力から求める：空中では自由落下、着地中は上向きの半波、
    左右は着いた足の側から内側へ、前後は前半で減速・後半で加速。
    それに胸郭のねじれ・傾き（実測の角度）を腰まわりの回転として重ねる。
    胴は手足と逆向きに動く分だけ体の中心より大きく上下するので、上下は胸骨の上端の実測の幅になるよう伸ばす"""""
    T, tc, g = STEP_T, V["contact"], 9.81
    PIVOT = np.array([0, -V["pivot"], -0.05])
    n = int(round(total / dt)) + 2
    t = np.arange(n) * dt
    N = 8000
    ph = np.linspace(0, 2 * T, N, endpoint=False)
    p1 = ph % T
    on = p1 < tc
    foot = np.where(ph < T, 1.0, -1.0)                      # 左足が先（左は +x）
    hs = np.where(on, np.sin(np.pi * p1 / tc), 0)
    ay = g * T * np.pi / (2 * tc) * hs - g
    ax = -foot * MU_SIDE * g * hs                           # 左足で着くと体は右へ押される
    az = np.where(on, -MU_FWD * g * np.sin(2 * np.pi * p1 / tc), 0)
    w0 = np.pi / T
    c = np.fft.rfft(np.stack([ax, ay, az]), axis=1) / N * 2
    p = np.zeros((n, 3))
    for k in range(1, 25):
        p += np.real(-c[:, k] / (k * w0) ** 2 * np.exp(1j * k * w0 * t)[:, None])
    d = np.pi / 180
    mid = tc / 2
    env = smooth(t / ramp)[:, None]
    yaw = V["yaw"] * d * np.cos(w0 * t)                     # 左足が着くとき右肩が前（腕の振りと同じ向き）
    rol = -V["roll"] * d * np.cos(w0 * (t - mid))           # 着いている足の側へ傾く
    pit = V["pitch"] * d * np.cos(2 * w0 * (t - mid))       # 着地の中ほどで前へ傾く
    m = min(int(round(2 * T / dt)), n)                      # 1周のあいだの胸骨の上端の高さ（傾きの分）
    arm = NOTCH - PIVOT
    tilt = arm[1] * np.cos(pit[:m]) * np.cos(rol[:m]) - arm[2] * np.sin(pit[:m])
    lo, hi = 0.3, 3.0
    for _ in range(30):
        k = (lo + hi) / 2
        lo, hi = (k, hi) if np.ptp(k * p[:m, 1] + tilt) < V["rise"] / 1000 else (lo, k)
    p[:, 1] *= k
    r = np.stack([pit, yaw, rol], 1) * env
    return pose(p * env, r, PIVOT, dt)


def qmul(a, b):
    av, aw, bv, bw = a[:, :3], a[:, 3:], b[:, :3], b[:, 3:]
    return np.concatenate([aw * bv + bw * av + np.cross(av, bv), aw * bw - np.sum(av * bv, 1, keepdims=True)], 1)


GIRDLE_ON = True                             # 肩ひもを肩に載せたとき、肩の動きも入れる
RIDE = False                                 # True：肩ひもを肩に載せる（貼り付けない）。False：第3回までの、肩の決まった点を通るばね
SH_R, SH_SLOPE = 0.065, 14.0                 # 肩の丸みの半径 [m] と、外へ下がる角度 [度]。体の形（web/data/body.json）の x 85〜145 mm で測った
SH_O = (0.088, 0.139, -0.033)                # その丸みの中心（肩ひもの通る所）
GIRDLE = dict(fwd=0.006, lag=14, lift=0.007, arm_lag=38)     # 胴に対する肩の動き。見た目（web/viewer.js の GAIT）と同じ


def girdle(dt, total, ramp=0.7):
    """胴に対する左右の肩のずれと速さ。腕と一緒に前後し、腕を引くときに上がる"""
    n = int(round(total / dt)) + 2
    t = np.arange(n) * dt; w = np.pi / STEP_T * t
    env = smooth(t / ramp) * (MOVES[MOVE][1] or {}).get("girdle", 1.)
    u = np.zeros((n, 2, 3))
    for k, s in enumerate((-1, 1)):
        c, d = -s * np.cos(w - np.radians(GIRDLE["arm_lag"])), -s * np.cos(w - np.radians(GIRDLE["lag"]))
        u[:, k, 2], u[:, k, 1] = GIRDLE["fwd"] * d * env, GIRDLE["lift"] * (1 - c) / 2 * env
    return u, np.gradient(u, dt, axis=0)


def to_chest(x, p, q):
    """世界の座標 → 胸郭にのった座標"""
    r = x - p
    u, w = -q[:3], q[3]
    t = 2 * np.cross(u, r)
    return r + w * t + np.cross(u, t)


# ---- 背中の面 ----
def table(T, ys, ts, y, a):
    """背中の面の半径。高さ y と、体の軸まわりの角度 a から"""
    j = np.clip((y - ys[0]) / (ys[1] - ys[0]), 0, len(ys) - 1.001); i = np.clip((a - ts[0]) / (ts[1] - ts[0]), 0, len(ts) - 1.001)
    J, I = j.astype(int), i.astype(int); q, p = j - J, i - I
    return (T[J, I] * (1 - p) + T[J, I + 1] * p) * (1 - q) + (T[J + 1, I] * (1 - p) + T[J + 1, I + 1] * p) * q


def back_table(G, L0, R0):
    """成人女性の標準体型の背中（data/back.json）を、脇で計算の体の面へなめらかにつなぐ"""
    global _BACK
    if "_BACK" not in globals():
        import json
        from pathlib import Path
        _BACK = json.loads((Path(__file__).parent / "data/back.json").read_text("utf8"))
    ys, ts, T = np.array(_BACK["y"]), np.array(_BACK["t"]), np.array(_BACK["r"]).copy()
    for nodes, sg in ((L0, 1), (R0, -1)):
        P = G[nodes]; a = np.arctan2(P[:, 0], P[:, 2]).mean() % (2 * np.pi)
        o = np.argsort(P[:, 1]); r = np.interp(ys, P[o, 1], np.hypot(P[o, 0], P[o, 2])) - 0.0008
        base = np.array([np.interp(a, ts, row) for row in T])
        w = np.clip(1 - sg * (ts - a) / 0.45, 0, 1) ** 2
        T += np.minimum(w, 1)[None] * (r - base)[:, None]
    return T, ys, ts


# ---- ブラ ----
HOOK_K = 5.0e3                           # ホックの所の引っぱり硬さ [N/m]（帯のおよそ5倍で、ほぼ伸びない。仮定）
SEAM = True                            # 普通のブラの帯の縁をカップの縁に合わせ、隙間なく縫う。False は前の作り（約 1 cm 離れた縁どうしをばねでつなぐ）
LIFT = dict(bra=0.025, sports=0.025)   # 縫った形の先端の高さ（立った形からの持ち上げ m、設計値として置いた）
# 進化で使う実在の編み生地：ヤング率 [Pa]、厚さ [m]、重さ [kg/m2]（Liu ら 表1 の F5・F1・F4）
FABRICS = [(0.6328e6, 0.811e-3, 0.2515), (1.6761e6, 0.804e-3, 0.2309), (3.1025e6, 0.822e-3, 0.3056)]


class Garment:
    """節点は皮膚の網目の上の (i,j) で置く。anchor は胸郭にのった固定点"""

    def __init__(self, body, kind, tight=1.0, design=None):
        """design: 進化で決めた型（design.py の decode）。スポブラの形を元に、生地の配置や寸法を変える"""
        self.kind, self.design = kind, design
        d = design or {}
        ij, quads, part, spr, par, anc = [], [], [], [], [], []
        n = 0
        grid = lambda a, b, o: np.array([[o + j * a + i, o + j * a + i + 1, o + (j + 1) * a + i + 1, o + (j + 1) * a + i]
                                         for j in range(b - 1) for i in range(a - 1)])
        self.wire = []
        self.wire_k = (0.0, 0.05, 1.0)[d.get("wire", 2)]        # なし・樹脂・鋼
        self.strap = []          # (布の節点, 固定点の番号)
        smax = min(body.S[0, -2], SIDE_S)
        up, dn = RB_U / BRA0[1], BRA0[2] - RB_L              # 大きさに合わせて、上の縁と下の帯の高さを変える
        if kind == "bra":
            m = 15
            cups = []
            for sg in (-1, 1):
                a, b = np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, m))
                u = a * np.sqrt(1 - b * b / 2)
                w = b * np.sqrt(1 - a * a / 2)
                # 3/4カップ：上は中央寄りが低く、肩ひもの所が高い
                top = d.get("cup_top", 0.62) + d.get("cup_slope", 0.16) * np.clip(u * sg, -1, 1)
                y = np.where(w > 0, w * top * RB_U, w * RB_L * 1.0)
                s = sg * C_S + u * RA * 1.0
                ij.append(body.ij(s.ravel(), y.ravel()))
                quads.append(grid(m, m, n))
                part += [0] * (m - 1) ** 2
                edge = [(i, 0) for i in range(m)] + [(m - 1, j) for j in range(1, m)] + [(0, j) for j in range(1, m)]
                sel = [n + j * m + i for i, j in edge if w[j, i] < 0.25]
                sel.sort(key=lambda q: np.arctan2(u.ravel()[q - n], -w.ravel()[q - n]))
                self.wire.append(sel)
                cups.append((n, u, w))
                ti = int(np.argmin((u[-1] - sg * d.get("strap_pos", 0.35)) ** 2))
                ti = min(max(ti, 1), m - 2)
                self.strap.append([n + (m - 1) * m + ti + q for q in (-1, 0, 1)])
                n += m * m
            # 下の帯と中央
            a, b = 65, 13 if SEAM else 9
            s, y = np.meshgrid(np.linspace(-smax, smax, a), np.linspace(-RB_L - d["drop"] if "drop" in d else -0.108 + dn, d.get("band_top", -0.028) + dn / 2, b))      # drop：カップの下端から帯の下の縁までの長さ
            keep = np.zeros(((b - 1), (a - 1)), bool)
            sc, yc = (s[1:, 1:] + s[:-1, :-1]) / 2, (y[1:, 1:] + y[:-1, :-1]) / 2
            r = np.minimum(np.hypot((sc - C_S) / RA, yc / RB_L), np.hypot((sc + C_S) / RA, yc / RB_L))
            keep = r > (1.0 if SEAM else 1.02)
            keep &= SEAM | (yc < -0.062 + dn) | (np.abs(sc) < 0.03) | (np.abs(sc) > C_S + RA * .8)
            g = grid(a, b, 0)[keep.ravel()]
            used = np.unique(g)
            self.seam = []
            if SEAM:                                         # カップと接する節点を、カップの縁の楕円の上へ寄せる
                hit = np.intersect1d(used, np.unique(grid(a, b, 0)[(r <= 1.0).ravel()]))
                S1, Y1 = s.ravel(), y.ravel()                # s, y と同じ配列を書き換える
                for v in hit:
                    c0 = C_S if S1[v] > 0 else -C_S; p = np.array([(S1[v] - c0) / RA, Y1[v] / RB_L]); p /= np.linalg.norm(p)
                    S1[v], Y1[v] = c0 + p[0] * RA, p[1] * RB_L
                for z in [*g, *g]:                           # 縁に3点が並ぶ升は、まん中の角が折れるので 1.5 mm ふくらませる（その分だけカップに重なる。縫いしろの代わり）
                    if np.isin(z, hit).sum() == 3:
                        k = int(np.where(~np.isin(z, hit))[0][0]); o, m1, m2, c1 = z[k], z[(k + 1) % 4], z[(k + 3) % 4], z[(k + 2) % 4]
                        f = np.array([(S1[m1] + S1[m2]) / 2, (Y1[m1] + Y1[m2]) / 2]); e = f - [S1[o], Y1[o]]; e /= np.linalg.norm(e)
                        now = (np.array([S1[c1], Y1[c1]]) - f) @ e
                        if now < 0.0015:
                            S1[c1], Y1[c1] = np.array([S1[c1], Y1[c1]]) + e * (0.0015 - now)
                        # 隣の点と重なりそうなら、2点のまん中へ寄せる（角がつぶれて折れるのを防ぐ）
                        t = np.array([S1[m2] - S1[m1], Y1[m2] - Y1[m1]]); L = np.linalg.norm(t); t /= L; a1 = (np.array([S1[c1], Y1[c1]]) - f) @ t
                        if abs(a1) > .25 * L:
                            S1[c1], Y1[c1] = np.array([S1[c1], Y1[c1]]) - t * (a1 - np.sign(a1) * .25 * L)
                s, y = S1.reshape(s.shape), Y1.reshape(y.shape)
            remap = np.full(a * b, -1)
            remap[used] = n + np.arange(len(used))
            ij.append(body.ij(s.ravel()[used], y.ravel()[used]))
            quads.append(remap[g])
            part += [1] * len(g)
            rows = np.repeat(np.arange(b - 1), a - 1)[keep.ravel()]
            wing = (np.abs(sc) > C_S + RA * .8).ravel()[keep.ravel()] & (rows > (b - 1) // 8 - 1)     # 脇の布。いちばん下の段は帯のゴム
            band = remap[used]
            self.ends = [band[np.abs(s.ravel()[used] - e) < 1e-6] for e in (-smax, smax)]
            n += len(used)
            self.band = band
            if SEAM:
                self.seam = [remap[hit[s.ravel()[hit] * sg > 0]] for sg in (-1, 1)]      # 右・左のカップに縫い付ける節点
        else:
            a, b = 65, 23
            s1 = np.linspace(-smax, smax, a)
            c, hw = d.get("strap_pos", 0.080), max(0.030, d.get("strap_w", 0.040) / 2 + 0.010)
            neck = 0.022 * up + d.get("neck", 0.)
            top = neck + (0.080 * up - neck) * np.exp(-((np.abs(s1) - c) / hw) ** 4) + 0.012 * np.exp(-(s1 / 0.04) ** 2)
            v = np.linspace(0, 1, b)[:, None]
            y = -0.108 + dn + (top + 0.108 - dn) * v
            s = np.tile(s1, (b, 1))
            ij.append(body.ij(s.ravel(), y.ravel()))
            quads.append(grid(a, b, 0))
            part += [2 if j < 3 else 0 for j in range(b - 1) for _ in range(a - 1)]
            for sg in (-1, 1):
                self.strap.append([(b - 1) * a + i for i in range(a) if abs(s1[i] * sg - c) < d.get("strap_w", 0.040) / 2 + 0.001])
            self.ends = [np.arange(b) * a, np.arange(b) * a + a - 1]
            n = a * b
            self.band = np.arange(3 * a)
        self.ij = np.concatenate(ij)
        self.quad = np.concatenate(quads)
        self.part = np.array(part)
        self.n = n
        q = self.quad
        # 膜の硬さ＝ヤング率×厚さ [N/m]。comp = 縦÷横の硬さ、曲げで支えられる圧縮力（殻の座屈 0.6 E t^2/R）
        R, one = 0.08, np.ones(len(q))
        cup, band = self.part == 0, self.part != 0
        shell = lambda E, h: 0.6 * E * h * h / R
        eb = d.get("ease_band", V["ease_band"]) + 0.05 * (tight - 1)
        ec = d.get("ease_cup", V["ease_cup"]) + 0.05 * (tight - 1)
        self.end_k = None
        if kind == "bra":
            kc, kw = V["cup_c"] * 1e6 * CUP_H, V["cup_w"] * 1e6 * CUP_H
            kb = V["band_E"] * 1e6 * 1.0e-3
            if design:                                       # 升目ごとの生地（番号は cups の並び）
                f = [design["map"]((self._mid(U) * sg + 1) / 2, (self._mid(W) + 1) / 2).ravel() for sg, (_, U, W) in zip((-1, 1), cups)]
                nf = len(d.get("cups", CUPS)); self.fabric = f = np.concatenate(f + [np.full(int(band.sum()), nf)])      # 最後の番号が帯
                Ec, Ew, h, rho = [np.array([*z, 0]) for z in zip(*d.get("cups", CUPS))]
                kc, kw, hh = Ec[f] * h[f], Ew[f] * h[f], h[f]
                kc, kw, hh = [np.where(cup, z, 1.0) for z in (kc, kw, hh)]
                kb = self.kb = design["band_E"] * 1e6 * 1.0e-3
            o = np.ones(len(q))
            kg = d.get("wing_E", V["wing_E"]) * 1e6 * 1.0e-3
            kq = np.full(len(q), kb); kq[-len(wing):][wing] = kg
            self.end_k = np.where(np.arange(len(self.ends[0])) < 2, kb, kg)      # 背中側も同じ作り
            self.mat = np.where(cup[:, None], np.stack([kc * o, 0 * o, 9 * o, .05 * o], 1), np.stack([kq, 0 * o, 9 * o, .05 * o], 1))
            self.comp = np.where(cup[:, None], np.stack([kw / kc * o, (shell(kw / hh, hh) if design else shell(V["cup_w"] * 1e6, CUP_H)) * o], 1), np.stack([o, shell(kq / 1e-3, 1e-3)], 1))
            fit = 1 - d.get("cup_fit", V["cup_fit"])                             # カップを胸より小さく作る割合
            self.pre = np.where(cup[:, None], [fit, fit], [1 - eb, 1.0])
            self.rho = np.where(cup, rho[f] if design else FOAM_M, 0.30)
            width = d.get("strap_w", 0.012)
            area, p = width * 1.2e-3 * d.get("strap_E", V["strap_E"]) * 1e6, d.get("strap_p", SHOULDER_P["bra"])
        else:
            kb, ks = V["sp_band"] * 1e6 * 1.6e-3, V["sp_E"] * 1e6 * 0.8e-3
            low = self.part == 2
            self.mat = np.where(low[:, None], [kb, 0, 9, .05], [ks, 0, 9, .05])
            self.comp = np.where(low[:, None], [1.0, shell(V["sp_band"] * 1e6, 1.6e-3)], [1.0, shell(V["sp_E"] * 1e6, 0.8e-3)])
            self.pre = np.where(low[:, None], [1 - eb, 1.0], [1 - ec, 1 - ec])
            self.rho = np.where(low, 0.54, 0.26)
            width, area, p = 0.040, 0.040 * 0.8e-3 * V["sp_E"] * 1e6, SHOULDER_P["sports"] * tight
            if design:
                # 升目ごとの生地（0柔らかい 1中くらい 2硬い）。下の3列は2枚重ねの帯
                E, h, w = [np.array(z) for z in zip(*d.get("cloths", FABRICS))]
                f = design["map"](np.abs(self._mid(np.tile(s1, (b, 1)))) / smax, self._mid(np.tile(v, (1, a))))
                f = np.where(low, design["band"], f.ravel())
                n_ply = np.where(low, 2, 1)
                self.fabric = f
                Ef = np.where(low, d.get("band_mpa", E[design["band"]] / 1e6) * 1e6, E[f])      # band_mpa：帯の硬さだけを直に決める試し用（厚さは band の生地のまま）
                ke = Ef * h[f] * n_ply
                an = d["aniso"](np.abs(self._mid(np.tile(s1, (b, 1)))) / smax, self._mid(np.tile(v, (1, a)))).ravel() if "aniso" in d else 0 * ke + 1
                self.mat = np.stack([ke / np.sqrt(an), 0 * ke, 0 * ke + 9, 0 * ke + .05], 1)
                self.comp = np.stack([an, shell(Ef, h[f] * n_ply)], 1)
                self.rho = w[f] * n_ply
                row = np.concatenate([ke.reshape(b - 1, a - 1)[:, 0], ke[-(a - 1):][:1]])      # 脇の端の生地が背中へ続く
                self.end_k = row
                width = design["strap_w"]
                area, p = width * E[design["strap"]] * h[design["strap"]], design["strap_p"]
        if COND["soft"] != 1 or COND["slack"] != 1:
            c = COND["slack"]
            self.mat = self.mat.copy(); self.mat[:, 0] = self.mat[:, 0] * COND["soft"]
            self.pre = 1 - (1 - self.pre) * c; eb *= c; p *= c; area *= COND["soft"]; kb = kb * COND["soft"]
            self.end_k = None if self.end_k is None else self.end_k * COND["soft"]
        self.strap_w = width
        self.strap_ea = area                                 # 引っぱり剛性 EA [N]
        self.strap_f = p * width * 0.05                      # 張力 = 圧力×幅×肩の丸みの半径 5 cm
        self.kb, self.eb = kb, eb
        self.shoulder = np.array([[sg * 0.088, 0.245, 0.040] for sg in (-1, 1)])

    @staticmethod
    def _mid(z):
        return (z[1:, 1:] + z[:-1, 1:] + z[1:, :-1] + z[:-1, :-1]) / 4

    def around_back(self, G, base, A):
        """脇の端から背中を回って反対の脇まで、同じ生地の網目を張る。背中の面とは押し合いと摩擦だけ"""
        d, (R0, L0) = self.design or {}, self.ends               # 右（-x）と左（+x）の端
        nr, nc = len(L0), 19
        T, ys, ts = back_table(G, L0, R0)
        PL, PR = G[L0], G[R0]
        aL, aR = np.arctan2(PL[:, 0], PL[:, 2]), 2 * np.pi + np.arctan2(PR[:, 0], PR[:, 2])
        yl = PL[:, 1].min()
        keep = d.get("back_h", 1.0)                              # 背中の中央で残す高さの割合
        ids, pos = np.zeros((nr, nc + 2), int), np.zeros((nr, nc + 2, 3))
        ids[:, 0], ids[:, -1], pos[:, 0], pos[:, -1] = base + L0, base + R0, PL, PR
        for r in range(nr):
            u = np.linspace(0, 1, 241)
            h = 1 - (1 - keep) * smooth(np.minimum(u, 1 - u) / 0.30)
            y = PL[r, 1] * (1 - u) + PR[r, 1] * u; y = yl + (y - yl) * h
            a = aL[r] + (aR[r] - aL[r]) * u
            rad = table(T, ys, ts, y, a) + 0.0008
            P = np.stack([rad * np.sin(a), y, rad * np.cos(a)], 1)
            c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
            for k in range(1, nc + 1):
                p = np.array([np.interp(c[-1] * k / (nc + 1), c, P[:, i]) for i in range(3)])
                ids[r, k], pos[r, k] = A(p), p
        g = lambda z: z.ravel()
        quad = np.stack([g(ids[:-1, :-1]), g(ids[:-1, 1:]), g(ids[1:, 1:]), g(ids[1:, :-1])], 1)
        ek = np.full(nr, self.kb) if self.end_k is None else np.asarray(self.end_k, float).copy()
        rho = np.full(nr - 1, 0.30 if self.kind == "bra" else 0.26)
        if self.kind != "bra" and "back" in d:                   # 帯（下の3段）より上は、背中用の生地
            E, h, w = CLOTH_T = [np.array(z) for z in zip(*d["cloths"])]
            ek[3:] = E[d["back"]] * h[d["back"]] * COND["soft"]; rho[3:] = w[d["back"]]
        k = np.repeat((ek[:-1] + ek[1:]) / 2 if self.kind == "bra" else ek[:-1], nc + 1)
        o = np.ones(len(quad)); eb = self.eb * o
        if d.get("hook"):                                        # ホック：中央の2列（約4 cm、幅は仮定）は伸びず、縮めても縫わない
            mid = np.isin(np.tile(np.arange(nc + 1), nr - 1), (nc // 2, nc // 2 + 1)); k = np.where(mid, np.maximum(k, HOOK_K), k); eb = np.where(mid, 0., eb)
        self.back = dict(ids=ids, idx=ids[:, 1:-1].ravel(), quad=quad, mat=np.stack([k, 0 * o, 9 * o, .05 * o], 1), comp=np.stack([o, 0.6 * k * 0.8e-3 / 0.08], 1),
                         pre=np.stack([1 - eb, o], 1), rho=np.repeat(rho, nc + 1), table=T, y=ys, t=ts, pos=pos)

    def over_shoulder(self, G, base, A, ij, par):
        """肩ひもを、肩の丸い稜線を越えて背中まで続く鎖にする。留めるのは背中の端だけ。
        ij, par には先に「布につく1本目」を全部入れ（張りの集計に使う）、続きを後ろに足す"""
        R, tail, idx, side, cen, axs, k_all = SH_R, [], [], [], [], [], V["strap_back"]
        for sg, nodes in enumerate(self.strap):
            s, m = (-1, 1)[sg], len(nodes)
            O = np.array([s * SH_O[0], SH_O[1], SH_O[2]])
            ax = np.array([s * np.cos(np.radians(SH_SLOPE)), -np.sin(np.radians(SH_SLOPE)), 0.])
            w = G[list(nodes)].mean(0) - O; w -= ax * (w @ ax); D = np.linalg.norm(w); w /= D
            v = np.cross(ax, w); v *= np.sign(v[1])                                            # 布から肩の丸みへ引いた接線
            n = w * (R / D) + v * np.sqrt(1 - (R / D) ** 2); C = O + R * n                     # 触れ始める点と、面の外向き
            e = v * (R / D) - w * np.sqrt(1 - (R / D) ** 2)                                     # ひもの進む向き
            d = np.array([0, -np.cos(0.26), -np.sin(0.26)]); d -= ax * (d @ ax); d /= np.linalg.norm(d)      # 背中側へ下りる向き
            th = np.arctan2(-(d @ n), d @ e)
            bk = self.back
            if bk:                                             # 背中の帯の上の縁に縫い付ける
                tp, ti = bk["pos"][-1], bk["ids"][-1]
                hit = tp[np.argmin(np.abs(tp[1:-1, 0] - s * (self.design or {}).get("back_x", 0.065))) + 1]
                w2 = hit - O; w2 -= ax * (w2 @ ax); D2 = np.linalg.norm(w2); w2 /= D2
                v2 = np.cross(ax, w2); v2 *= np.sign(v2[1])
                n2 = w2 * (R / D2) + v2 * np.sqrt(1 - (R / D2) ** 2)
                th = np.arctan2(n2 @ e, n2 @ n) % (2 * np.pi)
            order = 1 if G[nodes[-1]][0] * s > G[nodes[0]][0] * s else -1
            for k, nd in enumerate(nodes):
                off = ax * ((k - (m - 1) / 2) * 0.009 * order)
                L1 = np.linalg.norm(C + off - G[nd])
                path = lambda z: (G[nd] + (C + off - G[nd]) * z / L1 if z < L1 else
                                  O + off + R * (np.cos((z - L1) / R) * n + np.sin((z - L1) / R) * e) if z < L1 + R * th else
                                  O + off + R * (np.cos(th) * n + np.sin(th) * e) + d * (z - L1 - R * th))
                total = L1 + max(k_all, R * th + 0.02)
                if bk:
                    j0 = 1 + int(np.argmin(np.abs(tp[1:-1, 0] - (hit + off)[0]))); end, C2 = tp[j0], O + off + R * n2
                    L3 = np.linalg.norm(end - C2); total = L1 + R * th + L3; front = path
                    path = lambda z, f=front, C2=C2, end=end, L1=L1, L3=L3: f(z) if z < L1 + R * th else C2 + (end - C2) * min((z - L1 - R * th) / L3, 1)
                q = int(np.ceil(total / 0.018)); h = total / q
                f = self.strap_f / m; kk = self.strap_ea / m / h
                prev, top = base + nd, None
                for j in range(1, q + 1):
                    p = path(j * h); a = int(ti[j0]) if bk and j == q else A(p)
                    (tail if j > 1 else ij).append(([prev, a], [kk, h - f / kk, 0.05, 2]) if j > 1 else [prev, a])
                    if j == 1:
                        par.append([kk, h - f / kk, 0.05, 1])
                    if j < q:
                        idx.append(a); side.append(sg)
                    if top is None or p[1] > top[0]:
                        top = (p[1], a)
                    prev = a
                self.strap_lines.append([base + nd, top[1]])
            cen.append(O); axs.append(ax)
        for u, w in tail:
            ij.append(u); par.append(w)
        self.ride = dict(idx=np.array(idx), side=np.array(side), cen=np.array(cen), ax=np.array(axs), R=R, fric=fric())

    def springs(self, G, base):
        """G: 布の節点の位置。base: 全体での先頭番号。固定点は布の後ろに足す"""
        ij, par, anc = [], [], []
        A = lambda p: (anc.append(p), base + self.n + len(anc) - 1)[1]
        self.strap_lines, self.ride, self.back = [], None, None
        if BACK:
            self.around_back(G, base, A)
        if RIDE:
            self.over_shoulder(G, base, A, ij, par)
        for sg, nodes in enumerate(self.strap if not RIDE else []):
            for k, nd in enumerate(nodes):
                p = self.shoulder[sg].copy()
                p[0] += (k - (len(nodes) - 1) / 2) * 0.009
                a = A(p)
                L = np.linalg.norm(G[nd] - p)
                kk, f = self.strap_ea / (L + V["strap_back"]) / len(nodes), self.strap_f / len(nodes)
                ij.append([base + nd, a]); par.append([kk, L - f / kk, 0.05, 1])
                self.strap_lines.append([base + nd, a])
        # 帯の後ろ半分：脇から背中の中心まで 16 cm の同じ生地
        for e, nodes in enumerate(self.ends if not BACK else []):
            ys = G[nodes, 1]
            dy = np.gradient(ys) if len(nodes) > 1 else np.array([0.01])
            for r, (nd, h) in enumerate(zip(nodes, np.abs(dy))):
                k = (self.kb if self.end_k is None else self.end_k[r]) * h / 0.16
                p = G[nd] + np.array([(1 if e else -1) * 0.004, 0, -0.16])
                a = A(p)
                L = np.linalg.norm(G[nd] - p)
                ij.append([base + nd, a]); par.append([k, L * (1 - self.eb), 0.03, 1])
                a = A(G[nd] - np.array([0, 0.05, 0]))        # 上下のずれ（せん断、引っぱりの約0.39倍）
                ij.append([base + nd, a]); par.append([0.39 * k * 4, 0.05, 0.03, 0])
        for e, w in enumerate(self.wire):                    # ワイヤー：開く向きの硬さを鋼の曲げ剛性に合わせる
            P = G[w]
            pr = [(i, j, 12.0 if j - i <= 2 else 1.0) for i in range(len(w)) for j in range(i + 1, len(w))]
            r = np.linalg.norm(P[0] - P[-1]) / 2
            want = WIRE_EI * self.wire_k / (np.pi / 2 * r ** 3)
            K = np.zeros((3 * len(w),) * 2)
            for i, j, c in pr:
                u = (P[j] - P[i]) / np.linalg.norm(P[j] - P[i])
                B = c * np.outer(u, u)
                for s, z, g in ((i, i, 1), (j, j, 1), (i, j, -1), (j, i, -1)):
                    K[3 * s:3 * s + 3, 3 * z:3 * z + 3] += g * B
            f = np.zeros(3 * len(w))
            u = (P[-1] - P[0]) / np.linalg.norm(P[-1] - P[0])
            f[:3], f[-3:] = -u, u
            x = np.linalg.pinv(K, rcond=1e-9) @ f
            k1 = want * (x[-3:] - x[:3]) @ u
            for i, j, c in pr:
                ij.append([base + w[i], base + w[j]])
                par.append([min(c * k1, 3000.), np.linalg.norm(P[i] - P[j]), 0.02, 0])
            if SEAM:                                         # 縫い目：同じ曲線の上に並んだ2枚の縁を、互いにいちばん近い2点へ留める
                z = np.asarray(self.seam[e]); D = np.linalg.norm(G[w][:, None] - G[z][None], axis=2); P2 = set()
                for i in range(len(w)):
                    if D[i].min() < 0.012:
                        P2 |= {(i, int(j)) for j in np.argsort(D[i])[:2]}
                for j in range(len(z)):
                    P2 |= {(int(i), j) for i in np.argsort(D[:, j])[:2]}
                for i, j in sorted(P2):
                    ij.append([base + w[i], base + z[j]]); par.append([1500., D[i, j], 0.05, 0])
                continue
            bp = G[self.band]
            for i in w:                                      # 帯に縫い付ける
                d = np.linalg.norm(bp - G[i], axis=1)
                for k in np.argsort(d)[:3]:
                    if d[k] < 0.022:
                        ij.append([base + i, base + self.band[k]]); par.append([400., d[k], 0.03, 0])
        return np.array(ij), np.array(par), np.array(anc)

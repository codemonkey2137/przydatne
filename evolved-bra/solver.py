"""GPU 有限要素ソルバー（NVIDIA Warp、陽解法）

体積: 8節点六面体。ずれ変形は 2x2x2 点積分、体積変化は要素平均（Q1/P0）で
      ほぼ非圧縮の組織が不自然に硬くなる（体積ロッキング）のを避ける。
膜  : 4節点の膜（皮膚と布）。主伸びごとの応力。2段階で硬くなる。
接触: 布の節点と皮膚の面。押す向きだけのばね＋減衰＋摩擦。
"""
import numpy as np
import warp as wp

wp.config.quiet = True
wp.config.max_unroll = 3  # GPU用の翻訳を短くする
wp.init()
DEV = "cuda:0" if wp.is_cuda_available() else "cpu"

_g = 1.0 / np.sqrt(3.0)
HEX = np.array([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
                [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], float)
QUAD = HEX[:4, :2]


def hex_ref(X, conn, only_w=False):
    """各積分点の形状関数の勾配 dN/dX と体積の重み"""
    Xe = X[conn]
    dN = np.zeros((len(conn), 8, 8, 3))
    w = np.zeros((len(conn), 8))
    for q in range(8):
        r = HEX[q] * _g
        d = np.stack([HEX[:, k] / 8
                      * (1 + HEX[:, (k + 1) % 3] * r[(k + 1) % 3])
                      * (1 + HEX[:, (k + 2) % 3] * r[(k + 2) % 3]) for k in range(3)], 1)
        J = np.einsum("eai,ak->eik", Xe, d)
        w[:, q] = np.linalg.det(J)
        if not only_w:
            dN[:, q] = np.einsum("ak,eki->eai", d, np.linalg.inv(J))
    return w if only_w else (dN, w)


def quad_ref(X, conn):
    """膜の面内勾配。面内の軸1は辺 0→1 の向き"""
    Xe = X[conn]
    dN = np.zeros((len(conn), 4, 4, 2))
    w = np.zeros((len(conn), 4))
    for q in range(4):
        r = QUAD[q] * _g
        d = np.stack([QUAD[:, 0] / 4 * (1 + QUAD[:, 1] * r[1]),
                      QUAD[:, 1] / 4 * (1 + QUAD[:, 0] * r[0])], 1)
        T = np.einsum("eai,ak->eik", Xe, d)
        n = np.cross(T[:, :, 0], T[:, :, 1])
        w[:, q] = np.linalg.norm(n, axis=1)
        n /= w[:, q, None]
        e1 = T[:, :, 0] / np.linalg.norm(T[:, :, 0], axis=1, keepdims=True)
        e2 = np.cross(n, e1)
        J = np.stack([np.einsum("ei,eik->ek", e1, T), np.einsum("ei,eik->ek", e2, T)], 1)
        dN[:, q] = np.einsum("ak,eki->eai", d, np.linalg.inv(J))
    return dN, w


@wp.struct
class Pose:
    p: wp.vec3
    q: wp.quat
    v: wp.vec3
    w: wp.vec3


@wp.kernel
def k_hex(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3),
          conn: wp.array2d(dtype=wp.int32), dN: wp.array3d(dtype=wp.vec3),
          wq: wp.array2d(dtype=float), mat: wp.array2d(dtype=float),
          fib: wp.array(dtype=wp.vec3), f: wp.array(dtype=wp.vec3)):
    e = wp.tid()
    # mat: C10 C01 C11 C20 C02 体積弾性率 粘り 繊維の硬さ 繊維のたるみが取れる伸び
    K = mat[e, 5]
    eta = mat[e, 6]
    kf = mat[e, 7]
    ls = mat[e, 8]
    a0 = fib[e]
    V = float(0.0)
    vol = float(0.0)
    for q in range(8):
        F = wp.mat33(0.0)
        for a in range(8):
            F += wp.outer(x[conn[e, a]], dN[e, q, a])
        V += wq[e, q]
        vol += wq[e, q] * wp.determinant(F)
    p = K * (vol / V - 1.0)
    for q in range(8):
        F = wp.mat33(0.0)
        Fd = wp.mat33(0.0)
        for a in range(8):
            i = conn[e, a]
            F += wp.outer(x[i], dN[e, q, a])
            Fd += wp.outer(v[i], dN[e, q, a])
        J = wp.max(wp.determinant(F), 0.05)
        c0 = wp.vec3(F[0, 0], F[1, 0], F[2, 0])
        c1 = wp.vec3(F[0, 1], F[1, 1], F[2, 1])
        c2 = wp.vec3(F[0, 2], F[1, 2], F[2, 2])
        r0 = wp.cross(c1, c2)
        r1 = wp.cross(c2, c0)
        r2 = wp.cross(c0, c1)
        cof = wp.matrix_from_cols(r0, r1, r2)
        C = wp.transpose(F) * F
        I1 = C[0, 0] + C[1, 1] + C[2, 2]
        I2 = 0.5 * (I1 * I1 - wp.ddot(C, C))
        j3 = wp.pow(J, -1.0 / 3.0)
        j23 = j3 * j3
        j43 = j23 * j23
        e1 = wp.max(j23 * I1 - 3.0, 0.0)
        e2 = wp.max(j43 * I2 - 3.0, 0.0)
        W1 = 2.0 * j23 * (mat[e, 0] + mat[e, 2] * e2 + 2.0 * mat[e, 3] * e1)
        W2 = 2.0 * j43 * (mat[e, 1] + mat[e, 2] * e1 + 2.0 * mat[e, 4] * e2)
        P = W1 * (F - (I1 / (3.0 * J)) * cof) + W2 * (I1 * F - F * C - (2.0 * I2 / (3.0 * J)) * cof) + p * cof
        # 粘り（グリーンひずみの速さに比例、剛体回転では働かない）
        A = wp.transpose(F) * Fd
        P += eta * 0.5 * (F * (A + wp.transpose(A)))
        # 靱帯の繊維（伸びたときだけ）
        fa = F * a0
        lf = wp.length(fa)
        if lf > ls:
            P += (kf * (lf - ls) / lf) * wp.outer(fa, a0)
        for a in range(8):
            wp.atomic_sub(f, conn[e, a], wq[e, q] * (P * dN[e, q, a]))


@wp.kernel
def k_mem(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3),
          conn: wp.array2d(dtype=wp.int32), dN: wp.array3d(dtype=wp.vec2),
          wq: wp.array2d(dtype=float), mat: wp.array(dtype=wp.vec4), comp: wp.array(dtype=wp.vec2),
          pre: wp.array(dtype=wp.vec2), ramp: wp.array(dtype=float), f: wp.array(dtype=wp.vec3)):
    e = wp.tid()
    k1 = mat[e][0]
    k2 = mat[e][1]
    lc = mat[e][2]
    eta = mat[e][3]
    s0 = 1.0 + (pre[e][0] - 1.0) * ramp[0]
    s1 = 1.0 + (pre[e][1] - 1.0) * ramp[0]
    for q in range(4):
        a1 = wp.vec3(0.0)
        a2 = wp.vec3(0.0)
        d1 = wp.vec3(0.0)
        d2 = wp.vec3(0.0)
        for a in range(4):
            i = conn[e, a]
            g = dN[e, q, a]
            a1 += x[i] * (g[0] / s0)
            a2 += x[i] * (g[1] / s1)
            d1 += v[i] * (g[0] / s0)
            d2 += v[i] * (g[1] / s1)
        A = wp.dot(a1, a1)
        B = wp.dot(a1, a2)
        C = wp.dot(a2, a2)
        th = 0.5 * wp.atan2(2.0 * B, A - C + 1.0e-12)
        P1 = wp.vec3(0.0)
        P2 = wp.vec3(0.0)
        for k in range(2):
            c = wp.cos(th + float(k) * 1.5707963)
            s = wp.sin(th + float(k) * 1.5707963)
            m = a1 * c + a2 * s
            l = wp.max(wp.length(m), 1.0e-4)
            m = m / l
            ld = wp.dot(m, d1 * c + d2 * s)
            # comp: 縦の硬さ÷横の硬さ、しわになる圧縮力
            kd = k1 * (c * c + comp[e][0] * s * s)
            t = wp.max(kd * (l - 1.0), -comp[e][1]) + k2 * wp.max(l - lc, 0.0)
            t += eta * ld
            P1 += m * (t * c)
            P2 += m * (t * s)
        for a in range(4):
            g = dN[e, q, a]
            wp.atomic_sub(f, conn[e, a], wq[e, q] * (P1 * (g[0] / s0) + P2 * (g[1] / s1)))


@wp.kernel
def k_spring(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3),
             ij: wp.array(dtype=wp.vec2i), par: wp.array(dtype=wp.vec4),
             ramp: wp.array(dtype=float), f: wp.array(dtype=wp.vec3)):
    # par: ばね定数, 自然長, 減衰, 1なら引っぱりだけ
    s = wp.tid()
    i = ij[s][0]
    j = ij[s][1]
    d = x[j] - x[i]
    l = wp.max(wp.length(d), 1.0e-6)
    d = d / l
    pr = par[s]
    t = pr[0] * (l - pr[1])
    if pr[3] > 0.5:
        t = wp.max(t, 0.0) * ramp[0]
    t += pr[2] * wp.dot(v[j] - v[i], d)
    wp.atomic_add(f, i, d * t)
    wp.atomic_sub(f, j, d * t)


@wp.func
def gid(i: int, j: int, nx: int, off: int):
    return off + j * nx + i


@wp.func
def snormal(x: wp.array(dtype=wp.vec3), i: int, j: int, nx: int, ny: int, off: int):
    a = x[gid(wp.min(i + 1, nx - 1), j, nx, off)] - x[gid(wp.max(i - 1, 0), j, nx, off)]
    b = x[gid(i, wp.min(j + 1, ny - 1), nx, off)] - x[gid(i, wp.max(j - 1, 0), nx, off)]
    return wp.normalize(wp.cross(a, b))


@wp.kernel
def k_contact(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), idx: wp.array(dtype=wp.int32),
              near: wp.array(dtype=wp.vec2i), area: wp.array(dtype=float),
              nx: int, ny: int, off: int, gap0: float, kp: float, cp: float, fric: float,
              press: wp.array(dtype=float), f: wp.array(dtype=wp.vec3)):
    c = wp.tid()
    b = idx[c]
    xb = x[b]
    n0 = near[c]
    bi = n0[0]
    bj = n0[1]
    best = wp.length_sq(xb - x[gid(bi, bj, nx, off)])
    for dj in range(-1, 2):
        for di in range(-1, 2):
            i = wp.clamp(n0[0] + di, 1, nx - 2)
            j = wp.clamp(n0[1] + dj, 1, ny - 2)
            d = wp.length_sq(xb - x[gid(i, j, nx, off)])
            if d < best:
                best = d
                bi = i
                bj = j
    near[c] = wp.vec2i(bi, bj)
    # いちばん近い節点のまわりで面の上の位置を求める
    xc = x[gid(bi, bj, nx, off)]
    r = xb - xc
    si = 1
    if wp.dot(r, x[gid(bi + 1, bj, nx, off)] - x[gid(bi - 1, bj, nx, off)]) < 0.0:
        si = -1
    sj = 1
    if wp.dot(r, x[gid(bi, bj + 1, nx, off)] - x[gid(bi, bj - 1, nx, off)]) < 0.0:
        sj = -1
    e1 = x[gid(bi + si, bj, nx, off)] - xc
    e2 = x[gid(bi, bj + sj, nx, off)] - xc
    a11 = wp.dot(e1, e1)
    a12 = wp.dot(e1, e2)
    a22 = wp.dot(e2, e2)
    det = wp.max(a11 * a22 - a12 * a12, 1.0e-16)
    b1 = wp.dot(r, e1)
    b2 = wp.dot(r, e2)
    s = wp.clamp((a22 * b1 - a12 * b2) / det, 0.0, 1.0)
    t = wp.clamp((a11 * b2 - a12 * b1) / det, 0.0, 1.0)
    i0 = gid(bi, bj, nx, off)
    i1 = gid(bi + si, bj, nx, off)
    i2 = gid(bi, bj + sj, nx, off)
    i3 = gid(bi + si, bj + sj, nx, off)
    w0 = (1.0 - s) * (1.0 - t)
    w1 = s * (1.0 - t)
    w2 = (1.0 - s) * t
    w3 = s * t
    n = wp.normalize(w0 * snormal(x, bi, bj, nx, ny, off) + w1 * snormal(x, bi + si, bj, nx, ny, off)
                     + w2 * snormal(x, bi, bj + sj, nx, ny, off) + w3 * snormal(x, bi + si, bj + sj, nx, ny, off))
    xs = w0 * x[i0] + w1 * x[i1] + w2 * x[i2] + w3 * x[i3]
    vs = w0 * v[i0] + w1 * v[i1] + w2 * v[i2] + w3 * v[i3]
    pen = gap0 - wp.dot(xb - xs, n)
    press[c] = 0.0
    if pen > 0.0 and pen < 0.03:
        vr = v[b] - vs
        vn = wp.dot(vr, n)
        fn = area[c] * wp.max(kp * pen - cp * vn, 0.0)
        press[c] = kp * pen
        vt = vr - n * vn
        lt = wp.length(vt) + 1.0e-9
        ft = wp.min(area[c] * 10.0 * cp * lt, fric * fn)
        F = n * fn - vt * (ft / lt)
        wp.atomic_add(f, b, F)
        wp.atomic_sub(f, i0, F * w0)
        wp.atomic_sub(f, i1, F * w1)
        wp.atomic_sub(f, i2, F * w2)
        wp.atomic_sub(f, i3, F * w3)


@wp.kernel
def k_copy(x: wp.array(dtype=wp.vec3), off: int, y: wp.array(dtype=wp.vec3)):
    i = wp.tid()
    y[i] = x[off + i]


@wp.kernel
def k_self(grid: wp.uint64, x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), off: int, nx: int, ny: int,
           r0: float, kn: float, cn: float, f: wp.array(dtype=wp.vec3)):
    # 乳房の下と腹、左右の乳房どうし。網目の上で離れた、向かい合う皮膚だけを見る
    a = wp.tid()
    i = a % nx
    j = a // nx
    if i < 1 or j < 1 or i > nx - 2 or j > ny - 2:
        return
    xa = x[off + a]
    na = snormal(x, i, j, nx, ny, off)
    F = wp.vec3(0.0)
    for b in wp.hash_grid_query(grid, xa, r0 * 1.6):
        bi = b % nx
        bj = b // nx
        if wp.abs(bi - i) <= 4 and wp.abs(bj - j) <= 4:
            continue
        if bi < 1 or bj < 1 or bi > nx - 2 or bj > ny - 2:
            continue
        d = xa - x[off + b]
        l = wp.length(d)
        if l < r0 and l > 1.0e-6:
            if wp.dot(na, snormal(x, bi, bj, nx, ny, off)) < 0.0:
                d = d / l
                F += d * (kn * (r0 - l) - cn * wp.dot(v[off + a] - v[off + b], d))
    wp.atomic_add(f, off + a, F)


@wp.kernel
def k_strap(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), idx: wp.array(dtype=wp.int32), sg: wp.array(dtype=wp.int32),
            cen: wp.array(dtype=wp.vec3), ax: wp.array(dtype=wp.vec3), R: float, fric: float,
            gir: wp.array(dtype=wp.vec3), girv: wp.array(dtype=wp.vec3), pose: wp.array(dtype=Pose), step: wp.array(dtype=wp.int32),
            stick: wp.array(dtype=wp.vec3), out: wp.array(dtype=wp.vec2), f: wp.array(dtype=wp.vec3)):
    # 肩ひもの節点と、肩（丸い稜線）の押し合いと摩擦。貼り付けない。stick は止まっている間の足場（肩にのった座標）
    c = wp.tid()
    i = idx[c]
    s = sg[c]
    P = pose[wp.min(step[0], pose.shape[0] - 1)]
    g = 2 * wp.min(step[0], gir.shape[0] / 2 - 1) + s
    r = x[i] - P.p
    q = wp.quat_rotate_inv(P.q, r) - cen[s] - gir[g]
    d = q - ax[s] * wp.dot(q, ax[s])
    l = wp.max(wp.length(d), 1.0e-6)
    pen = R - l
    if pen <= 0.0:
        stick[c] = q
        out[c] = wp.vec2(0.0, 0.0)
        return
    n = d / l
    vr = wp.quat_rotate_inv(P.q, v[i] - P.v - wp.cross(P.w, r)) - girv[g]
    vn = wp.dot(vr, n)
    fn = wp.max(800.0 * pen - 0.1 * vn, 0.0)
    u = q - stick[c]
    u = u - n * wp.dot(u, n)
    ft = u * -800.0
    a = wp.length(ft)
    if a > fric * fn:                                        # すべり出したら、足場も一緒に動く
        ft = ft * (fric * fn / a)
        stick[c] = q + ft / 800.0
        out[c] = wp.vec2(fn, 1.0)
    else:
        ft = ft - (vr - n * vn) * 0.02
        out[c] = wp.vec2(fn, 0.0)
    wp.atomic_add(f, i, wp.quat_rotate(P.q, n * fn + ft))


@wp.func
def back_r(T: wp.array2d(dtype=float), y0: float, dy: float, t0: float, dt: float, y: float, a: float):
    j = wp.clamp((y - y0) / dy, 0.0, float(T.shape[0]) - 1.001)
    i = wp.clamp((a - t0) / dt, 0.0, float(T.shape[1]) - 1.001)
    J = int(j)
    I = int(i)
    q = j - float(J)
    p = i - float(I)
    return (T[J, I] * (1.0 - p) + T[J, I + 1] * p) * (1.0 - q) + (T[J + 1, I] * (1.0 - p) + T[J + 1, I + 1] * p) * q


@wp.kernel
def k_back(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), idx: wp.array(dtype=wp.int32), area: wp.array(dtype=float),
           T: wp.array2d(dtype=float), g: wp.vec4, gap: float, fric: float, grow: wp.array(dtype=float),
           pose: wp.array(dtype=Pose), step: wp.array(dtype=wp.int32), press: wp.array(dtype=float), f: wp.array(dtype=wp.vec3)):
    # 背中の帯と肩ひもの節点が、背中の面（胸郭と一緒に動く）を押す力と摩擦。貼り付けない
    c = wp.tid()
    i = idx[c]
    P = pose[wp.min(step[0], pose.shape[0] - 1)]
    r = x[i] - P.p
    q = wp.quat_rotate_inv(P.q, r)
    press[c] = 0.0
    a = wp.atan2(q[0], q[2])
    if a < 0.0:
        a += 6.2831853
    if q[1] > 0.125 or a < 1.25 or a > 5.0332:
        return
    h = wp.sqrt(q[0] * q[0] + q[2] * q[2])
    R = back_r(T, g[0], g[1], g[2], g[3], q[1], a) + grow[0]
    e = 0.004
    ra = (back_r(T, g[0], g[1], g[2], g[3], q[1], a + 0.03) - back_r(T, g[0], g[1], g[2], g[3], q[1], a - 0.03)) / 0.06
    ry = (back_r(T, g[0], g[1], g[2], g[3], q[1] + e, a) - back_r(T, g[0], g[1], g[2], g[3], q[1] - e, a)) / (2.0 * e)
    s = q[0] / h
    k = q[2] / h
    n = wp.vec3(s - ra / h * k, -ry, k + ra / h * s)         # 面 h - R(y, a) = 0 の外向き
    l = wp.length(n)
    n = n / l
    pen = (R + gap - h) / l
    if pen <= 0.0 or pen > 0.03:
        return
    vr = wp.quat_rotate_inv(P.q, v[i] - P.v - wp.cross(P.w, r))
    vn = wp.dot(vr, n)
    fn = area[c] * wp.max(1.5e6 * pen - 300.0 * vn, 0.0)
    press[c] = 1.5e6 * pen
    vt = vr - n * vn
    lt = wp.length(vt) + 1.0e-9
    ft = wp.min(area[c] * 3000.0 * lt, fric * fn)
    wp.atomic_add(f, i, wp.quat_rotate(P.q, n * fn - vt * (ft / lt)))


@wp.kernel
def k_step(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), f: wp.array(dtype=wp.vec3),
           m: wp.array(dtype=float), fixed: wp.array(dtype=wp.int32), X0: wp.array(dtype=wp.vec3),
           pose: wp.array(dtype=Pose), step: wp.array(dtype=wp.int32),
           grav: wp.array(dtype=wp.vec3), alpha: wp.array(dtype=float), dt: float):
    i = wp.tid()
    P = pose[wp.min(step[0] + 1, pose.shape[0] - 1)]
    if fixed[i] == 1:
        r = wp.quat_rotate(P.q, X0[i])
        x[i] = P.p + r
        v[i] = P.v + wp.cross(P.w, r)
    else:
        # 減衰の相手は胸郭と一緒に動く速度
        vb = P.v + wp.cross(P.w, x[i] - P.p)
        a = f[i] / m[i] + grav[0]
        k = alpha[0] * dt
        vn = (v[i] + a * dt + k * vb) / (1.0 + k)
        v[i] = vn
        x[i] = x[i] + vn * dt
    f[i] = wp.vec3(0.0)


@wp.kernel
def k_tick(step: wp.array(dtype=wp.int32)):
    step[0] = step[0] + 1


class Solver:
    def __init__(self, X, hexes, hmat, fib, rho, quads=None, qmat=None, qrho=None, qcomp=None, qpre=None,
                 qX=None, fixed=None, springs=None, spar=None, contact=None, extra_mass=None, selfc=None, dt=4e-5, strap=None, back=None):
        """X: 基準（力のかかっていない）形。qX: 膜だけ別の基準形を使うとき"""
        self.dt, self.n = dt, len(X)
        a = lambda z, t: wp.array(np.ascontiguousarray(z), dtype=t, device=DEV)
        m = np.zeros(self.n)
        dN, w = hex_ref(X, hexes)
        assert w.min() > 0, f"裏返った要素 {np.sum(w <= 0)}"
        self.vol_e = w.sum(1)
        for k in range(8):
            np.add.at(m, hexes[:, k], rho * self.vol_e / 8)
        self.hex = [a(hexes.astype(np.int32), wp.int32), a(dN.astype(np.float32), wp.vec3),
                    a(w.astype(np.float32), float), a(hmat.astype(np.float32), float),
                    a(fib.astype(np.float32), wp.vec3)]
        self.nh = len(hexes)
        self.nq = 0 if quads is None else len(quads)
        if self.nq:
            dN, w = quad_ref(X if qX is None else qX, quads)
            self.area_e = w.sum(1)
            for k in range(4):
                np.add.at(m, quads[:, k], qrho * self.area_e / 4)
            self.mem = [a(quads.astype(np.int32), wp.int32), a(dN.astype(np.float32), wp.vec2),
                        a(w.astype(np.float32), float), a(qmat.astype(np.float32), wp.vec4),
                        a(np.asarray(qcomp, np.float32), wp.vec2), a(np.asarray(qpre, np.float32), wp.vec2)]
        if extra_mass is not None:
            m += extra_mass
        self.mass = m
        m[m <= 0] = 1.0
        self.ns = 0 if springs is None else len(springs)
        if self.ns:
            self.spr = [a(np.asarray(springs, np.int32), wp.vec2i), a(np.asarray(spar, np.float32), wp.vec4)]
        self.contact = contact
        if contact:
            nc = len(contact["idx"])
            self.con = [a(np.asarray(contact["idx"], np.int32), wp.int32),
                        a(np.asarray(contact["near"], np.int32), wp.vec2i),
                        a(np.asarray(contact["area"], np.float32), float)]
            self.press = wp.zeros(nc, dtype=float, device=DEV)
        self.x = a(X.astype(np.float32), wp.vec3)
        self.v = wp.zeros(self.n, dtype=wp.vec3, device=DEV)
        self.f = wp.zeros(self.n, dtype=wp.vec3, device=DEV)
        self.m = a(m.astype(np.float32), float)
        self.X0 = a(X.astype(np.float32), wp.vec3)
        fx = np.zeros(self.n, np.int32) if fixed is None else fixed.astype(np.int32)
        self.fixed = a(fx, wp.int32)
        self.stepi = wp.zeros(1, dtype=wp.int32, device=DEV)
        self.grav = wp.zeros(1, dtype=wp.vec3, device=DEV)
        self.alpha = wp.zeros(1, dtype=float, device=DEV)
        self.ramp = wp.ones(1, dtype=float, device=DEV)
        self.selfc = selfc                                   # (皮膚の先頭番号, nx, ny)
        if selfc:
            n = selfc[1] * selfc[2]
            self.sk = wp.zeros(n, dtype=wp.vec3, device=DEV)
            self.grid = wp.HashGrid(64, 64, 64, device=DEV)
            self.grid.reserve(n)
        self.strap = strap                                   # 肩に載った肩ひも：idx, side, cen[2], ax[2], R, fric
        if strap:
            k = len(strap["idx"])
            self.st = [a(np.asarray(strap["idx"], np.int32), wp.int32), a(np.asarray(strap["side"], np.int32), wp.int32),
                       a(np.asarray(strap["cen"], np.float32), wp.vec3), a(np.asarray(strap["ax"], np.float32), wp.vec3)]
            self.stick = a((X[strap["idx"]] - np.asarray(strap["cen"])[strap["side"]]).astype(np.float32), wp.vec3)
            self.st_out = wp.zeros(k, dtype=wp.vec2, device=DEV)
            self.set_girdle(None)
        self.back = back                                     # 背中の面：idx, area, table, y, t, gap, fric
        self.grow = wp.zeros(1, dtype=float, device=DEV)
        if back:
            y, t = back["y"], back["t"]
            self.bk = [a(np.asarray(back["idx"], np.int32), wp.int32), a(np.asarray(back["area"], np.float32), float),
                       wp.array(np.asarray(back["table"], np.float32), dtype=float, device=DEV), wp.vec4(y[0], y[1] - y[0], t[0], t[1] - t[0]), back["gap"], back["fric"]]
            self.bpress = wp.zeros(len(back["idx"]), dtype=float, device=DEV)
        self.X00 = X.astype(np.float32)
        self.count = 0
        self.graphs = {}
        self.set_pose(None)

    def set_pose(self, table):
        """table: (p[N,3], quat[N,4], v[N,3], w[N,3])。None なら静止"""
        n = 1 if table is None else len(table[0])
        arr = np.zeros(n, dtype=Pose.numpy_dtype())
        if table is None:
            arr["q"][:, 3] = 1
        else:
            for k, t in zip("pqvw", table):
                arr[k] = t
        self.pose = wp.array(arr, dtype=Pose, device=DEV)
        self.stepi.zero_()
        self.graphs = {}

    def set_girdle(self, table):
        """肩の動き：(ずれ[N,2,3], 速さ[N,2,3])。胸郭にのった座標。None なら動かない"""
        t = [np.zeros((1, 2, 3))] * 2 if table is None else table
        self.gir = [wp.array(np.ascontiguousarray(z, np.float32).reshape(-1, 3), dtype=wp.vec3, device=DEV) for z in t]
        self.graphs = {}

    def set(self, g=None, alpha=None, ramp=None):
        if g is not None:
            self.grav.assign(np.array([g], np.float32))
        if alpha is not None:
            self.alpha.assign(np.array([alpha], np.float32))
        if ramp is not None:
            self.ramp.assign(np.array([ramp], np.float32))

    def breathe(self, girth):
        """胸まわりを girth [m] だけ広げる（止まっている節点と背中の面を、体の軸から外へ押し出す）"""
        d = girth / (2 * np.pi)
        X = self.X00.copy(); h = np.maximum(np.hypot(X[:, 0], X[:, 2]), 1e-3)
        X[:, 0] += d * X[:, 0] / h; X[:, 2] += d * X[:, 2] / h
        self.X0.assign(X); self.grow.assign(np.array([d], np.float32))

    def forces(self):
        L = lambda k, n, i: wp.launch(k, dim=n, inputs=i, device=DEV)
        L(k_hex, self.nh, [self.x, self.v, *self.hex, self.f])
        if self.nq:
            L(k_mem, self.nq, [self.x, self.v, *self.mem, self.ramp, self.f])
        if self.ns:
            L(k_spring, self.ns, [self.x, self.v, *self.spr, self.ramp, self.f])
        if self.contact:
            c = self.contact
            L(k_contact, len(c["idx"]), [self.x, self.v, *self.con, c["nx"], c["ny"], c["off"],
                                         c["gap"], c["kp"], c["cp"], c["fric"], self.press, self.f])

        if self.strap:
            L(k_strap, len(self.strap["idx"]), [self.x, self.v, *self.st, self.strap["R"], self.strap["fric"], *self.gir,
                                                 self.pose, self.stepi, self.stick, self.st_out, self.f])
        if self.back:
            L(k_back, len(self.back["idx"]), [self.x, self.v, *self.bk, self.grow, self.pose, self.stepi, self.bpress, self.f])
        if self.selfc:
            o, nx, ny = self.selfc
            if self.count % 10 == 0:
                L(k_copy, nx * ny, [self.x, o, self.sk])
                self.grid.build(self.sk, 0.008)
            L(k_self, nx * ny, [self.grid.id, self.x, self.v, o, nx, ny, 0.005, 80.0, 0.02, self.f])
        self.count += 1

    def _step(self):
        self.forces()
        wp.launch(k_step, dim=self.n, device=DEV,
                  inputs=[self.x, self.v, self.f, self.m, self.fixed, self.X0, self.pose,
                          self.stepi, self.grav, self.alpha, self.dt])
        wp.launch(k_tick, dim=1, inputs=[self.stepi], device=DEV)

    def run(self, steps):
        """計算手順をGPU側に記録して、まとめて実行する"""
        block = 50
        if DEV == "cpu":
            for _ in range(steps):
                self._step()
            return
        for n in ([block] * (steps // block) + ([steps % block] if steps % block else [])):
            if n not in self.graphs:
                with wp.ScopedCapture(device=DEV) as cap:
                    for _ in range(n):
                        self._step()
                self.graphs[n] = cap.graph
            wp.capture_launch(self.graphs[n])

    def pos(self):
        p = self.x.numpy().astype(float)
        if not np.isfinite(p).all():
            raise FloatingPointError("計算が発散しました")
        return p

    def vel(self):
        return self.v.numpy().astype(float)

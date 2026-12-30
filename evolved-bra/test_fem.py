"""計算の正しさの試験： .venv\\Scripts\\python test_fem.py"""
import numpy as np
from solver import Solver, HEX


def box(n, L, warp=0.0):
    nx, ny, nz = n
    g = np.stack(np.meshgrid(*[np.linspace(0, l, k + 1) for l, k in zip(L, n)], indexing="ij"), -1).reshape(-1, 3)
    if warp:
        rng = np.random.default_rng(1)
        inner = np.all((g > 1e-9) & (g < np.array(L) - 1e-9), axis=1)
        g[inner] += rng.uniform(-1, 1, (inner.sum(), 3)) * warp * L[0] / nx
    I = lambda i, j, k: (i * (ny + 1) + j) * (nz + 1) + k
    c = [[I(i + (a > 0), j + (b > 0), k + (d > 0)) for a, b, d in HEX]
         for i in range(nx) for j in range(ny) for k in range(nz)]
    return g, np.array(c)


def make(X, H, mu, K, eta=0.0, kf=0.0, rho=1000.0, C=None, ls=1.0, fib=(0., 0, 1), **kw):
    n = len(H)
    C = [mu / 2, 0, 0, 0, 0] if C is None else C
    return Solver(X, H, np.tile([*C, K, eta, kf, ls], (n, 1)), np.tile(fib, (n, 1)), np.full(n, rho), **kw)


def check(name, err, tol):
    print(f"{'合格' if err <= tol else '不合格'}  {name}  誤差 {err:.3%}（許容 {tol:.1%}）")
    return err <= tol


ok = []

# 1 つり合い：ゆがんだ網目に一様な変形を与えると、内側の節点の力は0
X, H = box((4, 4, 4), (.04, .04, .04), .2)
s = make(X, H, 250., 5e4)
F = np.array([[1.1, .2, 0], [0, .95, .1], [.05, 0, 1.0]])
s.x.assign((X @ F.T).astype(np.float32)); s.forces(); f = s.f.numpy()
inner = np.all((X > 1e-9) & (X < .04 - 1e-9), axis=1)
ok.append(check("一様な変形で内側の力がつり合う", np.abs(f[inner]).max() / np.abs(f[~inner]).max(), .002))

# 2 剛体の回転では力が出ない
c, d = np.cos(.7), np.sin(.7)
s = make(X, H, 250., 5e4)
s.x.assign((X @ np.array([[c, -d, 0], [d, c, 0], [0, 0, 1]]).T).astype(np.float32)); s.forces()
ok.append(check("回しただけでは力が出ない", np.abs(s.f.numpy()).max() / np.abs(f).max(), .002))

# 3 1.5倍に引っぱった力が理論式（非圧縮ネオフック）と一致
X, H = box((3, 3, 3), (.03, .03, .03))
lam, mu = 1.5, 250.
s = make(X, H, mu, 5e5)
s.x.assign((X * [lam, lam ** -.5, lam ** -.5]).astype(np.float32)); s.forces(); f = s.f.numpy()
# 側面が自由になる圧力を差し引いた軸方向の応力
A = .03 ** 2
sx = -f[X[:, 0] > .0299, 0].sum() / A * lam
sy = -f[X[:, 1] > .0299, 1].sum() / A * lam ** -.5
ok.append(check("引っぱりの応力が理論式と一致", abs((sx - sy) / (mu * (lam ** 2 - 1 / lam)) - 1), .01))

# 3b 文献の脂肪（5項ムーニー・リブリン）と、たるみのある靱帯を引っぱった力が理論式と一致
C = (71., 81., 615., 630., 885.)
s = make(X, H, 0, 5e5, C=C, kf=58000., ls=1.15, fib=(1., 0, 0))
s.x.assign((X * [lam, lam ** -.5, lam ** -.5]).astype(np.float32)); s.forces(); f = s.f.numpy()
sx = -f[X[:, 0] > .0299, 0].sum() / A * lam
sy = -f[X[:, 1] > .0299, 1].sum() / A * lam ** -.5
i1, i2 = lam ** 2 + 2 / lam - 3, 2 * lam + 1 / lam ** 2 - 3
W1, W2 = C[0] + C[2] * i2 + 2 * C[3] * i1, C[1] + C[2] * i1 + 2 * C[4] * i2
th = 2 * (lam ** 2 - 1 / lam) * (W1 + W2 / lam) + 58000. * (lam - 1.15) * lam
ok.append(check("脂肪と靱帯の応力が理論式と一致", abs((sx - sy) / th - 1), .01))

# 4 ほぼ非圧縮の片持ち梁のたわみ（ロッキングしないこと）と固有振動数
L, h = .08, .02
X, H = box((16, 4, 4), (L, h, h))
E = 3e4
s = make(X, H, E / 3, 1e6, fixed=X[:, 0] < 1e-9, dt=1e-5)
s.set(g=[0, -1.0, 0], alpha=30.); s.run(80000)
tip = (s.pos() - X)[X[:, 0] > L - 1e-9, 1].mean()
I = h ** 4 / 12
th = -1000 * 1.0 * h * h * L ** 4 / (8 * E * I) - 1.2 * 1000 * 1.0 * L ** 2 / (2 * E / 3)
# 根元の固定で横に縮めない分、立体の解は梁理論より約7%小さい。
# 網目を2倍・3倍に細かくすると梁理論の 0.931, 0.935 倍に落ち着くので、その外挿値 0.937 と比べる。
ok.append(check("ほぼ非圧縮の梁のたわみ（細かい網目の収束値と比較）", abs(tip / (0.937 * th) - 1), .03))
s.set(g=[0, 0, 0], alpha=0.); y = []
for _ in range(1500):
    s.run(50); y.append(s.pos()[X[:, 0] > L - 1e-9, 1].mean())
y = np.array(y) - np.mean(y)
z = np.where((y[:-1] < 0) & (y[1:] >= 0))[0]
z = z + y[z] / (y[z] - y[z + 1])
fq = 1 / (np.diff(z).mean() * 50e-5)
bl = 1.8751 ** 2 / (2 * np.pi) * np.sqrt(E * I / (1000 * h * h * L ** 4))
bl *= 1 / np.sqrt(1 + 1.875 ** 2 * (I / h ** 2) / L ** 2 * (1 + 3 * 1.2) * 1.3)  # 太い梁の補正（近似）
ok.append(check("梁の固有振動数", abs(fq / bl - 1), .05))
amp = np.abs(y[-300:]).max() / np.abs(y[:300]).max()
ok.append(check("減衰なしなら振れ幅が保たれる", abs(1 - amp), .05))

# 5 皮膚の膜：引っぱりの力が2段階の式と一致
X, H = box((2, 2, 1), (.02, .02, .01))
I = lambda i, j: (i * 3 + j) * 2 + 1
Q = np.array([[I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)] for i in range(2) for j in range(2)])
s = make(X, H, 0., 0., quads=Q, qmat=np.tile([10., 700., 1.2, 0], (4, 1)), qrho=np.full(4, 1.),
         qcomp=np.tile([1., 1e9], (4, 1)), qpre=np.ones((4, 2)))
s.x.assign((X * [1.3, 1, 1]).astype(np.float32)); s.forces()
fx = -s.f.numpy()[X[:, 0] > .0199, 0].sum()
ok.append(check("皮膚の膜の張力", abs(fx / ((10 * .3 + 700 * .1) * .02) - 1), .01))

# 9 肩に載せた肩ひもの摩擦：丸い棒に半周かけたひもは、両端の重さの比が e^(摩擦係数×角度) を超えるとすべり出す
def rope(ratio, mu=0.23, R=0.065):
    X, H = box((1, 1, 1), (.01, .01, .01)); X = X + 1.0
    n0, a = len(X), np.linspace(0, np.pi, 41)
    P = np.stack([0 * a, R * np.sin(a), R * np.cos(a)], 1); P = np.concatenate([P[:1] - [0, .03, 0], P, P[-1:] - [0, .03, 0]])
    m = np.full(len(P), 2e-5); m[0], m[-1] = 0.05 * ratio, 0.05
    ij = np.stack([np.arange(len(P) - 1), np.arange(1, len(P))], 1) + n0
    par = np.array([[3000., np.linalg.norm(P[i + 1] - P[i]), 0.05, 1.] for i in range(len(P) - 1)])
    k = np.arange(1, len(P) - 1) + n0
    s = make(np.concatenate([X, P]), H, 250., 5e4, fixed=np.arange(n0 + len(P)) < n0, extra_mass=np.concatenate([np.zeros(n0), m]), springs=ij, spar=par, dt=2e-5,
             strap=dict(idx=k, side=np.zeros(len(k), int), cen=np.zeros((2, 3)), ax=np.array([[1., 0, 0]] * 2), R=R, fric=mu))
    s.set(g=(0, -9.81, 0), alpha=20.); s.run(10000); y0 = s.pos()[n0, 1]; s.set(alpha=0.); s.run(10000)
    return y0 - s.pos()[n0, 1]


lim = np.exp(0.23 * np.pi)
still, slip = rope(lim * 0.93), rope(lim * 1.07)
print(f"   限界の比 {lim:.2f}：7%下で {still * 1000:.2f} mm、7%上で {slip * 1000:.1f} mm すべる")
ok.append(check("限界の手前では肩ひもがすべらない", abs(still) / 0.01, .02))
ok.append(check("限界を超えると肩ひもがすべり出す", 0 if slip > 0.005 else 1, .5))

print(f"\n{sum(ok)} / {len(ok)} 合格")
raise SystemExit(0 if all(ok) else 1)

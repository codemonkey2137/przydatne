"""第6回で足した所の試験：背中の面・呼吸・縫った形・条件の戻し忘れ"""
import numpy as np
from pathlib import Path
src = (Path(__file__).parent / "test_fem.py").read_text("utf8")
exec(src[:src.index("ok = []")])                             # box, make, check を使う
ok = []

# 1 丸い背中に巻いた帯：1節点を押す力は 張力×角度（ラプラスの式）
R, N = 0.13, 81
a = np.linspace(1.4, 4.8, N); d = a[1] - a[0]
X, H = box((1, 1, 1), (.01, .01, .01)); X = X + 1.0; n0 = len(X)
P = np.stack([R * np.sin(a), 0 * a, R * np.cos(a)], 1)
ij = np.stack([np.arange(N - 1), np.arange(1, N)], 1) + n0
L = np.linalg.norm(P[1] - P[0])
par = np.tile([3000., L * 0.98, 0.05, 1.], (N - 1, 1))
fx = np.arange(n0 + N) < n0; fx[n0] = fx[-1] = True
area = np.full(N, 0.02 * L)
s = make(np.concatenate([X, P]), H, 250., 5e4, fixed=fx, extra_mass=np.concatenate([np.zeros(n0), np.full(N, 1e-4)]), springs=ij, spar=par, dt=2e-5,
         back=dict(idx=np.arange(N) + n0, area=area, table=np.full((5, 9), R), y=np.linspace(-.1, .1, 5), t=np.linspace(1.2, 5.0, 9), gap=0., fric=0.))
s.set(alpha=30.); s.run(20000)
m = slice(10, -10)
def tension():
    x = s.pos()[n0:]; l = np.linalg.norm(np.diff(x, axis=0), axis=1)
    e = l - par[:, 1]
    return (par[:, 0] * e)[m].mean()
T = tension(); f = (s.bpress.numpy() * area)[m].mean()
print(f"   張力 {T:.2f} N、1節点を押す力 {f:.4f} N、式 {T * d:.4f} N")
ok.append(check("帯が背中を押す力は張力と曲がりで決まる", abs(f / (T * d) - 1), .03))

# 2 息を吸うと背中の面が胸まわりの分だけ広がり、吐くと元に戻る
h = lambda: np.hypot(*s.pos()[n0:][m][:, [0, 2]].T).mean()
h0 = h(); s.breathe(.03); s.run(20000); h1 = h(); s.breathe(0.); s.run(20000); h2 = h()
ok.append(check("息を吸うと帯の半径が 胸まわり÷2π 広がる", abs((h1 - h0) / (.03 / 2 / np.pi) - 1), .05))
ok.append(check("吐くと元に戻る", abs(h2 - h0) / (h1 - h0), .02))

# 3 条件を当てても、外したあとに値が残らない
import model as M, multi
v0, c0 = dict(M.V), dict(M.COND)
sc = multi.Scene("even", ["run"], ("aged", "sweat", "worn", "breath"))
ok.append(check("条件を当てた準備のあと、組織の値が元のまま", sum(M.V[k] != v0[k] for k in multi.AGED), 0))
g = __import__("design_full").standard()
r = sc.test(g)
ok.append(check("着せて走らせたあとも、値と条件が元のまま", sum(M.V[k] != v0[k] for k in multi.AGED) + (M.COND != c0), 0))
ok.append(check("揺れがどれも有限の値", 0 if np.isfinite(np.array(r["w"]["run"])).all() else 1, 0))
r2 = sc.test(g)
ok.append(check("同じ型なら同じ揺れになる", float(np.abs(np.array(r2["w"]["run"]) - np.array(r["w"]["run"])).max()) / 10, .02))

print(f"\n{sum(ok)} / {len(ok)} 合格")
raise SystemExit(0 if all(ok) else 1)

"""ブラの型を進化させる

  python evolve.py sports              スポブラ（53 個の値）
  python evolve.py regular             普通のブラ（34 個の値）
  python evolve.py sports --gens 5     世代の数を変える（省略すると 30 世代＝380 案）
  python evolve.py sports --random     前の回の型を種にせず、基準の型とランダムな型だけで始める

結果は runs/ に1案ずつ書き足す。途中で止めても、同じ命令で続きから再開する。公開した結果の記録は logs/ にあり、上書きしない。

1. 試した型のうち「揺れと付け根の負荷・きつさ・硬い生地」のどれかで負けていないものを親に選ぶ
2. 混ぜたり少し変えたりして、子の候補を 600 案作る
3. 機械学習（ガウス過程）が、これまでの全結果から候補の成績を予想する
4. 見込みのある案と、まだ分からない案を 12 案だけ実際に着せて動かす
"""
import argparse, json, time
from pathlib import Path
import numpy as np
import design_full, design_bra_full
from score import tight, score

HERE = Path(__file__).parent
DESIGN = dict(sports=design_full, regular=design_bra_full)
FIRST, KIDS, CAND = 32, 12, 600                 # はじめの世代の案の数、1世代で走らせる案の数、作る候補の数


def rows(name):
    return [json.loads(l) for l in (HERE / "logs" / f"{name}.jsonl").read_text("utf8").splitlines()]


def ranked(L):
    return sorted((e for e in L if "r" in e), key=lambda e: -score(e["r"]))


class Features:
    """予想に使う特徴：各所の生地の硬さ（なめらかにした段）と、ほかの寸法"""
    def __init__(self, D, soft):
        self.D, self.soft = D, soft
        self.x, self.y = [v.ravel() for v in np.meshgrid(np.linspace(0, 1, D.GX), np.linspace(0, 1, D.GY))]

    def __call__(self, g):
        D = self.D
        z = D.field(g, self.x, self.y)
        if not self.soft:
            z = sum(1 / (1 + np.exp(-(z - c) / 0.05)) for c in D.CUT) / len(D.CUT)
        return np.concatenate([z, np.asarray(g)[D.N_MAP:]])


class GP:
    """ガウス過程。硬さの地図と寸法で別の長さ尺度を持ち、当てはまりの良い組を選ぶ"""
    def __init__(self, X, y, n_map):
        self.n = n_map
        self.m, self.s = y.mean(), y.std() + 1e-9
        t, best = (y - self.m) / self.s, (-1e18,)
        for a in (1.5, 3., 6.):
            for b in (0.7, 1.4, 2.8):
                for nz in (3e-3, 3e-2):
                    K = self.k(X, X, a, b) + nz * np.eye(len(X))
                    L = np.linalg.cholesky(K)
                    al = np.linalg.solve(L.T, np.linalg.solve(L, t))
                    v2 = t @ al / len(t)
                    ll = -0.5 * len(t) * np.log(v2) - np.log(np.diag(L)).sum()
                    if ll > best[0]:
                        best = (ll, a, b, L, al, v2)
        _, self.a, self.b, self.L, self.al, self.v2 = best
        self.X = X

    def k(self, A, B, a, b):
        n = self.n
        d = lambda P, Q: np.maximum((P ** 2).sum(1)[:, None] + (Q ** 2).sum(1) - 2 * P @ Q.T, 0)
        r = d(A[:, :n], B[:, :n]) / a ** 2 + d(A[:, n:], B[:, n:]) / b ** 2
        q = np.sqrt(5 * r)
        return (1 + q + 5 * r / 3) * np.exp(-q)

    def __call__(self, Z):
        K = self.k(Z, self.X, self.a, self.b)
        v = np.linalg.solve(self.L, K.T)
        return self.m + self.s * (K @ self.al), self.s * np.sqrt(np.maximum(self.v2 * (1 - (v ** 2).sum(0)), 1e-9))


def goals(r):
    return np.array([r["cut"], -tight(r), -r["hard"]])       # どれも大きいほど良い


def front(F):
    """負けていない順の段と、混み具合で並べる"""
    rank, left, k = np.zeros(len(F), int), np.arange(len(F)), 0
    while len(left):
        P = F[left]
        lose = np.array([((P >= p).all(1) & (P > p).any(1)).any() for p in P])
        rank[left[~lose]] = k
        left, k = left[lose], k + 1
    crowd = np.zeros(len(F))
    for r in range(k):
        i = np.where(rank == r)[0]
        for m in range(F.shape[1]):
            o = i[np.argsort(F[i, m])]
            span = np.ptp(F[o, m]) + 1e-9
            crowd[o[[0, -1]]] = 9
            crowd[o[1:-1]] += (F[o[2:], m] - F[o[:-2], m]) / span
    return np.lexsort((-crowd, rank))


def pin(D, g):
    return D.pin(g) if hasattr(D, "pin") else g


def child(rng, D, ft, a, b):
    g = a.copy()
    if rng.random() < 0.7:                                    # かけ合わせ：地図は場所のまとまりで、寸法は1つずつ混ぜる
        x, y, r = rng.random(), rng.random(), rng.uniform(0.2, 0.7)
        w = 1 / (1 + np.exp((np.hypot(ft.x - x, ft.y - y) - r) / 0.08))
        g[:D.N_MAP] = a[:D.N_MAP] * (1 - w) + b[:D.N_MAP] * w
        m = rng.random(len(D.REST)) < 0.5
        g[D.N_MAP:][m] = b[D.N_MAP:][m]
    if rng.random() < 0.8:                                    # 突然変異
        m = rng.random(D.N) < rng.choice([0.05, 0.15, 0.4])
        g[m] += rng.normal(0, rng.choice([0.05, 0.15, 0.3]), m.sum())
    if rng.random() < 0.25:                                   # 地図を隣へずらす、全体を柔らかくする
        z = g[:D.N_MAP].reshape(D.GY, D.GX)
        z = z - rng.uniform(0.02, 0.2) if rng.random() < 0.5 else np.roll(z, rng.choice([-1, 1]), rng.integers(2))
        g[:D.N_MAP] = z.ravel()
    return pin(D, np.clip(g, 0, 1))


def seeds(kind, D):
    """前の回の上位の型を、いまの設計図に直して種にする：[(型, 説明)]"""
    if kind == "regular":                                     # 第6回の Top と、それとは形の違う上位を3つ
        old = ranked(rows("round6_regular"))
        pick = [old[0]]
        for e in old[:120]:
            if len(pick) < 4 and min(np.abs(np.array(e["g"]) - np.array(q["g"])).mean() for q in pick) > .10:
                pick.append(e)
        pick += [e for e in old[10::20] if e not in pick][:4 - len(pick)]
        return [(D.from_sixth(e["g"]), f"第6回の #{e['id']}") for e in pick]
    m3, m5 = ranked(rows("round3_sports")), ranked(rows("round5_sports"))      # 第5回から4つ、第3回から1つ。背中の硬さを変える
    use = [(m5[0], 3.5, 5), (m5[0], 1.5, 5), (m5[len(m5) // 40], 3.5, 5), (m5[len(m5) // 20], 2.5, 5), (m3[0], 3.5, 3)]
    return [(D.from_soft(e["g"], b / 6), f"第{n}回の #{e['id']}") for e, b, n in use]


def first(kind, D, random=False):
    """はじめの世代の案：基準の型、前の回の種、ランダムな型"""
    rng = np.random.default_rng(1000)
    L = [(D.standard(), "今の普通のブラ" if kind == "regular" else "今のスポブラ")] + ([] if random else seeds(kind, D))
    return L + [(D.sample(rng), "はじめの案") for _ in range(FIRST - len(L))]


def propose(kind, D, db, gen):
    """これまでの結果 db から、次の世代の案を1つずつ返す：(型, 親, 選び方, 予想)"""
    rng = np.random.default_rng(1000 + gen)
    ft = Features(D, kind == "sports")
    ok = [e for e in db if "r" in e]
    F = np.array([goals(e["r"]) for e in ok])
    S = np.array([score(e["r"]) for e in ok])
    pool = list(dict.fromkeys([*front(F)[:36], *np.argsort(-S)[:12]]))
    G = np.array([e["g"] for e in ok])
    X = np.array([ft(g) for g in G])
    gp = [GP(X, F[:, k], D.N_MAP) for k in range(3)]
    kids = []
    for _ in range(CAND):
        i, j = rng.choice(pool, 2)
        kids.append((child(rng, D, ft, G[i], G[j]), [ok[i]["id"], ok[j]["id"]]))
    Z = np.array([ft(k[0]) for k in kids])
    mu, sd = [np.array(v) for v in zip(*[p(Z) for p in gp])]
    taken = np.zeros(CAND, bool)
    for n in range(KIDS):
        if n < 5:
            w, how = np.array([1, 15, 30.]), "予想"            # 今の採点で良さそうな案
        elif n < 10:                                         # 採点の重みを振って、一覧の幅を広げる
            w, how = np.array([1, 15 * 4 ** rng.uniform(-1, 1), 30 * 4 ** rng.uniform(-1, 1)]), "幅広げ"
        else:
            w, how = np.array([1, 15, 30.]), "冒険"
        u = w @ mu + (0.5 if n < 10 else 3.0) * np.sqrt((w ** 2) @ sd ** 2)
        near = np.min(np.linalg.norm(Z[:, None] - Z[taken][None], axis=2), 1) if taken.any() else np.full(CAND, 9)
        u[taken | (near < 0.15)] = -1e9
        k = int(np.argmax(u)); taken[k] = True
        yield kids[k][0], kids[k][1], how, [round(float(v), 3) for v in mu[:, k]]


def main():
    ap = argparse.ArgumentParser(description="ブラの型を進化させる")
    ap.add_argument("kind", choices=list(DESIGN))
    ap.add_argument("--gens", type=int, default=30, help="世代の数（はじめの世代を含む）")
    ap.add_argument("--random", action="store_true", help="前の回の型を種にしない")
    ap.add_argument("--out", type=Path, help="書き足すファイル（省略すると runs/<種類>.jsonl）")
    a = ap.parse_args()
    D = DESIGN[a.kind]
    out = a.out or HERE / "runs" / (a.kind + ("_random" if a.random else "") + ".jsonl")
    out.parent.mkdir(parents=True, exist_ok=True)
    db = [json.loads(l) for l in out.read_text("utf8").splitlines()] if out.exists() else []
    from multi import Final
    lab = Final()
    with out.open("a", encoding="utf8") as f:
        def trial(g, gen, par, how, pred=None):
            g = pin(D, g)
            e = dict(id=len(db), gen=gen, par=par, how=how, g=[round(float(v), 4) for v in g], pred=pred)
            try:
                e["r"] = lab.run(e["g"])
            except (FloatingPointError, AssertionError, np.linalg.LinAlgError) as x:
                e["fail"] = str(x)
            db.append(e)
            f.write(json.dumps(e, ensure_ascii=False) + "\n"); f.flush()

        for gen in range(a.gens):
            have = sum(e["gen"] == gen for e in db)          # 途中で止めた世代は、足りない案から続ける
            if have >= (KIDS if gen else FIRST):
                continue
            t0 = time.time()
            old = [e for e in db if e["gen"] < gen]
            todo = propose(a.kind, D, old, gen) if gen else ((g, [], how, None) for g, how in first(a.kind, D, a.random))
            for n, (g, par, how, pred) in enumerate(todo):
                if n >= have:
                    trial(g, gen, par, how, pred)
            ok = [e for e in db if "r" in e]
            b = max(ok, key=lambda e: score(e["r"])); r = b["r"]
            print(f"Gen {gen} 計{len(db)}案 失敗{len(db) - len(ok)}｜最高 {score(r):.1f}点（#{b['id']} 揺れ −{r['sway']:.1f}% 付け根 −{r['root']:.1f}% "
                  f"きつさ {tight(r):.2f} 硬い生地 {r['hard']:.2f}）{time.time() - t0:.0f}秒", flush=True)


if __name__ == "__main__":
    main()

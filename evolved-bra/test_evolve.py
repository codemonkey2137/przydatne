"""探索の再現の試験（GPU 不要）：logs/ の途中までの結果から次の世代を提案させ、実際に試した案と同じになるかを見る"""
import sys
import numpy as np
from evolve import DESIGN, FIRST, KIDS, first, pin, propose, rows

ok = []
for kind, D in DESIGN.items():
    db = rows(kind)
    same = lambda g, e: np.abs(np.round(pin(D, g), 4) - np.array(e["g"])).max() < 1.5e-4
    n = sum(same(g, e) for (g, _), e in zip(first(kind, D), db))
    ok.append(n == FIRST)
    print(f"{'合格' if ok[-1] else '不合格'}  {kind}：はじめの {FIRST} 案のうち {n} 案が一致")
    last = max(e["gen"] for e in db)
    for gen in sorted({1, 5, last // 2, last}):
        real = [e for e in db if e["gen"] == gen]
        got = list(propose(kind, D, [e for e in db if e["gen"] < gen], gen))
        n = sum(same(g[0], e) for g, e in zip(got, real))
        ok.append(n == KIDS)
        print(f"{'合格' if ok[-1] else '不合格'}  {kind}：Gen {gen} の {KIDS} 案のうち {n} 案が一致", flush=True)
print(f"\n{sum(ok)} / {len(ok)} 合格")
sys.exit(0 if all(ok) else 1)

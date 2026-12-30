"""答え合わせ：見つけた型を、学習より細かい網目で測り直す

  python validate.py sports fine      学習と同じ3つの場面
  python validate.py sports hold      学習に使っていない体・運動・条件の3つの場面
  python validate.py regular fine | hold

結果は results/validate_<種類>_<場面>.json
"""
import json, sys, time
from pathlib import Path
import numpy as np
import model as M, multi
from pick import pick
from score import tight, score

HOLD = [("31", "l", ("normal",), {"walk": .15, "up": .15, "run": .20}),
        ("42", "s", ("sweat", "worn"), {"jog": .15, "quick": .10}),
        ("57", "m", ("small",), {"jump": .15, "fast": .10})]


def main(kind, what):
    t, scenes, out = time.time(), HOLD if what == "hold" else multi.FINAL, {}
    lab = multi.Final(scenes, False)
    print(f"準備 {time.time() - t:.0f} 秒", flush=True)
    done = set()
    for name, e in pick(kind).items():
        if e["id"] in done:
            continue
        done.add(e["id"])
        r, q = lab.run(e["g"]), e["r"]
        each = {f"体{s[0]} {M.MOVES[m][0]}": [round(100 * (1 - multi.ratio(np.array(z["w"][m]), sc.none[m])), 1), round(100 * (1 - multi.load_ratio(z["load"][m], sc.none_load[m])), 1)]
                for (sc, w), s, z in zip(lab.sc, scenes, r["scene"]) for m in w}
        out[name] = dict(id=e["id"], score=score(r), sway=r["sway"], root=r["root"], tight=tight(r), strap=r["strap"], hard=r["hard"], each=each)
        print(f"{name} #{e['id']} 点 {score(r):.1f}（学習 {score(q):.1f}） 揺れ −{r['sway']:.1f}%（−{q['sway']:.1f}%） 付け根 −{r['root']:.1f}%（−{q['root']:.1f}%） "
              f"きつさ {tight(r):.2f}（{tight(q):.2f}） 肩 {r['strap']:.2f} kPa  {time.time() - t:.0f} 秒", flush=True)
        for k, (a, b) in each.items():
            print(f"    {k}：揺れ {-a}%  付け根 {-b}%")
    f = Path(__file__).parent / f"results/validate_{kind}_{what}.json"
    f.parent.mkdir(exist_ok=True)
    f.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=float), "utf8")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("sports", "regular") or sys.argv[2] not in ("fine", "hold"):
        sys.exit(__doc__)
    main(*sys.argv[1:])

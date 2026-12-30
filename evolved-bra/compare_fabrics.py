"""見つけたスポブラ（#306）の一部だけ生地を替え、どこが揺れときつさに効いているかを見る：python compare_fabrics.py
学習と同じ3つの場面・粗い網目。結果は results/fabric_parts.json"""
import json, time
from pathlib import Path
import numpy as np
import multi
from pick import pick
from score import score, tight


def swap(where, level):
    """高さ y（0 下〜1 上）で選んだ所の生地を、level 段目（0〜5 ＝ 0.2・0.63・1.34・1.68・2.51・3.10 MPa）に替える"""
    return lambda d: dict(d, map=lambda x, y, m=d["map"]: np.where(where(np.asarray(y) + 0 * np.asarray(x)), level, m(x, y)))


upper, lower = (lambda y: y >= .5), (lambda y: y < .5)
CASES = {"元の型": None, "上半分を 1.68 MPa にそろえる": swap(upper, 3), "上半分を 0.2 MPa": swap(upper, 0), "下半分を 0.2 MPa": swap(lower, 0),
         "肩ひもを 0.2 MPa": lambda d: dict(d, strap=0), "下の帯を 1.34 MPa": lambda d: dict(d, band=2), "下の帯を 1.68 MPa": lambda d: dict(d, band=3)}

if __name__ == "__main__":
    t, g, out = time.time(), pick("sports")["evolved"]["g"], {}
    lab = multi.Final()
    for name, mod in CASES.items():
        multi.MOD = mod
        try:
            r = lab.run(g)
        finally:
            multi.MOD = None
        out[name] = dict(sway=r["sway"], root=r["root"], tight=tight(r), score=score(r))
        print(f"{name}：揺れ −{r['sway']:.1f}%  付け根 −{r['root']:.1f}%  きつさ {tight(r):.2f}  点 {score(r):.1f}  （{time.time() - t:.0f} 秒）", flush=True)
    f = Path(__file__).parent / "results/fabric_parts.json"
    f.parent.mkdir(exist_ok=True)
    f.write_text(json.dumps(out, ensure_ascii=False, indent=1), "utf8")

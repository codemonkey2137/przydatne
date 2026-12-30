"""学習の記録から、比べる型を選ぶ。選び方は2種類で共通

  standard  基準の型（記録の1つ目）
  top       採点の点がいちばん高い型
  evolved   結果の表で Evolved と呼ぶ型。揺れの減少が基準より1ポイント以上多く、きつさ・付け根の負荷・肩の圧力でも
            基準に負けない型のうち、点がいちばん高いもの（スポブラ #306、普通のブラ #368）
"""
from evolve import ranked, rows
from score import tight


def pick(kind, L=None):
    L = L or rows(kind)
    s, order = L[0]["r"], ranked(L)
    wins = lambda r: r["sway"] >= s["sway"] + 1 and tight(r) < tight(s) and r["root"] >= s["root"] and r["strap"] < s["strap"]
    return dict(standard=L[0], top=order[0], evolved=next((e for e in order if wins(e["r"])), order[0]))


if __name__ == "__main__":
    from score import score
    for k in ("sports", "regular"):
        for n, e in pick(k).items():
            r = e["r"]
            print(f"{k:8s}{n:9s} #{e['id']:<4d} 点 {score(r):6.1f}  揺れ −{r['sway']:.1f}%  付け根 −{r['root']:.1f}%  きつさ {tight(r):.2f}  肩 {r['strap']:.2f} kPa")

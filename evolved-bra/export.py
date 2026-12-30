"""型を着せて動かし、表の数値と、画面で見る立体を書き出す

  python export.py                           スポブラと普通のブラの Standard・Evolved を、6つの運動で（結果の表と同じ条件）
  python export.py --moves run --only sports_evolved
  python export.py --log runs/sports.jsonl --id 40 --name my_bra      自分で探した型

数値は results/six_moves.json に、立体は web/data/moves/ に入る。立体は python serve.py で見る。
体は、胸が大きめ・左が 13 % 大きい1人分（体の番号 11）、細かい網目。
"""
import argparse, json, time
from pathlib import Path
import numpy as np
import model as M, run as R, multi, evaluate as E, design_full, design_bra_full
from pick import pick
from score import REF, tight

HERE = Path(__file__).parent
OUT, TABLE = HERE / "web/data/moves", HERE / "results/six_moves.json"
SIX = ["walk", "up", "down", "run", "fast", "jump"]
LABEL = dict(none="ブラなし", sports_standard="スポブラ Standard", sports_evolved="スポブラ Evolved", regular_standard="普通のブラ Standard", regular_evolved="普通のブラ Evolved")
STD = dict(body=2.0173175386027418, side=1.3126981824517738)     # きつさ 1.0 の基準 [kPa]：この体での、スポブラ Standard の圧力
EVERY = 2                                                    # 画面用は1周 60 こまを 30 こまに減らす
kept = {}


class Show(multi.Scene):
    """ブラなしの1周分も残す"""
    def all_moves(self, s, keep=None):
        return super().all_moves(s, kept if keep is None and not kept else keep)


def write(name, c, fr, off):
    """体の中の節点を除き、皮膚・布・肩ひもの節点だけを残す"""
    OUT.mkdir(parents=True, exist_ok=True)
    c = dict(c, period=2 * M.STEP_T, frames=M.FPS_STRIDE // EVERY, nodes=fr.shape[1] - off)
    (OUT / f"{name}.json").write_text(json.dumps(c, ensure_ascii=False, default=float), "utf8")
    (OUT / f"{name}.bin").write_bytes(R.pack(fr[EVERY - 1::EVERY, off:], -0.35, 0.7 / 65535).tobytes())
    names = {p.stem for p in OUT.glob("*.json")} - {"index"}
    (OUT / "index.json").write_text(json.dumps(sorted(names)), "utf8")


def cloth(kind, d, b):
    """布の升ごとの生地 [MPa]。前の布、背中の布の順"""
    B = b.back
    if kind == "bra":
        E_ = [c[0] / 1e6 for c in d["cups"]] + [d["band_E"]]
        return [E_[int(v)] for v in np.asarray(b.fabric).ravel()] + [d["band_E"]] * len(B["quad"]), d["strap_E"]
    E_ = [c[0] / 1e6 for c in d["cloths"]]
    rear = np.repeat(np.where(np.arange(22) < 3, d["band"], d["back"]), B["ids"].shape[1] - 1)      # 下の3段は帯
    return [E_[int(v)] for v in np.asarray(b.fabric).ravel()] + [E_[int(v)] for v in rear], E_[d["strap"]]


def wear(lab, key, label, e, save=True):
    keep = {}; r = lab.test(e["g"], keep); s = keep["s"]; b = s.garment; NB, off = len(lab.X), lab.b.off
    d = (design_bra_full if len(e["g"]) == design_bra_full.N else design_full).decode(e["g"])
    raw = dict(body=float(np.sqrt((r["body"] ** 2 * E.AREA + r["back"] ** 2 * E.AREA_BACK) / (E.AREA + E.AREA_BACK))), side=r["side"])
    t = tight(dict(strap=r["strap"], **{k: raw[k] / STD[k] * REF[k] for k in raw}))
    ij, par = s.spr[0].numpy(), s.spr[1].numpy(); ns = len(b.strap_lines)
    chain = [[int(a) - off, int(c) - off] for a, c in ij[:ns]] + [[int(a) - off, int(c) - off] for (a, c), z in zip(ij[ns:], par[ns:]) if z[3] == 2]
    quad = np.concatenate([(b.quad + NB).ravel(), np.asarray(b.back["quad"]).ravel()]) - off
    mpa, strap = cloth(lab.kind, d, b)
    out = {}
    for m in lab.moves:
        fr, ch, _ = keep[m]
        w = np.array(r["w"][m])
        out[m] = dict(sway=float(np.mean(multi.cut(w, lab.none[m]))), root=100 * (1 - multi.load_ratio(r["load"][m], lab.none_load[m])), mm=w.tolist())
        if save:
            M.set_move(m)
            write(f"{key}-{m}", dict(label=label, id=e["id"], tight=t, strap_kpa=r["strap"], hard=r["hard"], **out[m], chest=np.round(ch[EVERY - 1::EVERY], 5).tolist(), quad=quad.tolist(), mpa=np.round(mpa, 3).tolist(),
                                     strap_mpa=round(float(strap), 3), chain=chain, back=[int(v) - off for v in b.back["idx"]], columns=int(b.back["ids"].shape[1]) - 2, kind=lab.kind), fr, off)
    M.set_move("run")
    return dict(label=label, id=e["id"], tight=t, strap_kpa=r["strap"], hard=r["hard"], sway=float(np.mean([v["sway"] for v in out.values()])), root=float(np.mean([v["root"] for v in out.values()])), moves=out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*", choices=list(LABEL)[1:], help="着せる型（省略すると4つ全部）")
    ap.add_argument("--moves", nargs="*", choices=list(M.MOVES), default=SIX)
    ap.add_argument("--log", type=Path, help="自分の学習の記録")
    ap.add_argument("--id", type=int, help="その記録の中の番号（省略すると、点がいちばん高い型）")
    ap.add_argument("--name", default="mine", help="書き出す名前（英数字と _）")
    ap.add_argument("--no-view", action="store_true", help="立体は書き出さず、数値だけ")
    a = ap.parse_args()
    if a.log:
        L = [json.loads(l) for l in a.log.read_text("utf8").splitlines()]
        from evolve import ranked
        use = {a.name: next(e for e in L if e["id"] == a.id) if a.id is not None else ranked(L)[0]}
    else:
        P = {f"{k}_{n}": e for k in ("sports", "regular") for n, e in pick(k).items()}
        use = {n: P[n] for n in a.only or list(LABEL)[1:]}
    t0 = time.time()
    lab = Show("11", a.moves, ("normal",), False, "l")
    print(f"体の準備 {time.time() - t0:.0f} 秒", flush=True)
    if not a.no_view:
        for m in a.moves:
            fr, ch, _ = kept[m]; M.set_move(m)
            write(f"none-{m}", dict(label="ブラなし", sway=0, root=0, mm=np.round(lab.none[m], 1).tolist(), chest=np.round(ch[EVERY - 1::EVERY], 5).tolist(), kind="none"), fr, lab.b.off)
        M.set_move("run")
    res = {}
    print(f"\n{'':22s}{'揺れ':>6s}{'付け根':>7s}{'肩 kPa':>8s}{'きつさ':>6s}")
    for k, e in use.items():
        r = res[k] = wear(lab, k, LABEL.get(k, k), e, not a.no_view)
        print(f"{k:22s}{-r['sway']:+7.1f}%{-r['root']:+8.1f}%{r['strap_kpa']:8.2f}{r['tight']:8.2f}   （{time.time() - t0:.0f} 秒）", flush=True)
        for m, v in r["moves"].items():
            print(f"    {M.MOVES[m][0]:8s} 揺れ {-v['sway']:+6.1f}%  付け根 {-v['root']:+6.1f}%")
    f = TABLE if not a.log and not a.only and a.moves == SIX else TABLE.with_name("last_export.json")
    f.parent.mkdir(exist_ok=True)
    f.write_text(json.dumps(res, ensure_ascii=False, indent=1), "utf8")
    print("数値：", f.relative_to(HERE))


if __name__ == "__main__":
    main()

"""materials.py などからdocs/PARAMETERS.mdを作る：python param_list.py"""
from pathlib import Path
import materials as m, model as M

keys = list(m.T)
GROUP = [("体の組織", keys[:keys.index("yaw")]), ("走り方", keys[keys.index("yaw"):keys.index("fric")]), ("ブラと肌", keys[keys.index("fric"):])]
NAME = dict(fat="脂肪の硬さ", gland="乳腺の硬さ÷脂肪の硬さ", muscle="筋肉の硬さ", skin_k1="皮膚の伸び始めの硬さ", skin_k2="皮膚が張ったあとの硬さ", skin_h="皮膚の厚さ",
            lig_E="クーパー靱帯の硬さ", lig_phi="靱帯が占める割合", septum="靱帯が密な所の倍率", slack="線維のたるみが取れる伸び", visc="粘り", yaw="胸郭のねじれ",
            roll="胸郭の横の傾き", pitch="胸郭の前後の傾き", rise="胴の上下の幅", pivot="傾く中心の深さ", contact="足が着いている時間", fric="肌と生地の摩擦",
            strap_back="肩ひもの背中側の長さ", cup_c="普通のブラのカップの硬さ（横）", cup_w="普通のブラのカップの硬さ（縦）", cup_fit="普通のブラのカップを胸より小さく作る割合", wing_E="普通のブラの脇から背中の布の硬さ", band_E="普通のブラの帯の硬さ", strap_E="肩ひもの硬さ",
            sp_E="スポブラ本体の硬さ", sp_band="スポブラの下の帯の硬さ", ease_cup="スポブラを体より小さく作る割合（胸）", ease_band="下の帯を体より小さく作る割合")
FIX = [
    ("脂肪の硬さの式の係数", "71・81・615・630・885 Pa", "5個。倍率は上の「脂肪の硬さ」"),
    ("密度", "脂肪 950、乳腺 1070、筋肉 1050、すべる層 950、皮膚 1100 kg/m³", "5個"),
    ("乳房の裏のすべる層の硬さ", f"{m.SLIDE_E:.0f} Pa", "もとにした解析の値"),
    ("体積の変わりにくさ", f"{m.K_BULK / 1000:.0f} kPa", "計算上の値"),
    ("乳房の中心の位置", f"体の中心から {M.C_S * 1000:.0f} mm", ""),
    ("乳房の底の半幅、上と下の高さ", f"{M.RA * 1000:.0f}・{M.RB_U * 1000:.0f}・{M.RB_L * 1000:.0f} mm", "3個。大きさで倍率が変わる"),
    ("前への出っぱり", "小 21.6・中 35.7・大 50 mm", "体積 310・515・769 mL に対応"),
    ("乳房以外の皮下脂肪の厚さ", "12 mm", "仮定"),
    ("1歩の時間", f"{M.STEP_T} 秒", ""),
    ("地面反力の左右・前後の最大", f"体重の {M.MU_SIDE}・{M.MU_FWD} 倍", "2個。一般的な値"),
    ("重力", "9.81 m/s²", ""),
    ("縫った形の先端の高さ", f"立った位置より {M.LIFT['sports'] * 1000:.0f} mm 上", "仮定"),
    ("カップの厚さと重さ", f"{m.CUP_H * 1000:.2f} mm、{m.FOAM_M} kg/m²", "2個"),
    ("生地の厚さ", "普通の帯 1.0、スポブラ本体 0.8、下の帯 1.6 mm", "3個"),
    ("生地の重さ", "0.30・0.26・0.54 kg/m²", "3個、同じ順"),
    ("ワイヤー", "鋼 210 GPa、断面 2.0×0.8 mm", "断面は仮定"),
    ("肩ひもの幅と厚さ", "普通 12×1.2、スポブラ 40×0.8 mm", "仮定"),
    ("肩を押す圧力", f"普通 {m.SHOULDER_P['bra'] / 1000}、スポブラ {m.SHOULDER_P['sports'] / 1000} kPa", "2個。実測。肩ひもの張力に直す"),
    ("帯の背中側の長さ", "脇から 16 cm", "仮定"),
]
import design, design_bra, design_soft, design_bra_full, design_full
RUN = [("第2回 スポブラ", design, "design.py"), ("普通のブラ", design_bra, "design_bra.py"), ("第3回 柔らかさ重視のスポブラ", design_soft, "design_soft.py")]
GENE = dict(back=("背中の布の生地", 0, ""), back_h=("背中の中央で残す高さの割合", 100, "%"), back_x=("肩ひもの背中側の横位置（体の中心から）", 1000, "mm"), ease_cup=("胸の部分を体より小さく作る割合", 100, "%"), ease_band=("下の帯を体より小さく作る割合", 100, "%"), strap_w=("肩ひもの幅", 1000, "mm"),
            strap_pos=("肩ひもの位置（体の中心から）", 1000, "mm"), strap_side=("肩ひもの付け根の位置（カップの中央寄り 0〜脇寄り）", 1, ""), strap_p=("肩を押す圧力（肩ひもの張り）", .001, "kPa"), neck=("襟ぐりの高さ（今の型との差）", 1000, "mm"), strap=("肩ひもの生地", 0, ""), band=("下の帯の生地", 0, ""),
            cup_top=("カップが覆う高さ（胸の下から上までを 0〜1）", 1, ""), cup_slope=("カップの上の縁の傾き", 1, ""), cup_fit=("カップを胸より小さく作る割合", 100, "%"), band_top=("帯の上の縁の高さ", 1000, "mm"),
            band_E=("帯の硬さ", 1, "MPa"), strap_E=("肩ひもの硬さ", 1, "MPa"), wire=("ワイヤー（なし・樹脂・鋼）", 0, ""), wing_E=("脇から背中の布の硬さ", 1, "MPa"))
def genes(n, D, f):
    soft = D is design_soft
    cloth = "、".join(f"{E / 1e6:.2g}" if E < 3e5 else f"{E / 1e6:.2f}" for E, *_ in (design_soft.CLOTHS if soft else M.FABRICS)) + " MPa" if D is not design_bra else "柔らかい編み・発泡カップ・硬い織り"
    o = [f"### {n}（{D.N} 個、`{f}`）", "", "| 値 | 個数 | 動かす範囲 |", "|---|---|---|", f"| 場所ごとの生地（横 {D.GX}×縦 {D.GY} の点、左右対称） | {D.N_MAP} | {cloth} |"]
    if soft:
        o.append(f"| 場所ごとの伸びにくい向き（横 {D.DX}×縦 {D.DY} の点） | {D.DX * D.DY} | 縦と横の硬さの比が最大 {D.ANISO:g} 倍 |")
    for k, lo, hi in D.REST:
        if k.startswith("dir"):
            continue
        name, u, unit = GENE[k]
        if k == "strap_pos" and D is design_bra:
            name, u, unit = "肩ひもの付け根の位置（カップの中央寄り 0〜脇寄り）", 1, ""
        o.append(f"| {name} | 1 | {f'{int(hi)} 種類から' if not u else f'{lo * u:g}〜{hi * u:g} {unit}'.strip()} |")
    return o + [""]
FULL = [("第6回 スポブラ（完成版）", design_full.N, "design_full.py", "第3回の型", design_full.BACK), ("第7回 普通のブラ（作り直し）", design_bra_full.N, "design_bra_full.py", "普通のブラの型", [("strap_side", *r[1:]) if r[0] == "strap_pos" else r for r in design_bra_full.REST if r not in design_bra.REST and r[0] not in design_bra_full.FIXED])]
def full(n, N, f, base, rows):
    return [f"### {n}（{N} 個、`{f}`）", "", f"{base}に足した値と、範囲を変えた値だけを書く。", "", "| 値 | 動かす範囲 |", "|---|---|"] + [f"| {GENE[k][0]} | {f'{int(hi)} 種類から' if not GENE[k][1] else f'{lo * GENE[k][1]:g}〜{hi * GENE[k][1]:g} {GENE[k][2]}'} |" for k, lo, hi in rows] + [""]
out = ["# 計算に使っている値の一覧", "",
       f"幅を持たせている値は {len(keys)} 個（" + "、".join(f"{g} {len(k)}" for g, k in GROUP) + f"）。ほかに固定した値が {len(FIX)} 項目、数字にして 43 個ある（合わせて {len(keys) + 43} 個）。",
       "ブラの進化では、これとは別に、型を決める値を自由に変える：" + "、".join(f"{n} {D.N} 個" for n, D, _ in RUN) + "、" + "、".join(f"{n} {N} 個" for n, N, *_ in FULL) + "。中身は下の「進化で変える値」。",
       "この一覧は `python param_list.py` で `materials.py` から作り直せる。", "",
       "確かさ：本文＝論文の本文で確認／要旨＝要旨や検索結果の数値だけ確認／静的＝走行ではない試験に合わせた／仮定＝文献値が見つからず置いた値", ""]
for g, ks in GROUP:
    out += [f"## {g}（{len(ks)}個）", "", "| 値 | 使っている数 | 考えられる幅 | 確かさ | 出どころ・意味 |", "|---|---|---|---|---|"]
    out += [f"| {NAME[k]} | {m.T[k][0]:g} {m.T[k][3]} | {m.T[k][1]:g}〜{m.T[k][2]:g} | {m.T[k][4]} | {m.T[k][5]} |" for k in ks] + [""]
out += ["## 第4回だけで使う肩の値（8個。上の数には入っていない）", "", "| 値 | 使っている数 | 備考 |", "|---|---|---|",
        f"| 肩の丸みの半径 | {M.SH_R * 1000:.0f} mm | 画面の体の形から測った |", f"| 肩の傾き | {M.SH_SLOPE:.0f} 度 | 同じ |",
        f"| 肩の丸みの中心（左右・上下・前後） | {'・'.join(f'{v * 1000:.0f}' for v in M.SH_O)} mm | 3個。同じ |",
        f"| 肩の前後の動き | ±{M.GIRDLE['fwd'] * 1000:.0f} mm | 仮定（見た目と同じ目安の値） |", f"| 肩の上がり | 最大 {M.GIRDLE['lift'] * 1000:.0f} mm | 仮定 |",
        f"| 肩の動きの遅れ | {M.GIRDLE['lag']} 度 | 仮定。1周を360度とする |", ""]
out += [f"## 固定した値（{len(FIX)}項目）", "", "| 値 | 使っている数 | 備考 |", "|---|---|---|"] + [f"| {a} | {b} | {c} |" for a, b, c in FIX]
out += ["", "## 進化で変える値", ""] + sum((genes(*r) for r in RUN), []) + sum((full(*r) for r in FULL), [])
out += ["第7回の普通のブラは、カップの生地を 0.2・1.34・3.10 MPa の編みと 1.5 MPa の発泡カップ（厚さ約 4 mm）の4種類から選ぶ。肩ひもの幅 16 mm と、カップの下の帯の長さ 15 mm は、見た目のため固定した（34 個のうち肩ひもの幅の1個は動かない）。背中の中央は伸びないホック。", ""]
out += ["## 採点（決めごと）", "", "点 ＝ 揺れの減少 % − 15 × きつさ − 30 × 硬い生地。きつさは、胸・脇・肩を押す圧力を今のスポブラ（1.50・1.51・2.65 kPa）と比べ、1 を基準にした値。",
        "第5回からは、揺れの減少のかわりに、揺れと付け根の負荷を合わせた減少を使う。ホックの硬さ 5000 N/m と幅 約 4 cm は仮定。",
        "第3回は硬い生地を硬さに比例して数え、胸の先のまわりは 2 倍、脇の上の縁は 1.5 倍に数える。重みと倍率はどれも仮定。"]
(Path(__file__).parent / "docs/PARAMETERS.md").write_text("\n".join(out) + "\n", "utf8")
print(len(keys), [len(k) for _, k in GROUP], len(FIX))

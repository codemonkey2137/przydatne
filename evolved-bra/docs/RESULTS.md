# 揺れにくくて楽なブラの型を、計算で探す

胸の揺れを有限要素法で計算し、揺れを抑えながら体を締め付けないブラの型を、遺伝的アルゴリズムで探した研究です。約4,600の型を試しました。数値はすべて計算の結果で、人が着けて測った値ではありません。

## 結果

6つの運動（歩く、階段の上り・下り、走る、速く走る、ジャンプ）の平均です。揺れと負荷は、ブラなしと比べた減り方を示します。

| | スポブラ Standard | スポブラ Evolved | 普通のブラ Standard | 普通のブラ Evolved |
|---|---|---|---|---|
| 先端の揺れ | −58% | **−59%** | −33% | −33% |
| 付け根の負荷 | −39% | **−53%** | −29% | −30% |
| 肩の圧力 | 2.7 kPa | **1.8 kPa** | 4.6 kPa | **2.7 kPa** |
| 肩ひもの幅 | 40 mm | 49 mm | 16 mm | 16 mm |
| ワイヤー | なし | なし | 鋼 | **なし** |

- **スポブラ**：揺れは同じくらいのまま、きつさの目安が 1.00 から 0.49 に下がりました。
- **普通のブラ**：見た目に関わるひもの幅と下の帯の長さをそろえて比べました。揺れは同じまま、肩の圧力が約4割減り、ワイヤーもなくなりました。
- **走るとき**：Evolved どうしの揺れの減少は、スポブラ 57%、普通のブラ 15% でした。

Standard は計算用の基準の型で、特定の商品ではありません。Evolved は探索で見つけた型です。

## 方法

1. 胸を脂肪・乳腺・皮膚・靱帯・筋肉に分け、GPU を使って有限要素法で動きを計算する
2. ブラを着せる。体には貼り付けず、押し合う力と摩擦だけで支える
3. 運動の動きを胴に与え、揺れ、付け根の負荷、体を押す圧力を測る
4. 揺れが減るほど点を上げ、きつさと硬い生地の量で点を引く
5. 点の高い型を組み合わせて次の型を作る。機械学習の予想で、見込みのある型だけを計算する

学習では、汗をかいた肌、へたった生地、深い呼吸、合わないサイズ、皮膚の支えが弱い体も条件に入れました。

## 研究の流れ

| 回 | 変えたこと | 試した型 | 結果 |
|---|---|---|---|
| 1 | 採点の試し | 92 | 布を広げるだけで点が上がる抜け穴が見つかり、採点を直した |
| 2 | 直した採点で本番 | 1,985 | 胸の上側と脇は硬め、下側と帯は柔らかい型が残った |
| 3 | 柔らかい生地を優先 | 998 | 揺れは同じまま、1.68 MPa 以上の生地が 34% から 19% に減った |
| 4 | 肩ひもと肩の動きを追加 | − | Standard との差が、約17ポイントから約11ポイントに縮んだ |
| 5 | 4つの運動、左右差、付け根の負荷 | 380 | 弱点だった付け根の負荷を改善した |
| 6 | 背中まで一周する布、汗やへたり | 799 | スポブラの完成版。普通のブラは見た目が不自然で、第7回で作り直した |
| 7 | 普通のブラの見た目を固定 | 380 | 普通のブラの完成版 |

第6回は、体の形を直すために途中で止めた39案を含みます。

## 分かったこと

- **きつさが同じなら、Evolved のほうが揺れない。** 均一な生地をゆるめてきつさをそろえた型は −50%、Evolved は −59% でした。肩ひもの幅なども違うので、生地の配置だけの効果ではありません。
- **胸の上側の支えが、揺れによく効く。** 下側の支えは、付け根の負荷に効きました。
- **下の帯は、柔らかくてもずれ続けない。** 走り始めて5周以内に上がりきり、30周目まで同じ高さでした。

## 実測との比較

| | 計算 | 実測 |
|---|---|---|
| 走る・ブラなし。先端の揺れ（左右・上下・前後、mm） | 66・77・51 | 77・85・60（24人） |
| ジャンプ・スポブラ。ブラなしと比べて残る上下の揺れ | 58% | 56%（12人） |

走りの実測は、体の形と材質を決めるときに使ったので、独立した答え合わせにはなりません。ジャンプの実測は使っていません。

## 負けた所と限界

- 走るときの付け根の負荷は、スポブラの Standard のほうが少し減った（−73% と −70%）
- ジャンプの付け根の負荷は、普通のブラの Standard のほうが減った（−32% と −28%）
- 下の帯のずれは、同じきつさの均一な型のほうが小さい（胸の下で 8 mm と 11 mm）
- 胸の上側の細かい生地の配置には、まだ検討の余地がある。硬さを 1.68 MPa でそろえても、揺れはほぼ同じだった（−54.7% と −54.3%。学習と同じ3つの条件の平均）。一方で着心地は良くなっていて、体を押す圧力から計算したきつさは、どちらの型も均一な標準型の約半分（1.00 → 0.51）だった
- 上の表は、胸が大きめの1人分の体の結果。学習に使っていない体と運動でも、傾向は同じだった
- 揺れは、胸の先端では実測に近いが、谷間や脇のほうでは実測より小さい。胸の表面19点の平均は、左右・上下・前後で 27・32・21 mm（実測は 39・42・37 mm。走る・ブラなし）
- 圧力は立った姿勢の値で、運動中の締め付けは測っていない
- 走る以外の胴の動きと、一部の値には仮定がある
- 縫いやすさ、蒸れ、着脱のしやすさ、疲れは考えていない
- 採点の重みは決めごとで、変えれば選ばれる型も変わる

## 主な参考文献

- Milligan, Scurr (2015) [Measurement of breast motion across the breast surface leads to better recommendations for breast support](https://ojs.ub.uni-konstanz.de/cpa/article/view/6486/5853). ISBS
- Chiu, Lee (2015) [Evaluation of breast supports with different bras during jump-landing maneuvers](https://ojs.ub.uni-konstanz.de/cpa/article/view/6456/5823). ISBS
- Chen, Sun, Liu ほか (2024) [Construction of multi-component finite element model to predict biomechanical behaviour of breasts during running and quantification of the stiffness impact of internal structure](https://doi.org/10.1007/s10237-024-01862-2). Biomech Model Mechanobiol
- Liu, Sun, Ji, Yick, Cai (2025) [Effects of elasticity distribution on pressure and breast displacement for sports bras based on numerical simulation](https://doi.org/10.1177/15589250251352043). J Eng Fibers Fabrics
- Sun, Yick, Cai ほか (2021) [Finite Element Analysis on Contact Pressure and 3D Breast Deformation for Application in Women's Bras](https://doi.org/10.1007/s12221-021-0878-0). Fibers Polym
- White, Scurr, Mills [Breast support implications for female recreational athletes during steady-state running](https://ojs.ub.uni-konstanz.de/cpa/article/view/5600/5094). ISBS

全部の一覧は [REFERENCES.md](REFERENCES.md) にあります。

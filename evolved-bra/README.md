# Evolved Bra 1.1 — porównanie 3D i zapis GIF

[Otwórz polską przeglądarkę modeli](https://codemonkey2137.github.io/przydatne/evolved-bra/) · [Dokumentacja autora po angielsku](README.en.md) · [Źródło](https://github.com/Yu-muimi/evolved-bra/tree/66680015355ca42b1a811e2f4ea246933764ee4a)

Na początku po lewej zobaczysz model sportowy Standard, a po prawej model bez stanika. Oba warianty można zmienić. Wspólna kamera i suwak pokazują modele w tej samej fazie biegu. Przeciągnięcie obraca widok, a dwa palce lub kółko myszy zmieniają powiększenie. Kwadrat w rogu powiększa pojedynczy model. Spacja wstrzymuje i wznawia ruch.

W przeglądarce z WebGL 2 działa pięć gotowych animacji biegu. Zakładka **Wyniki** pokazuje liczby dla marszu, wchodzenia i schodzenia po schodach, biegu, szybkiego biegu i skoku. Tabela działa także bez WebGL. Wszystkie wartości pochodzą z symulacji jednej sylwetki. Porównanie procentowe odnosi się do modelu bez stanika. Nacisk na barki i wskaźnik ucisku dotyczą pozycji stojącej.

## Endless i GIF

[Obejrzyj zapętlony GIF 800 × 400 z porównaniem modelu sportowego i sylwetki bez stanika](https://codemonkey2137.github.io/przydatne/evolved-bra/docs/images/Evolved-Bra-1.1_sportowy-bez_800x400.gif) · 2,88 s · 72 klatki · prędkość 0,25×

**Endless** powtarza animację bez końca. Po wyłączeniu odtwarzanie zatrzyma się na końcu bieżącego cyklu. Przycisk **Nagraj GIF** zapisuje jeden pełny cykl od bieżącego położenia. Można nagrywać również podczas pauzy. Wybierz **Pobierz GIF**, żeby zapisać gotowy plik. Pętla w pliku jest zawsze nieskończona.

Wybierz rozmiar od 500 × 250 do 1000 × 500 dla dwóch widoków albo od 250 × 250 do 500 × 500 po powiększeniu jednej strony. Podczas nagrywania zachowane są orientacja kamery, zbliżenie, prędkość, tryb stałego tułowia i ustawienia suwaków. Generowanie klatek oraz kodowanie GIF odbywa się w przeglądarce.

## Suwaki w panelu Fizyka

Grawitacja, jędrność, tłumienie i masa dotyczą obu modeli. Przycisk **Sportowy / brak** przywraca zestawienie ze sportowym wariantem. **Reset suwaków** przywraca oryginalną animację bez zmiany kamery.

Po zmianie suwaków przeglądarka przybliża ruch za pomocą modelu masy na sprężynie z tłumieniem. Moduł `web/response.js` filtruje składowe okresowe położeń węzłów skóry i materiału. Korzysta z częstotliwości, tłumienia i ugięcia zapisanych w `info.json`. Stopień podparcia zależy od bazowej redukcji ruchu. Wpływ grawitacji zależy od orientacji tułowia i ruchomości węzła. Przy dużych odchyleniach ograniczane są wzmocnienie i ugięcie. Są to założenia wizualizacji.

Pod zmodyfikowanymi modelami widać zakres ruchu względem tułowia w trzech osiach, uśredniony dla dwóch punktów pomiarowych. Zmiana suwaków nie uruchamia ponownie obliczeń metodą elementów skończonych. Tabela **Wyniki**, wskaźnik ucisku i nacisk na barki dotyczą parametrów bazowych.

## Uruchomienie lokalne

W tym katalogu uruchom `python serve.py` i otwórz [localhost:9655](http://localhost:9655/). Do odtwarzania zapisanych danych wystarcza standardowy Python i przeglądarka. Skrypty obliczeniowe uruchamia się osobno. Po instalacji zależności z `requirements.txt` polecenie `python export.py` wylicza komplet animacji i aktualizuje listę w `web/data/moves/index.json`. Autor zaleca GPU NVIDIA. Tryb CPU jest znacznie wolniejszy.

## Pochodzenie

Kod, materiały i wyniki autorstwa Yu-muimi z rewizji `66680015355ca42b1a811e2f4ea246933764ee4a` udostępniono na [licencji MIT](LICENSE). Zobacz też [informacje o Three.js i MakeHuman](THIRD_PARTY.md).

Adaptacja do GitHub Pages przenosi wejście do `index.html`, dostosowuje serwer lokalny, dodaje polski interfejs, sterowanie czasem i kamerą oraz widok wyników. Oryginalny kod rysowania w `web/viewer.js` korzysta ze wspólnej geometrii sylwetki i uproszczonego wyszukiwania najbliższych węzłów. Kod obliczeń, logi i dane liczbowe pozostają bez zmian.

---

# evolved-bra

日本語 | [English](README.en.md)

胸の揺れを有限要素法で計算し、揺れを抑えながら体を締め付けないブラの型を、進化計算と機械学習で探すプログラムと、その結果です。

*Finite-element simulation of breast motion on the GPU, with an evolutionary search for bra patterns that reduce motion without squeezing the body. Documentation is in Japanese. Start with `python export.py` to reproduce the results table, or `python evolve.py sports` to run your own search.*

## 結果

![5つの型の結果](docs/images/results.png)

6つの運動（歩く、階段の上り・下り、走る、速く走る、ジャンプ）の平均。揺れと負荷は、ブラなしと比べた減り方です。

| | スポブラ Standard | スポブラ Evolved | 普通のブラ Standard | 普通のブラ Evolved |
|---|---|---|---|---|
| 先端の揺れ | −58% | **−59%** | −33% | −33% |
| 付け根の負荷 | −39% | **−53%** | −29% | −30% |
| 肩の圧力 | 2.7 kPa | **1.8 kPa** | 4.6 kPa | **2.7 kPa** |
| ワイヤー | なし | なし | 鋼 | **なし** |

- 揺れは同じくらいのまま、着心地が良くなりました。スポブラは、体を押す圧力から計算したきつさが約半分（1.00 → 0.49）です。普通のブラは、肩の圧力が約4割減りました。
- Standard は計算用の基準の型で、特定の商品ではありません。Evolved は探索で見つけた型です。
- **数値はすべて計算の結果で、人が着けて測った値ではありません。** 胸が大きめの1人分の体の値で、圧力は立った姿勢の値です。実測と合わない所、負けた所、仮定は [docs/RESULTS.md](docs/RESULTS.md) に書いてあります。

[運動ごとの比較（画像）](docs/images/by_motion.png)

## 必要なもの

- NVIDIA の GPU（作者は RTX 4070 SUPER で確かめました）
- Python 3.10
- 画面を見るためのブラウザ

GPU がなくても、同梱した「走る」の立体を見ることと、`test_evolve.py` はできます。

## 使い方

```
git clone https://github.com/Yu-muimi/evolved-bra.git
cd evolved-bra
python -m venv .venv
.venv\Scripts\activate          （Linux は source .venv/bin/activate）
pip install -r requirements.txt
```

確かめたのは Windows 11 だけです。Linux では試していません。

### 立体で見る

```
python serve.py
```

2つの型を並べて動かします。はじめから入っているのは「走る」だけで、ほかの運動は次の `export.py` で増えます。

### 結果の表を計算し直す

```
python export.py
```

4つの型を着せて6つの運動をさせ、表の数値を `results/six_moves.json` に、立体を `web/data/moves/` に書き出します。約20分かかりました（RTX 4070 SUPER）。

### 自分で探す

```
python evolve.py sports
python evolve.py regular
```

1案に約1分、380案で約6時間です。結果は1案ずつ `runs/` に書き足すので、途中で止めても同じ命令で続きから再開します。見つけた型は、次のように着せて見られます。

```
python export.py --log runs/sports.jsonl --name my_bra
```

`--id 40` を付けると、点の1位ではなく、その番号の型を着せます。

条件を変えたいときは、ここを直します。

| 変えたいこと | ファイル |
|---|---|
| きつさや硬い生地をどれだけ嫌うか | `score.py` の `WEIGHT` |
| 学習に使う体・運動・着け方 | `multi.py` の `FINAL` |
| 型の値の範囲 | `design_full.py`、`design_soft.py`（スポブラ）、`design_bra_full.py`、`design_bra.py`（普通のブラ） |
| 組織と動きの値 | `materials.py`、`model.py` の `MOVES` |

### 確かめる

```
python test_evolve.py           探索が、記録と同じ案を提案するか（GPU 不要）
python test_fem.py              有限要素法を、式で解ける問題と比べる
python test_back.py             背中の帯と、着け方の条件
python validate.py sports hold  学習に使っていない体と運動で測る
python compare_fabrics.py       見つけた型の、どこの生地が効いているか
python compare_markers.py       胸の表面19点の動きを、24人の実測と比べる
python band_slip.py             下の帯が、走るうちに上へずれるか
```

`validate.py` は細かい網目で3つの体を計算するので、30分ほどかかります。

GPU やドライバーが違うと、数値が少し変わるかもしれません。その差で学習の途中の選び方が変わるので、`evolve.py` をはじめから走らせても、同じ型に行き着くとは限りません。

## しくみ

1. 胸を脂肪・乳腺・皮膚・靱帯・筋肉に分け、有限要素法で動きを計算する
2. ブラを着せる。体には貼り付けず、押し合う力と摩擦だけで支える
3. 運動の動きを胴に与え、揺れ、付け根の負荷、体を押す圧力を測る
4. 点 ＝ 揺れと付け根の負荷の減り方 − 15 × きつさ − 30 × 硬い生地の量。重みは作者の決めごと
5. 点の良い型を混ぜて次の候補を 600 案作り、ガウス過程の予想で 12 案に絞って計算する

## ファイル

| ファイル | 中身 |
|---|---|
| `solver.py` | GPU の有限要素法 |
| `model.py`、`materials.py` | 体・動き・ブラの作り、材料の値と出どころ |
| `run.py`、`evaluate.py`、`multi.py` | 着せて動かす、測る、体と条件の組 |
| `design*.py` | 数の並びとブラの型の変換 |
| `score.py`、`evolve.py`、`pick.py` | 採点、探索、比べる型の選び方 |
| `export.py`、`serve.py`、`web/` | 数値と立体の書き出し、画面 |
| `param_list.py`、`body_shape.py` | 値の一覧を作る、まわりの体の形を作る（MakeHuman のデータが別に必要） |
| `logs/` | 学習の全記録（1行に1案：型の値、親、測った値） |

説明書：[結果と限界](docs/RESULTS.md)、[研究の経過](docs/HISTORY.md)、[値の一覧](docs/PARAMETERS.md)、[文献](docs/REFERENCES.md)、[AI エージェント向けの案内](AGENTS.md)

## アイデアのもと

[@ru__ru__ru__ru](https://x.com/ru__ru__ru__ru) さんが X に投稿した、胸部の有限要素解析を見て始めました（[1](https://x.com/ru__ru__ru__ru/status/2136375020251484313)、[2](https://x.com/ru__ru__ru__ru/status/2136341815746031794)、[3](https://x.com/ru__ru__ru__ru/status/2136337948304154794)、[4](https://x.com/ru__ru__ru__ru/status/2136339966364119100)）。組織の硬さなど、一部の値も投稿を参考にしています。プログラムは独自に書いたもので、ご本人はこのリポジトリに関わっていません。

## ライセンス

プログラムと結果は [MIT](LICENSE)。同梱しているほかの人の成果物は [THIRD_PARTY.md](THIRD_PARTY.md) にまとめました。

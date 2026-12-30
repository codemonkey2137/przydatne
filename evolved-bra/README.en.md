# evolved-bra

[日本語](README.md) | English

A program that simulates breast motion with the finite element method, then uses evolutionary computation and machine learning to search for bra patterns that reduce motion without squeezing the body. The results are included.

The other documents, the viewer and the program output are in Japanese.

## Results

![Results for the five cases](docs/images/results.png)

*The labels in the image are in Japanese. Columns, left to right: no bra, sports bra (Standard, Evolved), regular bra (Standard, Evolved). Rows, top to bottom: motion at the tip, load at the base of the breast, shoulder pressure, strap width, underwire (none, none, steel, none). Colors show the Young's modulus of the fabric in MPa; gray marks the band and straps of the regular bra.*

Averages over six activities: walking, climbing stairs, descending stairs, running, fast running and jumping. Motion and load are reductions relative to wearing no bra.

| | Sports bra, Standard | Sports bra, Evolved | Regular bra, Standard | Regular bra, Evolved |
|---|---|---|---|---|
| Motion at the tip | −58% | **−59%** | −33% | −33% |
| Load at the base of the breast | −39% | **−53%** | −29% | −30% |
| Shoulder pressure | 2.7 kPa | **1.8 kPa** | 4.6 kPa | **2.7 kPa** |
| Underwire | None | None | Steel | **None** |

- Motion stayed about the same while the calculated comfort measures improved. For the sports bra, tightness, computed from the pressure on the body, was roughly halved (1.00 → 0.49). For the regular bra, shoulder pressure fell by about 40%.
- "Standard" is a reference pattern made for the calculation, not a specific product. "Evolved" is the pattern found by the search.
- **All figures are simulation results, not measurements on people.** They are for a single body with a larger bust, and the pressures are for a standing posture. [docs/RESULTS.md](docs/RESULTS.md) (Japanese) lists where the model disagrees with measurements, where the evolved patterns did worse, and what was assumed.

[Comparison by activity (image)](docs/images/by_motion.png)

## Requirements

- An NVIDIA GPU (tested by the author on an RTX 4070 SUPER)
- Python 3.10
- A web browser for the viewer

Without a GPU, you can still view the included 3D running data and run `test_evolve.py`.

## Usage

```
git clone https://github.com/Yu-muimi/evolved-bra.git
cd evolved-bra
python -m venv .venv
.venv\Scripts\activate          (on Linux: source .venv/bin/activate)
pip install -r requirements.txt
```

This has only been tested on Windows 11, not on Linux.

### View in 3D

```
python serve.py
```

This plays two patterns side by side. Only running is included at first; the `export.py` step below adds the other activities.

### Recompute the results table

```
python export.py
```

This fits the four patterns, runs the six activities, and writes the figures to `results/six_moves.json` and the 3D data to `web/data/moves/`. It took about 20 minutes on an RTX 4070 SUPER.

### Run your own search

```
python evolve.py sports
python evolve.py regular
```

Each candidate takes about one minute, so 380 candidates take about six hours. Results are appended to `runs/` one candidate at a time, so if you stop partway, the same command resumes from there. To fit and view a pattern you found:

```
python export.py --log runs/sports.jsonl --name my_bra
```

Add `--id 40` to use the pattern with that number instead of the top-scoring one.

To change the conditions, edit these:

| What to change | File |
|---|---|
| How strongly to penalize tightness and stiff fabric | `WEIGHT` in `score.py` |
| Bodies, activities and wearing conditions used in the search | `FINAL` in `multi.py` |
| Ranges of the pattern parameters | `design_full.py`, `design_soft.py` (sports bra); `design_bra_full.py`, `design_bra.py` (regular bra) |
| Tissue and motion values | `materials.py`, and `MOVES` in `model.py` |

### Checks

```
python test_evolve.py           Does the search propose the same candidates as the log? (no GPU needed)
python test_fem.py              Compare the finite element solver with problems that have analytical solutions
python test_back.py             Back band and wearing conditions
python validate.py sports hold  Evaluate on bodies and activities not used in the search
python compare_fabrics.py       Which fabric regions of the evolved pattern matter
python compare_markers.py       Compare the motion of 19 surface points with measurements from 24 people
python band_slip.py             Does the underband ride up while running?
```

`validate.py` computes three bodies on a fine mesh, so it takes about 30 minutes.

Results may differ slightly with a different GPU or driver. Such differences can change which candidates are chosen along the way, so running `evolve.py` from the start will not necessarily arrive at the same pattern.

## How it works

1. Divide the breast into fat, glandular tissue, skin, ligaments and muscle, and compute its motion with the finite element method.
2. Fit the bra. It is not glued to the body; it is held only by contact forces and friction.
3. Apply the motion of each activity to the torso, and measure the motion, the load at the base of the breast, and the pressure on the body.
4. Score = reduction in motion and base load − 15 × tightness − 30 × amount of stiff fabric. The weights are the author's choice.
5. Combine high-scoring patterns into 600 new candidates, narrow them down to 12 using Gaussian process predictions, and simulate those.

## Files

| File | Contents |
|---|---|
| `solver.py` | Finite element solver on the GPU |
| `model.py`, `materials.py` | Construction of the body, motion and bra; material values and their sources |
| `run.py`, `evaluate.py`, `multi.py` | Fitting and moving, measuring, combinations of bodies and conditions |
| `design*.py` | Conversion between parameter vectors and bra patterns |
| `score.py`, `evolve.py`, `pick.py` | Scoring, search, choosing the patterns to compare |
| `export.py`, `serve.py`, `web/` | Export of figures and 3D data, viewer |
| `param_list.py`, `body_shape.py` | Generate the parameter list; generate the surrounding body shape (requires MakeHuman data, not included) |
| `logs/` | Full search logs (one candidate per line: pattern parameters, parents, measured values) |

Documents: [Guide for AI agents](AGENTS.en.md). In Japanese: [Results and limitations](docs/RESULTS.md), [Research history](docs/HISTORY.md), [Parameter list](docs/PARAMETERS.md), [References](docs/REFERENCES.md).

## Origin of the idea

This project began with the finite element analyses of the breast that [@ru__ru__ru__ru](https://x.com/ru__ru__ru__ru) posted on X ([1](https://x.com/ru__ru__ru__ru/status/2136375020251484313), [2](https://x.com/ru__ru__ru__ru/status/2136341815746031794), [3](https://x.com/ru__ru__ru__ru/status/2136337948304154794), [4](https://x.com/ru__ru__ru__ru/status/2136339966364119100)). Some values, such as tissue stiffness, were also informed by those posts. They also suggested two of the checks: comparing with a uniform-fabric bra at half the tightness, and testing whether the underband shifts. The code was written independently.

## License

The code and results are released under the [MIT License](LICENSE). Third-party material included here is listed in [THIRD_PARTY.md](THIRD_PARTY.md).

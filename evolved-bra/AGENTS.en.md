# AGENTS.en.md

[日本語](AGENTS.md) | English

Guidance for AI agents working in this repository. For the human-facing description, see [README.en.md](README.en.md).

## What this program does

It simulates breast motion with the finite element method (on the GPU, with NVIDIA Warp) and searches for bra patterns by evolutionary computation, scoring each one on motion, load at the base of the breast, tightness and the amount of stiff fabric. All Python files are at the top level and import one another.

## Commands

```
pip install -r requirements.txt
python test_evolve.py                 # No GPU, a few seconds. Does the search propose the same candidates as the log?
python test_fem.py                    # Correctness of the solver
python test_back.py                   # Back band and wearing conditions
python export.py                      # Results table and 3D data. About 20 minutes
python export.py --only sports_evolved --moves run      # Just one
python validate.py sports hold        # Cases not used in the search
python evolve.py sports               # Search. Can be resumed
python serve.py --no-open             # http://localhost:9655
```

After any change, make sure at least the three tests above pass. If Japanese output is garbled on Windows, use `python -X utf8`.

## Data flow

`design_*.py` (vector of values from 0 to 1 → pattern) → `model.py` (body, motion, fabric mesh) → `run.py` (fit and move) → `solver.py` (GPU computation) → `evaluate.py`, `multi.py` (measure) → `score.py` (score) → `evolve.py` (next candidates)

- Sports bra patterns are defined in `design_full.py` (53 parameters), built on `design_soft.py` and `design.py`. Regular bra patterns are defined in `design_bra_full.py` (34 parameters), built on `design_bra.py`.
- `multi.Scene.dress` tells the two types apart by the number of pattern parameters (53 or 34). If you change either number, check this function too.
- Material and motion values are in `materials.py`. After changing them, regenerate `docs/PARAMETERS.md` with `python param_list.py`.

## Things to watch

- **`logs/` is the record behind the published results. Do not modify it.** New searches go to `runs/`.
- `data/back.json` is the back shape read by the simulation. Changing it changes every result.
- Settings in `model.py` (`NX`, `V`, `COND`, `MOVE` and others) are module-level variables, switched with `set_size`, `set_side`, `set_move` and `set_cond`. When using two bodies in one process, always switch them again before fitting a bra (`multi.Scene` does this).
- Run GPU computations one at a time. Running several at once is not faster.
- Some patterns make the simulation diverge and raise `FloatingPointError`. The search records these as failures and does not use them.
- Motion can always be reduced by simply squeezing harder. When comparing results, always report tightness and shoulder pressure along with motion.
- Do not change values in `materials.py` just to match measurements. When you change one, state its source; if it is not in the literature, mark it as an assumption (`仮定`).
- Lengths are in metres; x = left–right (left is positive), y = up, z = forward. Use mm and kPa for anything shown to the user.

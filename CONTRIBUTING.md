# Team Workflow

## Golden rules
1. **Never push to `main` directly.** Create a branch and open a Pull Request (PR).
2. **Never commit data or model files.** `.gitignore` already blocks them, so don't force-add them.
3. **At least one teammate reviews each PR** before it is merged.
4. **Shared logic goes in `src/`, not in notebooks.** If two people need the same function, move it into `src/`.

## Branch naming
| Prefix | Use for | Example |
|--------|---------|---------|
| `eda/` | data exploration | `eda/traffic-distribution` |
| `feat/` | new code in `src/` | `feat/lag-features` |
| `model/` | model tuning experiments | `model/xgboost-tuning` |
| `fix/` | bug fixes | `fix/split-leakage` |
| `docs/` | README / slides | `docs/presentation-outline` |

## Daily loop
```bash
git checkout main
git pull                          # get teammates' latest work
git checkout -b feat/my-change    # new branch
# ... work ...
git add <files>
git commit -m "feat: add hour-of-day features"
git push -u origin feat/my-change
# then open a Pull Request on GitHub
```

## Commit messages
Start with a type: `feat:`, `fix:`, `eda:`, `model:`, `docs:`, `test:`, `refactor:`.

## Notebooks
- Name them `NN_topic_initials.ipynb`, e.g. `01_eda_traffic_hk.ipynb`, `03_xgboost_tuning_ab.ipynb`.
- Each person edits **only their own notebooks**. Merge conflicts in `.ipynb` files are hard to fix.
- **Restart & Clear Output** before committing. This keeps diffs small. Optional: `pip install nbstripout && nbstripout --install` strips outputs automatically.
- Import shared code like this:
  ```python
  import sys; sys.path.append("..")
  from src.data import load_config, load_traffic, time_split
  ```

## Experiments
- Use `random_state: 42` from the config so everyone's results are reproducible.
- Don't commit your local `reports/results/metrics.csv` or `cm_*.png`. Only M1's official end-of-Phase-2 run is committed.
- Every model is evaluated on the **same chronological test set**. Don't create your own random split, or your numbers won't be comparable.
- To add a model, register it in `src/models.py`. Then everyone can run it with `python -m src.train --models <name>`.

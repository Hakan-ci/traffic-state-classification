# Notebooks

Naming: `NN_topic_initials.ipynb`. Each person edits only their own notebooks.

| # | Notebook | Owner | Purpose |
|---|----------|-------|---------|
| 01 | `01_data_overview_hk.ipynb` | M1 | Tables, how they relate, target definition, split check |
| 02 | `02_target_time_<initials>.ipynb` | M2 | State transitions, time patterns, class shift across splits |
| 03 | `03_features_leakage_<initials>.ipynb` | M3 | Missing values, correlations, future-information leakage check, `drop_cols` |
| 04 | `04_lag_features_<initials>.ipynb` | M4 | (optional) Lag/rolling feature checks |
| 05 | `05_linear_<initials>.ipynb` | M1 | Dummy, persistence, Logistic Regression |
| 06 | `06_knn_svm_<initials>.ipynb` | M2 | k-NN, SVM |
| 07 | `07_trees_<initials>.ipynb` | M3 | Decision Tree, Random Forest, feature importance |
| 08 | `08_boosting_<initials>.ipynb` | M4 | XGBoost, LightGBM, CatBoost |
| 09 | `09_results_<initials>.ipynb` | M1 | Leaderboard from the official `metrics.csv` |

This table matches [TASKS.md](../TASKS.md). If you add a notebook, give it the next number.

Starter cell:
```python
import sys; sys.path.append("..")
from src.data import load_config, load_traffic, time_split
cfg = load_config()
df = load_traffic(cfg)
```

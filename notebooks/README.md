# Notebooks

Naming: `NN_topic_initials.ipynb`. Each person edits only their own notebooks.

| # | Notebook | Owner | Purpose |
|---|----------|-------|---------|
| 01 | `01_data_overview_hk.ipynb` | Hakan (M1) | Tables, how they relate, target definition, split check |
| 02 | `02_feature_analysis_<initials>.ipynb` | | Correlations, time patterns, leaky-feature check |
| 03 | `03_baselines_<initials>.ipynb` | | Dummy, LogReg, k-NN, SVM, Decision Tree |
| 04 | `04_ensembles_<initials>.ipynb` | | RF, XGBoost, LightGBM, CatBoost + tuning |
| 05 | `05_results_figures_<initials>.ipynb` | | Final plots for the slides → `reports/figures/` |

Starter cell:
```python
import sys; sys.path.append("..")
from src.data import load_config, load_traffic, time_split
cfg = load_config()
df = load_traffic(cfg)
```

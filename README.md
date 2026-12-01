# 🚦 Traffic State Classification — Smart City Digital Twin

Class project: **forecasting each district's traffic state 1 hour ahead** from urban sensor data, using classical ML and gradient boosting models.

**Dataset:** [Smart City Digital Twin Ecosystem Dataset (Kaggle)](https://www.kaggle.com/datasets/razanihababdellatif/smart-city-digital-twin-ecosystem-dataset): a synthetic, multi-table dataset covering 3 years (2023–2025) of simulated hourly data for 20 districts.

---

## Task & key decisions

These were decided in Phase 1. Details are in [data/README.md](data/README.md).

| Decision | Choice | Why |
|---|---|---|
| Task | Predict the state of district *d* at hour **t+1** using everything known at hour *t* | A realistic use case. Current speed and volume are legitimate inputs because the label comes from the next hour. |
| Target | `traffic_state`, **derived** from `congestion_index` at t+1 (the raw data has no state column) | Free < 25 ≤ Moderate < 50 ≤ Heavy → **52% / 31% / 17%** |
| Features | traffic at t + districts, weather, public transport, air quality, power grid, emergencies (all at t) + city events scheduled for t+1 | 520,802 rows × 72 columns (54 after `drop_cols` + 18 lag/rolling features) |
| Split | Chronological 70/10/20 on timestamps; the last hour before each cut-off is dropped | Labels never come from a later split |
| Primary metric | **Macro-F1** (we also report accuracy, balanced accuracy and weighted-F1) | Classes are imbalanced |
| Baseline to beat | **Persistence**: next hour's state = current state → **77.9% accuracy, 0.750 macro-F1** (test) | A model that can't beat this has learned nothing useful |

---

## Models

| # | Model | Needs scaling | Library |
|---|-------|:---:|---------|
| 0 | Dummy (majority-class baseline) | – | scikit-learn |
| 1 | Logistic Regression | ✅ | scikit-learn |
| 2 | k-Nearest Neighbors | ✅ | scikit-learn |
| 3 | Support Vector Machine | ✅ | scikit-learn |
| 4 | Decision Tree | – | scikit-learn |
| 5 | Random Forest | – | scikit-learn |
| 6 | XGBoost | – | xgboost |
| 7 | LightGBM | – | lightgbm |
| 8 | CatBoost | – | catboost |

**Evaluation:** accuracy, balanced accuracy, macro-F1, weighted-F1 and confusion matrices, all measured on a **chronological** test set.

---

## Project structure

```
traffic-state-classification/
├── configs/
│   └── config.yaml          # file names, target, time column, split, model list
├── data/
│   ├── raw/                 # original Kaggle CSVs (NOT committed to git)
│   └── processed/           # cleaned / merged data (NOT committed to git)
├── notebooks/               # EDA & experiments (see naming rules in CONTRIBUTING.md)
├── src/
│   ├── data.py              # loading + chronological train/val/test split
│   ├── features.py          # time features + preprocessing pipeline
│   ├── models.py            # model registry (all 9 models in one place)
│   ├── evaluate.py          # metrics + confusion matrix plots
│   └── train.py             # trains & evaluates all models from the CLI
├── models/                  # saved .joblib models (NOT committed)
├── reports/
│   ├── figures/             # plots used in the slides
│   └── results/             # metrics tables (CSV)
├── presentation/            # slide outline, task split, final deck
├── tests/                   # sanity tests (e.g. no time leakage)
├── .github/                 # CI workflow + PR template
├── requirements.txt
└── CONTRIBUTING.md          # team workflow — READ THIS FIRST
```

---

## Setup

```bash
git clone https://github.com/Hakan-ci/traffic-state-classification.git
cd traffic-state-classification
python3.12 -m venv .venv           # tested with Python 3.12 (or: uv venv --python 3.12 .venv)
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### Get the data

Each teammate downloads the data locally. It is never pushed to GitHub.

```bash
# needs a Kaggle API token in ~/.kaggle/kaggle.json
kaggle datasets download -d razanihababdellatif/smart-city-digital-twin-ecosystem-dataset -p data/raw --unzip
```

Or download the files manually from Kaggle and put them in `data/raw/`.

### Configure

`configs/config.yaml` is already set up. The main settings are `forecast_horizon_h` (1), `state_bins` / `state_labels` (the class cut-offs), `join_tables` (which context tables to join) and `drop_cols`. Change them there, not in the code.

### Run

```bash
python -m src.train                                  # all models
python -m src.train --models dummy logreg xgboost   # a subset
pytest                                               # sanity tests
```

The run writes:
- `reports/results/metrics.csv`, a comparison table for the slides
- `reports/figures/cm_<model>.png`, one confusion matrix per model
- `models/<model>.joblib`, the fitted pipelines

---

## Results

Test set (2025-05-26 → 2025-12-31). Sorted by macro-F1.

| Model | Accuracy | Balanced Acc. | Macro-F1 | Fit (s) |
|-------|---------:|--------------:|---------:|--------:|
| CatBoost | 0.927 | 0.917 | 0.922 | 121 |
| XGBoost | 0.927 | 0.917 | 0.922 | 91 |
| LightGBM | 0.927 | 0.916 | 0.922 | 45 |
| Random Forest | 0.925 | 0.912 | 0.918 | 17 |
| Decision Tree | 0.922 | 0.909 | 0.915 | 19 |
| SVM (RBF, 20k rows) | 0.901 | 0.883 | 0.890 | 12 |
| k-NN | 0.887 | 0.862 | 0.871 | 3 |
| Logistic Regression | 0.880 | 0.863 | 0.868 | 91 |
| Persistence (rule baseline) | 0.779 | 0.749 | 0.750 | 0 |
| Dummy (majority class) | 0.519 | 0.333 | 0.228 | 4 |

From the official `python -m src.train` run at the end of Phase 2 (`reports/results/metrics.csv`, lag features on).
Every model beats persistence. The three boosters are tied (+0.172 macro-F1 over persistence), and Random Forest is
within 0.004 of them at a fraction of the training time. Charts: `reports/figures/09_*.png` (notebook 09);
confusion matrices: `reports/figures/cm_<model>.png`.

---

## Team

Four members (M1–M4). Names, roles, models and slides are in [TASKS.md](TASKS.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow.

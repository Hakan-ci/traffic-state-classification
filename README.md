# 🚦 Traffic State Classification — Smart City Digital Twin

Class project: predicting **traffic state** from urban sensor data using classical ML and gradient boosting models.

**Dataset:** [Smart City Digital Twin Ecosystem Dataset (Kaggle)](https://www.kaggle.com/datasets/razanihababdellatif/smart-city-digital-twin-ecosystem-dataset): a synthetic, multi-table dataset covering 3 years of simulated urban dynamics.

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
git clone https://github.com/<your-org>/traffic-state-classification.git
cd traffic-state-classification
python -m venv .venv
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

Open `configs/config.yaml` and set the values marked `TODO`: the traffic file name, the target column and the timestamp column.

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

| Model | Accuracy | Balanced Acc. | Macro-F1 |
|-------|---------:|--------------:|---------:|
| Dummy | – | – | – |
| … | | | |

*(Fill these in from `reports/results/metrics.csv`.)*

---

## Team

| Name | Role / Responsibility |
|------|----------------------|
| Hakan | |
| | |
| | |

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow.

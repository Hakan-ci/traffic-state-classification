# Team Task Split

Four members, equal workload. Each person owns **one EDA area, a set of models, 3 slides, and PR reviews**.
Fill in the names, then commit this file to `main`.

## Decisions (locked in Phase 1)

Read these before starting. Details are in [README.md](README.md#task--key-decisions) and [data/README.md](data/README.md).

- **Task:** forecast each district's traffic state **1 hour ahead**. Each row is (district, hour t). Features are known at t, and the label comes from t+1.
- **Target:** `traffic_state` is **derived** from `congestion_index` at t+1: Free < 25 ≤ Moderate < 50 ≤ Heavy (52 / 31 / 17%).
- **Current-hour `congestion_index`, `average_speed_kmh` and `traffic_volume` are legitimate features. Do not drop them.** Leakage now means *future* information (from t+1 or later).
- **Primary metric:** macro-F1. **Baseline to beat:** persistence (current state = next state), 77.9% accuracy / 0.750 macro-F1 on test (`python -m src.train --models persistence`).
- **Split:** chronological 70/10/20 via `time_split(..., horizon_h=1)`. Never use a random split.
- Data loading (`load_traffic`) takes about 10 s and returns 520,802 rows × 72 columns with all tables joined (54 after `drop_cols` + 18 lag/rolling features).

| ID | Name | Data area | Models | Slides |
|----|------|-----------|--------|--------|
| **M1** | Hakan Cihan | Data loading & config | Dummy, Logistic Regression + results table | 1, 3, 6 (+ merge final deck) |
| **M2** | Hamzeh Alrifai | Target & time analysis | k-NN, SVM | 2, 4, 9 |
| **M3** | Cemal Faruk Tuğrul | Feature & leakage analysis | Decision Tree, Random Forest | 5, 10, 11 |
| **M4** | Mesut Kaan | Feature engineering | XGBoost, LightGBM, CatBoost | 7, 8, 12 |

**Review rotation:** M1 reviews M2's PRs, M2 reviews M3, M3 reviews M4, M4 reviews M1.

---

## Phase 1: Data & EDA (Week 1)

> ✅ **M1 is done** (PR #1). The config is filled in, and `python -m src.train` runs once PR #1 is merged.

### M1: Data loading & config
- [x] Download the dataset and list every table: rows, columns, dtypes and how the tables relate
- [x] Find the traffic table, the **target column** and its classes, and the **timestamp column**
- [x] Fill in the `TODO`s in `configs/config.yaml`
- [x] If the traffic data needs other tables (weather, events, …), add the join to `src/data.py`
- [x] Document the tables in `data/README.md`
- [x] Notebook: `01_data_overview_<initials>.ipynb`
- Branch: `eda/data-overview`

### M2: Target & time analysis
- [x] Start from the class distribution in notebook 01 / `reports/figures/target_distribution.png` (already done) and discuss the imbalance
- [x] **Transition matrix:** state at t → state at t+1, overall and by hour of day. Where does persistence fail? (Rush-hour onsets are the interesting cases.)
- [x] Traffic state by hour of day, day of week and month (heatmap or line plots)
- [x] Does the class distribution shift between train, val and test? (Because of the chronological split, this matters.)
- [x] Save the figures to `reports/figures/`
- [x] Notebook: `02_target_time_<initials>.ipynb`
- Branch: `eda/target-time`

### M3: Feature & leakage analysis
- [x] Missing values and outliers for each feature
- [x] Correlation heatmap, and how each feature is distributed within each class (box plots)
- [x] **Leakage hunt (future information):** train a depth-2 Decision Tree. It should score close to persistence (~77% accuracy), not ~100%. If it gets ~100%, find the feature that carries information from t+1. Also check that the joined features line up in time: `event_next_hour` should mark the *target* hour, and the other tables should be at hour t.
- [x] Find redundant or useless columns: near-duplicates (`feels_like_c` vs `temperature_c`, `total_renewable` vs solar+wind), constant columns, and `*_sensor_status`. Propose a `drop_cols` list with a reason for each. **Do not drop current congestion, speed or volume.**
- [x] Notebook: `03_features_leakage_<initials>.ipynb`
- Branch: `eda/features-leakage`

### M4: Feature engineering
- [x] Add lag and rolling features to `src/features.py` for `congestion_index`, `average_speed_kmh` and `traffic_volume`. Suggested: lags t-1, t-2, t-24, t-168, plus 3-hour and 24-hour rolling means. Compute them **per `district_id`** using **past data only**. Look values up by exact hour (like `make_target` in `src/data.py`), because some hours are missing. Compute them on the full table **before** `time_split`, so the first rows of val/test still have history. This is safe because lags only look backward.
- [x] Add a config flag `features.add_lag_features: true/false` so the team can compare runs with and without them
- [x] Write a test in `tests/` proving that no lag feature uses future rows
- Notebook (optional): `04_lag_features_<initials>.ipynb`
- Branch: `feat/lag-features`

---

## Phase 2: Modeling (Week 2)

Everyone uses the **same split and preprocessing** from `src/`. Tuning happens on the **validation** set. Only the final model touches the **test** set.

### M1: Dummy, Logistic Regression + results table
- [x] **Persistence baseline:** predict that next hour's state equals the current one (bin the current `congestion_index`), and add it as a row in `metrics.csv` / the leaderboard
- [x] Baseline numbers (Dummy) and a tuned LogReg (`C`, `class_weight="balanced"` vs. none)
- [x] Interpret the LogReg coefficients: which features push toward "Heavy"?
- [x] Build the final comparison notebook that reads `reports/results/metrics.csv` and makes the leaderboard chart (macro-F1, accuracy, fit time)
- Notebook: `05_linear_<initials>.ipynb`, `09_results_<initials>.ipynb`

### M2: k-NN, SVM
- [x] k-NN: **subsample the training set** like SVM (`train.svm_max_samples`). Predicting 104k test rows against 364k training rows is very slow. Then tune `k`, compare `weights="uniform"` vs. `"distance"`, plot validation F1 against k *(done with the training-set size as a tuned setting: the full set scores +0.028 val macro-F1 over 20k and predicts in seconds, so k-NN uses all rows; accepted in PR #12)*
- [x] SVM: compare linear and RBF kernels and tune `C` / `gamma` (subsample if it's slow)
- [ ] Confusion matrices: your models vs. the best model. Which classes get confused? *(validation part done in notebook 06: M2 models vs. persistence; the comparison with the overall best model follows on slide 9 from the official `cm_*.png`)*
- Notebook: `06_knn_svm_<initials>.ipynb`

### M3: Decision Tree, Random Forest
- [x] DT: tune `max_depth`, plot train vs. validation score against depth (overfitting curve), and visualize a shallow tree
- [x] RF: tune `n_estimators`, `max_depth`, `min_samples_leaf`
- [x] Feature importance: impurity-based vs. permutation importance, and whether they agree
- Notebook: `07_trees_<initials>.ipynb`

### M4: XGBoost, LightGBM, CatBoost
- [x] Tune the key parameters for each (`learning_rate`, `max_depth`/`num_leaves`, `n_estimators` with early stopping on val)
- [x] Compare the 3 boosters on accuracy, macro-F1 and **training time**
- [ ] Optional: CatBoost with native `cat_features` vs. one-hot encoding
- Notebook: `08_boosting_<initials>.ipynb`

✅ **End of Phase 2:** each person registers their best hyperparameters in `src/models.py` via a PR. M1 then deletes any local `reports/results/metrics.csv` (runs now update the file instead of overwriting it, so old rows would stay) and runs `python -m src.train` once on `main` to produce the official `metrics.csv` and the confusion matrices. These files are in `.gitignore`, so add them with `git add -f`. Then re-run `notebooks/09_results_hk.ipynb` and commit its `09_*.png` figures and the README results table.

> 📌 **Only that official run is committed.** Don't commit the `reports/results/metrics.csv` or `cm_*.png` files from your own local runs. They would conflict, and they mix tuned and untuned numbers.

---

## Phase 3: Presentation (Week 3)

Each person makes their 3 slides from their own results and **presents their own slides**. M1 merges everything into one deck in `presentation/`.

| # | Slide | Owner |
|---|-------|-------|
| 1 | Title & team | M1 |
| 2 | Problem: why forecast traffic state one hour ahead? | M2 |
| 3 | Dataset: digital twin, tables, 3-year span, synthetic | M1 |
| 4 | Target: derived from congestion at t+1, class imbalance, transitions | M2 |
| 5 | Key features, time patterns & leakage findings | M3 |
| 6 | Method: target definition, table joins, preprocessing, chronological split that drops the last hour before each cut-off (why not random?) | M1 |
| 7 | Models overview: baseline → linear → distance → trees → boosting | M4 |
| 8 | Results leaderboard (vs. the persistence baseline) | M4 |
| 9 | Confusion matrices: best vs. worst model | M2 |
| 10 | Feature importance | M3 |
| 11 | Discussion: surprises, limits of synthetic data | M3 |
| 12 | Conclusion | M4 |

- [x] Shared deck draft ready (M1 merges): `presentation/traffic_state_classification.pptx` / `.pdf`, built by `presentation/build_deck.js`
- [ ] Full team rehearsal with timing, ~1–1.5 min per slide
- [ ] Each person prepares answers to 2 likely questions about their own part

---

## Checkpoints

| When | What |
|------|------|
| Day 2 | ✅ M1: config filled in (PR #1), so everyone can run `python -m src.train` once it's merged |
| End of week 1 | All EDA PRs merged |
| End of week 2 | All models tuned and the official `metrics.csv` produced |
| Week 3 | Deck done + rehearsal |

# Team Task Split

Four members, equal workload. Each person owns **one EDA area, a set of models, 3 slides, and PR reviews**.
Fill in the names, then commit this file to `main`.

| ID | Name | Data area | Models | Slides |
|----|------|-----------|--------|--------|
| **M1** |Hakan| Data loading & config | Dummy, Logistic Regression + results table | 1, 3, 6 (+ merge final deck) |
| **M2** | | Target & time analysis | k-NN, SVM | 2, 4, 9 |
| **M3** | | Feature & leakage analysis | Decision Tree, Random Forest | 5, 10, 11 |
| **M4** | | Feature engineering | XGBoost, LightGBM, CatBoost | 7, 8, 12 |

**Review rotation:** M1 reviews M2's PRs, M2 reviews M3, M3 reviews M4, M4 reviews M1.

---

## Phase 1: Data & EDA (Week 1)

> ⚠️ **M1 goes first.** Nobody can train until the `config.yaml` TODOs are filled in. M1 should finish this within 1–2 days.

### M1: Data loading & config
- [x] Download the dataset and list every table: rows, columns, dtypes and how the tables relate
- [x] Find the traffic table, the **target column** and its classes, and the **timestamp column**
- [x] Fill in the `TODO`s in `configs/config.yaml`
- [x] If the traffic data needs other tables (weather, events, …), add the join to `src/data.py`
- [x] Document the tables in `data/README.md`
- [x] Notebook: `01_data_overview_<initials>.ipynb`
- Branch: `eda/data-overview`

### M2: Target & time analysis
- [ ] Class distribution of the traffic state (bar chart). Is it imbalanced?
- [ ] Traffic state by hour of day, day of week and month (heatmap or line plots)
- [ ] Does the class distribution shift between train, val and test? (Because of the chronological split, this matters.)
- [ ] Save the figures to `reports/figures/`
- [ ] Notebook: `02_target_time_<initials>.ipynb`
- Branch: `eda/target-time`

### M3: Feature & leakage analysis
- [ ] Missing values and outliers for each feature
- [ ] Correlation heatmap, and how each feature is distributed within each class (box plots)
- [ ] **Leakage hunt:** train a depth-2 Decision Tree. If it gets ~100%, which feature is doing it? Is that feature basically the label itself (e.g. `congestion_index`, `avg_speed`)?
- [ ] Propose a `drop_cols` list in the config, with a reason for each column
- [ ] Notebook: `03_features_leakage_<initials>.ipynb`
- Branch: `eda/features-leakage`

### M4: Feature engineering
- [ ] Add lag and rolling features to `src/features.py` (e.g. the previous hour's volume, a 3-hour rolling mean of speed), computed **per sensor/zone** and using **past data only**
- [ ] Add a config flag `features.add_lag_features: true/false` so the team can compare runs with and without them
- [ ] Write a test in `tests/` proving that no lag feature uses future rows
- Branch: `feat/lag-features`

---

## Phase 2: Modeling (Week 2)

Everyone uses the **same split and preprocessing** from `src/`. Tuning happens on the **validation** set. Only the final model touches the **test** set.

### M1: Dummy, Logistic Regression + results table
- [ ] Baseline numbers (Dummy) and a tuned LogReg (`C`, `class_weight="balanced"` vs. none)
- [ ] Interpret the LogReg coefficients: which features push toward "congested"?
- [ ] Build the final comparison notebook that reads `reports/results/metrics.csv` and makes the leaderboard chart (macro-F1, accuracy, fit time)
- Notebook: `04_linear_<initials>.ipynb`, `07_results_<initials>.ipynb`

### M2: k-NN, SVM
- [ ] k-NN: tune `k`, compare `weights="uniform"` vs. `"distance"`, plot validation F1 against k
- [ ] SVM: compare linear and RBF kernels and tune `C` / `gamma` (subsample if it's slow)
- [ ] Confusion matrices: your models vs. the best model. Which classes get confused?
- Notebook: `05_knn_svm_<initials>.ipynb`

### M3: Decision Tree, Random Forest
- [ ] DT: tune `max_depth`, plot train vs. validation score against depth (overfitting curve), and visualize a shallow tree
- [ ] RF: tune `n_estimators`, `max_depth`, `min_samples_leaf`
- [ ] Feature importance: impurity-based vs. permutation importance, and whether they agree
- Notebook: `06_trees_<initials>.ipynb`

### M4: XGBoost, LightGBM, CatBoost
- [ ] Tune the key parameters for each (`learning_rate`, `max_depth`/`num_leaves`, `n_estimators` with early stopping on val)
- [ ] Compare the 3 boosters on accuracy, macro-F1 and **training time**
- [ ] Optional: CatBoost with native `cat_features` vs. one-hot encoding
- Notebook: `06_boosting_<initials>.ipynb`

✅ **End of Phase 2:** each person registers their best hyperparameters in `src/models.py` via a PR. M1 then runs `python -m src.train` once on `main` to produce the official `metrics.csv` and the confusion matrices.

---

## Phase 3: Presentation (Week 3)

Each person makes their 3 slides from their own results and **presents their own slides**. M1 merges everything into one deck in `presentation/`.

| # | Slide | Owner |
|---|-------|-------|
| 1 | Title & team | M1 |
| 2 | Problem: why classify traffic state? | M2 |
| 3 | Dataset: digital twin, tables, 3-year span, synthetic | M1 |
| 4 | Target distribution & class imbalance | M2 |
| 5 | Key features, time patterns & leakage findings | M3 |
| 6 | Method: preprocessing + chronological split (why not random?) | M1 |
| 7 | Models overview: baseline → linear → distance → trees → boosting | M4 |
| 8 | Results leaderboard | M4 |
| 9 | Confusion matrices: best vs. worst model | M2 |
| 10 | Feature importance | M3 |
| 11 | Discussion: surprises, limits of synthetic data | M3 |
| 12 | Conclusion & future work | M4 |

- [ ] Shared deck draft ready (M1 merges)
- [ ] Full team rehearsal with timing, ~1–1.5 min per slide
- [ ] Each person prepares answers to 2 likely questions about their own part

---

## Checkpoints

| When | What |
|------|------|
| Day 2 | M1: config filled in and merged, so everyone can run `python -m src.train` |
| End of week 1 | All EDA PRs merged |
| End of week 2 | All models tuned and the official `metrics.csv` produced |
| Week 3 | Deck done + rehearsal |

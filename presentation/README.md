# Presentation Plan

Put the final deck in this folder (e.g. `traffic_state_classification.pdf`).

Slides and owners match [TASKS.md](../TASKS.md) (Phase 3).

| # | Slide | Owner | Source |
|---|-------|-------|--------|
| 1 | Title & team | M1 | |
| 2 | Problem: why forecast traffic state one hour ahead? | M2 | |
| 3 | Dataset: digital twin, 8 tables, 20 districts, 3-year hourly span, synthetic | M1 | notebook 01, `data/README.md` |
| 4 | Target: derived from congestion at t+1, class imbalance, transitions | M2 | notebook 01–02, `reports/figures/target_distribution.png` |
| 5 | Key features, time patterns & leakage findings | M3 | notebook 02–03 |
| 6 | Method: target definition, table joins, preprocessing, chronological split that drops the last hour before each cut-off (why not random?) | M1 | `src/data.py`, `data/README.md` |
| 7 | Models overview: baseline → linear → distance → trees → boosting | M4 | `src/models.py` |
| 8 | Results leaderboard (vs. the persistence baseline: 77.9% accuracy, 0.750 macro-F1) | M4 | `reports/results/metrics.csv`, notebook 09 |
| 9 | Confusion matrices: best vs. worst model | M2 | `reports/figures/cm_*.png` |
| 10 | Feature importance | M3 | notebook 07 |
| 11 | Discussion: surprises, limits of synthetic data | M3 | |
| 12 | Conclusion & future work | M4 | |

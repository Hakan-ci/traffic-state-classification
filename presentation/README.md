# Presentation Plan

Put the final deck in this folder (e.g. `traffic_state_classification.pdf`).

| # | Slide | Owner | Source |
|---|-------|-------|--------|
| 1 | Title & team | | |
| 2 | Problem: why classify traffic state? | | |
| 3 | Dataset: digital twin, tables, 3-year span, synthetic | | notebook 01 |
| 4 | Target distribution & class imbalance | | notebook 01 |
| 5 | Key features & time patterns (hour / weekday) | | notebook 02 |
| 6 | Method: preprocessing + **chronological split** (why not random?) | | `src/data.py` |
| 7 | Models overview (9 models, from baseline to boosting) | | `src/models.py` |
| 8 | Results leaderboard (macro-F1, accuracy, fit time) | | `reports/results/metrics.csv` |
| 9 | Confusion matrices: best vs. worst model | | `reports/figures/` |
| 10 | Feature importance (best tree model) | | notebook 04 |
| 11 | Discussion: what worked, surprises, limitations of synthetic data | | |
| 12 | Conclusion & future work | | |

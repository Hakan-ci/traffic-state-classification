"""Persistence baseline: bins the CURRENT congestion exactly like the target is binned."""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.baselines import PersistenceClassifier  # noqa: E402
from src.data import make_target  # noqa: E402

CFG = {"data": {"time_col": "timestamp", "target": "traffic_state",
                "target_source": "congestion_index", "forecast_horizon_h": 1,
                "state_bins": [25, 50], "state_labels": ["Free", "Moderate", "Heavy"]}}
CODE = {lab: i for i, lab in enumerate(CFG["data"]["state_labels"])}


def _clf(y=(0, 0, 1)):
    return PersistenceClassifier("congestion_index", CFG["data"]["state_bins"]).fit(None, np.array(y))


def test_bin_edges_match_target_definition():
    vals = [0, 24.9, 25, 49.9, 50, 100]
    pred = _clf().predict(pd.DataFrame({"congestion_index": vals}))
    assert pred.tolist() == [0, 0, 1, 1, 2, 2]


def test_missing_value_falls_back_to_majority_class():
    pred = _clf(y=[2, 2, 1]).predict(pd.DataFrame({"congestion_index": [np.nan, 10.0]}))
    assert pred.tolist() == [2, 0]


def test_prediction_equals_previous_hours_label():
    vals = [10, 30, 60, 20, 55, 49.9, 25]
    t = pd.Timestamp("2023-01-01") + pd.to_timedelta(range(len(vals)), unit="h")
    df = pd.DataFrame({"timestamp": t, "district_id": "D01", "congestion_index": vals})
    labelled = make_target(df, CFG).sort_values("timestamp")   # label = state at t+1
    pred = _clf().predict(labelled)                             # persistence = state at t
    true_codes = labelled["traffic_state"].map(CODE).to_numpy()
    # state at t (prediction for row t) == label of row t-1 (state at t)
    assert (pred[1:] == true_codes[:-1]).all()

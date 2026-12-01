"""Target construction and horizon-aware split: no label may come from the wrong time."""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.data import make_target, time_split  # noqa: E402

CFG = {"data": {"time_col": "timestamp", "target": "traffic_state",
                "target_source": "congestion_index", "forecast_horizon_h": 1,
                "state_bins": [25, 50], "state_labels": ["Free", "Moderate", "Heavy"]}}


def _df(values, district="D01", hours=None):
    hours = hours if hours is not None else range(len(values))
    t = pd.Timestamp("2023-01-01") + pd.to_timedelta(list(hours), unit="h")
    return pd.DataFrame({"timestamp": t, "district_id": district, "congestion_index": values})


def test_label_is_next_hour_of_same_district():
    df = pd.concat([_df([10, 30, 60], "D01"), _df([60, 10, 30], "D02")])
    out = make_target(df, CFG).set_index(["district_id", "timestamp"]).sort_index()
    assert list(out.loc["D01", "traffic_state"]) == ["Moderate", "Heavy"]
    assert list(out.loc["D02", "traffic_state"]) == ["Free", "Moderate"]


def test_gap_in_hours_drops_row_instead_of_misaligning():
    # hour 2 is missing: hour 1 must NOT get hour 3's value
    out = make_target(_df([10, 30, 60], hours=[0, 1, 3]), CFG)
    assert list(out.timestamp.dt.hour) == [0]


def test_missing_future_value_drops_row():
    out = make_target(_df([10, np.nan, 60]), CFG)
    assert list(out.timestamp.dt.hour) == [1]


def test_bin_edges():
    out = make_target(_df([0, 24.9, 25, 49.9, 50]), CFG)
    assert list(out.traffic_state) == ["Free", "Moderate", "Moderate", "Heavy"]


def test_split_purges_horizon_before_each_cutoff():
    t = np.repeat(pd.date_range("2023-01-01", periods=500, freq="h"), 3)
    df = pd.DataFrame({"timestamp": t})
    h = pd.Timedelta(hours=1)
    train, val, test = time_split(df, "timestamp", 0.1, 0.2, horizon_h=1)
    assert train.timestamp.max() + h < val.timestamp.min()
    assert val.timestamp.max() + h < test.timestamp.min()

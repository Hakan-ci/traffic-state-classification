import numpy as np
import pandas as pd
import pytest

from src.features import add_lag_features

CFG = {
    "data": {"time_col": "timestamp"},
    "features": {
        "add_lag_features": True,
        "group_col": "district_id",
        "lag_cols": ["congestion_index"],
        "lags": [1, 2, 24],
        "rolling_cols": ["avg_speed"],
        "rolling_windows": [3],
    },
}


def _make_df():
    ts = pd.date_range("2024-01-01", periods=60, freq="h")
    rows = []
    for d in ["A", "B"]:
        for i, t in enumerate(ts):
            rows.append({
                "district_id": d,
                "timestamp": t,
                "congestion_index": i + (100 if d == "B" else 0),
                "avg_speed": float(i * 2),
            })
    return pd.DataFrame(rows)


def test_lag_uses_only_past():
    out = add_lag_features(_make_df(), CFG)
    for _, grp in out.groupby("district_id"):
        grp = grp.sort_values("timestamp")
        assert np.isnan(grp["congestion_index_lag1"].iloc[0])
        assert (grp["congestion_index_lag1"].iloc[1:].values
                == grp["congestion_index"].iloc[:-1].values).all()
        assert (grp["congestion_index_lag24"].iloc[24:].values
                == grp["congestion_index"].iloc[:-24].values).all()


def test_missing_hour_gives_nan_not_wrong_value():
    df = _make_df()
    ts = pd.date_range("2024-01-01", periods=60, freq="h")
    drop = df[(df.district_id == "A") & (df.timestamp == ts[10])].index
    out = add_lag_features(df.drop(drop), CFG)
    row = out[(out.district_id == "A") & (out.timestamp == ts[11])].iloc[0]
    assert np.isnan(row["congestion_index_lag1"])      # 10:00 is missing
    assert row["congestion_index_lag2"] == 9           # 09:00 value


def test_rolling_is_past_only_time_based():
    out = add_lag_features(_make_df(), CFG)
    grp = out[out.district_id == "A"].sort_values("timestamp")
    # avg_speed = 2*i, mean of hours i-3..i-1 = 2*(i-2)
    got = grp["avg_speed_roll3h_mean"].iloc[3:].values
    expected = np.array([2.0 * (i - 2) for i in range(3, 60)])
    assert np.allclose(got, expected)


def test_future_change_does_not_affect_past():
    df = _make_df()
    base = add_lag_features(df, CFG)
    df2 = df.copy()
    cut = df2["timestamp"].iloc[40]
    df2.loc[df2["timestamp"] > cut, ["congestion_index", "avg_speed"]] = 9999
    changed = add_lag_features(df2, CFG)
    past = df["timestamp"] <= cut
    cols = [c for c in base.columns if "_lag" in c or "_roll" in c]
    pd.testing.assert_frame_equal(base.loc[past, cols], changed.loc[past, cols])


def test_no_leak_between_districts():
    out = add_lag_features(_make_df(), CFG)
    first_b = out[out.district_id == "B"].sort_values("timestamp").iloc[0]
    assert np.isnan(first_b["congestion_index_lag1"])


def test_missing_column_raises():
    cfg = {**CFG, "features": {**CFG["features"], "lag_cols": ["does_not_exist"]}}
    with pytest.raises(ValueError):
        add_lag_features(_make_df(), cfg)


def test_flag_off_returns_unchanged():
    cfg = {**CFG, "features": {**CFG["features"], "add_lag_features": False}}
    df = _make_df()
    assert list(add_lag_features(df, cfg).columns) == list(df.columns)

"""Data loading, target construction, table joins and chronological splitting.

Task: forecast each district's traffic state `forecast_horizon_h` hours ahead.
Every feature is measured at time t (or is scheduled in advance, like city events);
the label comes from congestion_index at t + h. See data/README.md.
"""
from pathlib import Path

import numpy as np
import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[1]
KEYS = ["timestamp", "district_id"]
HOURLY_TABLES = ["weather", "public_transport", "air_quality", "power_grid"]


def load_config(path: Path = ROOT / "configs" / "config.yaml") -> dict:
    with open(path) as f:
        return yaml.safe_load(f)


def _read(cfg: dict, name: str, time_cols=("timestamp",)) -> pd.DataFrame:
    """Read a raw CSV, parse its time columns and drop exact duplicate rows."""
    path = ROOT / cfg["data"]["raw_dir"] / (name if name.endswith(".csv") else f"{name}.csv")
    df = pd.read_csv(path)
    for c in time_cols:
        if c in df.columns:
            df[c] = pd.to_datetime(df[c])
    return df.drop_duplicates().reset_index(drop=True)


def make_target(df: pd.DataFrame, cfg: dict) -> pd.DataFrame:
    """Add the label: traffic state of the same district `h` hours later.

    Uses an exact (district, t + h) lookup instead of shift(), so missing hours
    never misalign the label. Rows without a valid future value are dropped.
    """
    d = cfg["data"]
    t, src, h = d["time_col"], d["target_source"], d["forecast_horizon_h"]

    future = df[[t, "district_id", src]].dropna(subset=[src]).copy()
    future[t] = future[t] - pd.Timedelta(hours=h)          # align t+h value onto row t
    future = future.rename(columns={src: "_future_src"})

    out = df.merge(future, on=[t, "district_id"], how="inner")
    bins = [-np.inf, *d["state_bins"], np.inf]
    out[d["target"]] = pd.cut(out["_future_src"], bins=bins, right=False,
                              labels=d["state_labels"]).astype(str)
    return out.drop(columns="_future_src")


def _event_features(cfg: dict, h: int) -> pd.DataFrame:
    """Scheduled city events active in each district during the TARGET hour (t + h).

    Events are planned in advance, so this is known at time t. actual_attendance is not
    known in advance and is not used.
    """
    ev = _read(cfg, "city_events", ("start_timestamp", "end_timestamp"))
    rows = []
    for e in ev.itertuples():
        hours = pd.date_range(e.start_timestamp.floor("h"), e.end_timestamp.ceil("h"),
                              freq="h", inclusive="left")
        rows.append(pd.DataFrame({"timestamp": hours, "district_id": e.district_id,
                                  "event_expected_attendance": e.expected_attendance}))
    hourly = pd.concat(rows).groupby(KEYS, as_index=False)["event_expected_attendance"].sum()
    hourly["event_next_hour"] = 1
    hourly["timestamp"] -= pd.Timedelta(hours=h)            # target hour -> feature row t
    return hourly


def _emergency_features(cfg: dict) -> pd.DataFrame:
    """Emergency dispatches per district during hour t."""
    em = _read(cfg, "emergency_events")
    em["timestamp"] = em["timestamp"].dt.floor("h")
    return em.groupby(KEYS).agg(emergency_count=("event_id", "size"),
                                emergency_traffic_related_count=("traffic_related_flag", "sum")
                                ).reset_index()


def join_tables(df: pd.DataFrame, cfg: dict) -> pd.DataFrame:
    """Left-join the context tables listed in cfg['data']['join_tables'] onto traffic."""
    d = cfg["data"]
    tables = d.get("join_tables", [])
    df = df.rename(columns={"sensor_status": "traffic_sensor_status"})

    if "districts" in tables:
        dist = _read(cfg, "districts").drop(columns=["grid_capacity_mwh"])  # also in power_grid
        df = df.merge(dist, on="district_id", how="left")

    for name in HOURLY_TABLES:
        if name in tables:
            t = _read(cfg, name).rename(columns={"sensor_status": f"{name}_sensor_status"})
            df = df.merge(t, on=KEYS, how="left")

    if "city_events" in tables:
        df = df.merge(_event_features(cfg, d["forecast_horizon_h"]), on=KEYS, how="left")
        df[["event_next_hour", "event_expected_attendance"]] = (
            df[["event_next_hour", "event_expected_attendance"]].fillna(0))

    if "emergency_events" in tables:
        df = df.merge(_emergency_features(cfg), on=KEYS, how="left")
        cols = ["emergency_count", "emergency_traffic_related_count"]
        df[cols] = df[cols].fillna(0)
    return df


def load_features_table(cfg: dict) -> pd.DataFrame:
    """Load traffic + joined context sorted by time BEFORE target construction."""
    d = cfg["data"]
    df = _read(cfg, d["traffic_file"], (d["time_col"],))
    df = join_tables(df, cfg)
    df = df.drop(columns=[c for c in d.get("drop_cols", []) if c in df.columns])
    return df.sort_values([d["time_col"], "district_id"]).reset_index(drop=True)


def load_traffic(cfg: dict) -> pd.DataFrame:
    """Full modeling table: joined context + lag features + derived target, sorted by time.

    Lag/rolling features are built on the full table BEFORE make_target(), because
    make_target() drops rows without a value at t+h and those rows are still valid lag history.
    Lags are only added when cfg["features"]["add_lag_features"] is true.
    """
    from src.features import add_lag_features

    d = cfg["data"]
    df = load_features_table(cfg)
    df = add_lag_features(df, cfg)
    df = make_target(df, cfg)
    return df.sort_values([d["time_col"], "district_id"]).reset_index(drop=True)


def time_split(df: pd.DataFrame, time_col: str, val_size: float = 0.1, test_size: float = 0.2,
               horizon_h: int = 0):
    """Split chronologically into train | val | test.

    Cut-offs are taken on *unique timestamps*, so rows that share a timestamp
    (e.g. several districts at the same hour) always end up in the same split.

    With a forecast horizon h, the label of a row at time t comes from t + h. The last
    h hours before each cut-off are purged, so no label falls inside a later split.
    """
    times = pd.Series(df[time_col].unique()).sort_values().reset_index(drop=True)
    n = len(times)
    val_start = times.iloc[int(n * (1 - test_size - val_size))]
    test_start = times.iloc[int(n * (1 - test_size))]
    gap = pd.Timedelta(hours=horizon_h)

    train = df[df[time_col] < val_start - gap]
    val = df[(df[time_col] >= val_start) & (df[time_col] < test_start - gap)]
    test = df[df[time_col] >= test_start]
    return train, val, test

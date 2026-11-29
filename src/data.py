"""Data loading and chronological splitting."""
from pathlib import Path

import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[1]


def load_config(path: Path = ROOT / "configs" / "config.yaml") -> dict:
    with open(path) as f:
        return yaml.safe_load(f)


def load_traffic(cfg: dict) -> pd.DataFrame:
    """Load the traffic table, parse the time column and sort by time."""
    d = cfg["data"]
    df = pd.read_csv(ROOT / d["raw_dir"] / d["traffic_file"])
    df[d["time_col"]] = pd.to_datetime(df[d["time_col"]])
    df = df.drop(columns=[c for c in d.get("drop_cols", []) if c in df.columns])
    return df.sort_values(d["time_col"]).reset_index(drop=True)


def time_split(df: pd.DataFrame, time_col: str, val_size: float = 0.1, test_size: float = 0.2):
    """Split chronologically into train | val | test.

    Cut-offs are taken on *unique timestamps*, so rows that share a timestamp
    (e.g. several sensors at the same hour) always end up in the same split.
    That way no part of a time step leaks into an earlier split.
    """
    times = pd.Series(df[time_col].unique()).sort_values().reset_index(drop=True)
    n = len(times)
    val_start = times.iloc[int(n * (1 - test_size - val_size))]
    test_start = times.iloc[int(n * (1 - test_size))]

    train = df[df[time_col] < val_start]
    val = df[(df[time_col] >= val_start) & (df[time_col] < test_start)]
    test = df[df[time_col] >= test_start]
    return train, val, test

"""Sanity checks: the chronological split must never leak future data."""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.data import time_split  # noqa: E402


def _fake_df():
    times = pd.date_range("2023-01-01", periods=500, freq="h")
    # 3 sensors per timestamp, so timestamps repeat
    t = np.repeat(times, 3)
    return pd.DataFrame({"timestamp": t, "x": np.arange(len(t)), "y": np.arange(len(t)) % 3})


def test_split_is_chronological():
    train, val, test = time_split(_fake_df(), "timestamp", 0.1, 0.2)
    assert train.timestamp.max() < val.timestamp.min()
    assert val.timestamp.max() < test.timestamp.min()


def test_no_rows_lost_or_duplicated():
    df = _fake_df()
    train, val, test = time_split(df, "timestamp", 0.1, 0.2)
    assert len(train) + len(val) + len(test) == len(df)


def test_same_timestamp_stays_together():
    train, val, test = time_split(_fake_df(), "timestamp", 0.1, 0.2)
    sets = [set(s.timestamp) for s in (train, val, test)]
    assert not (sets[0] & sets[1]) and not (sets[1] & sets[2]) and not (sets[0] & sets[2])

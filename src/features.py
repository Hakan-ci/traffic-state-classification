"""Feature engineering and preprocessing pipelines."""
from __future__ import annotations

from typing import TYPE_CHECKING

import pandas as pd

if TYPE_CHECKING:
    from sklearn.compose import ColumnTransformer


def add_time_features(df: pd.DataFrame, time_col: str) -> pd.DataFrame:
    """Extract calendar features, then drop the raw timestamp."""
    df = df.copy()
    t = df[time_col]
    df["hour"] = t.dt.hour
    df["day_of_week"] = t.dt.dayofweek
    df["month"] = t.dt.month
    df["is_weekend"] = (t.dt.dayofweek >= 5).astype(int)
    return df.drop(columns=[time_col])


def add_lag_features(df: pd.DataFrame, cfg: dict) -> pd.DataFrame:
    """Add lag and rolling-mean features per group (e.g. district), PAST DATA ONLY.

    Must be called BEFORE add_time_features (needs the timestamp column).
- lag k: value at exactly (group, timestamp - k hours); NaN if that hour is missing
- rolling mean: time-based window over [t - w hours, t), the current row is excluded
    Raises ValueError if a configured column does not exist.
    Controlled by cfg["features"]["add_lag_features"].
    """
    fcfg = cfg["features"]
    if not fcfg.get("add_lag_features", False):
        return df

    time_col = cfg["data"]["time_col"]
    group_col = fcfg["group_col"]
    lag_cols = list(fcfg.get("lag_cols", []))
    roll_cols = list(fcfg.get("rolling_cols", []))
    lags = list(fcfg.get("lags", [1]))
    windows = list(fcfg.get("rolling_windows", [3]))

    needed = set(lag_cols) | set(roll_cols) | {group_col, time_col}
    missing = sorted(c for c in needed if c not in df.columns)
    if missing:
        raise ValueError(f"add_lag_features: columns not found in data: {missing}")

    orig_index = df.index
    base = df.reset_index(drop=True)
    keys = [group_col, time_col]
    out = base

    # Exact-hour lag: look the value up at (group, timestamp - k hours)
    for k in lags:
        shifted = base[keys + lag_cols].drop_duplicates(keys).copy()
        shifted[time_col] = shifted[time_col] + pd.Timedelta(hours=k)
        shifted = shifted.rename(columns={c: f"{c}_lag{k}" for c in lag_cols})
        out = out.merge(shifted, on=keys, how="left")

    # Time-based rolling mean over the previous w hours, current row excluded
    for col in roll_cols:
        d = base[keys + [col]].drop_duplicates(keys).sort_values(keys)
        for w in windows:
            r = (
                d.set_index(time_col)
                .groupby(group_col)[col]
                .rolling(f"{w}h", closed="left")
                .mean()
                .rename(f"{col}_roll{w}h_mean")
                .reset_index()
            )
            out = out.merge(r, on=keys, how="left")

    out.index = orig_index
    return out


def build_preprocessor(X: pd.DataFrame, scale: bool) -> ColumnTransformer:
    """Numeric: impute (+ scale if the model is distance/margin based).
    Categorical: impute + one-hot."""
    # sklearn is imported here so the feature functions above can be tested
    # in CI without scikit-learn installed.
    from sklearn.compose import ColumnTransformer
    from sklearn.impute import SimpleImputer
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    num_cols = X.select_dtypes(include="number").columns.tolist()
    cat_cols = X.select_dtypes(exclude="number").columns.tolist()

    num_steps = [("impute", SimpleImputer(strategy="median"))]
    if scale:
        num_steps.append(("scale", StandardScaler()))

    cat_pipe = Pipeline([
        ("impute", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])

    return ColumnTransformer([
        ("num", Pipeline(num_steps), num_cols),
        ("cat", cat_pipe, cat_cols),
    ])

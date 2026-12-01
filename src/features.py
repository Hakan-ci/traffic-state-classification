"""Feature engineering and preprocessing pipelines."""
from __future__ import annotations

import pandas as pd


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
    - lag k: value k rows earlier within the same group
    - rolling mean: mean of the previous w rows (current row excluded via shift(1))
    Controlled by cfg["features"]["add_lag_features"].
    """
    fcfg = cfg["features"]
    if not fcfg.get("add_lag_features", False):
        return df

    time_col = cfg["data"]["time_col"]
    group_col = fcfg["group_col"]

    df = df.copy()
    df["_order"] = range(len(df))
    df = df.sort_values([group_col, time_col])
    grouped = df.groupby(group_col, sort=False)

    for col in fcfg.get("lag_cols", []):
        if col not in df.columns:
            continue
        for k in fcfg.get("lags", [1]):
            df[f"{col}_lag{k}"] = grouped[col].shift(k)

    for col in fcfg.get("rolling_cols", []):
        if col not in df.columns:
            continue
        for w in fcfg.get("rolling_windows", [3]):
            df[f"{col}_roll{w}_mean"] = grouped[col].transform(
                lambda s, w=w: s.shift(1).rolling(w, min_periods=1).mean()
            )

    return df.sort_values("_order").drop(columns=["_order"])


def build_preprocessor(X: pd.DataFrame, scale: bool):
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
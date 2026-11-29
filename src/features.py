"""Feature engineering and preprocessing pipelines."""
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def add_time_features(df: pd.DataFrame, time_col: str) -> pd.DataFrame:
    """Extract calendar features, then drop the raw timestamp."""
    df = df.copy()
    t = df[time_col]
    df["hour"] = t.dt.hour
    df["day_of_week"] = t.dt.dayofweek
    df["month"] = t.dt.month
    df["is_weekend"] = (t.dt.dayofweek >= 5).astype(int)
    return df.drop(columns=[time_col])


def build_preprocessor(X: pd.DataFrame, scale: bool) -> ColumnTransformer:
    """Numeric: impute (+ scale if the model is distance/margin based).
    Categorical: impute + one-hot."""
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

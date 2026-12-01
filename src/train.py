"""Train and evaluate all models on the same chronological split.

Usage:
    python -m src.train
    python -m src.train --models dummy logreg xgboost
"""
import argparse
import time

import joblib
import pandas as pd
from sklearn.pipeline import Pipeline

from src.data import ROOT, load_config, load_traffic, time_split
from src.evaluate import compute_metrics, plot_confusion_matrix
from src.features import add_lag_features, add_time_features, build_preprocessor
from src.models import get_models


def main(selected=None):
    cfg = load_config()
    d, rs = cfg["data"], cfg["random_state"]
    target, time_col = d["target"], d["time_col"]

    df = load_traffic(cfg)
    # Lag/rolling features use past rows only, so they are computed before the split
    # (val/test rows can look back into the previous period). No-op if the flag is false.
    df = add_lag_features(df, cfg)
    train, val, test = time_split(df, time_col, cfg["split"]["val_size"], cfg["split"]["test_size"],
                                   horizon_h=d["forecast_horizon_h"])
    print(f"Split sizes  train={len(train)}  val={len(val)}  test={len(test)}")
    print(f"Train period {train[time_col].min()} -> {train[time_col].max()}")
    print(f"Test period  {test[time_col].min()} -> {test[time_col].max()}\n")

    def xy(part):
        X = part.drop(columns=[target])
        X = add_time_features(X, time_col) if cfg["features"]["add_time_features"] else X.drop(columns=[time_col])
        return X, part[target]

    X_train, y_train_raw = xy(train)
    X_val, y_val_raw = xy(val)
    X_test, y_test_raw = xy(test)

    # Integer labels 0..K-1 (XGBoost requires this) in the config's natural order
    # (Free, Moderate, Heavy), so confusion matrices read low -> high congestion.
    labels = d["state_labels"]
    code = {lab: i for i, lab in enumerate(labels)}
    y_train, y_val, y_test = (y.map(code).to_numpy() for y in (y_train_raw, y_val_raw, y_test_raw))

    registry = get_models(rs)
    names = selected or cfg["models"]
    rows = []
    fig_dir, res_dir, mdl_dir = ROOT / "reports/figures", ROOT / "reports/results", ROOT / "models"

    for name in names:
        factory, scale = registry[name]
        pipe = Pipeline([("prep", build_preprocessor(X_train, scale)), ("model", factory())])

        Xtr, ytr = X_train, y_train
        cap = cfg["train"]["svm_max_samples"]
        if name == "svm" and len(Xtr) > cap:
            Xtr = Xtr.sample(cap, random_state=rs)
            ytr = y_train[X_train.index.get_indexer(Xtr.index)]
            print(f"[svm] subsampled train set to {cap} rows")

        t0 = time.time()
        pipe.fit(Xtr, ytr)
        fit_s = time.time() - t0

        for split_name, X, y in (("val", X_val, y_val), ("test", X_test, y_test)):
            pred = pipe.predict(X).ravel().astype(int)
            rows.append({"model": name, "split": split_name, "fit_seconds": round(fit_s, 2),
                         **compute_metrics(y, pred)})
            if split_name == "test":
                plot_confusion_matrix(y, pred, labels, f"{name} — test", fig_dir / f"cm_{name}.png")

        joblib.dump({"pipeline": pipe, "labels": labels}, mdl_dir / f"{name}.joblib")
        r = rows[-1]
        print(f"{name:<14} acc={r['accuracy']:.3f}  macroF1={r['macro_f1']:.3f}  ({fit_s:.1f}s)")

    # Update metrics.csv instead of overwriting it: replace only the rows of the
    # models trained in this run, and keep the rows of every other model.
    results = pd.DataFrame(rows).round(4)
    out = res_dir / "metrics.csv"
    if out.exists():
        old = pd.read_csv(out)
        results = pd.concat([old[~old.model.isin(results.model)], results], ignore_index=True)
    results.to_csv(out, index=False)
    print("\nTest-set leaderboard:")
    print(results[results.split == "test"].sort_values("macro_f1", ascending=False).to_string(index=False))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--models", nargs="+", help="subset of model names from src/models.py")
    main(p.parse_args().models)
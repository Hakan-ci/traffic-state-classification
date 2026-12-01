"""Tune XGBoost / LightGBM / CatBoost on the VALIDATION set (test is never touched).

Early stopping on val picks n_estimators for every setting.

Usage:
    python -m src.tune_boosting
    python -m src.tune_boosting --models xgboost lightgbm
"""
import argparse
import itertools
import time

import lightgbm as lgb
import pandas as pd
from catboost import CatBoostClassifier
from lightgbm import LGBMClassifier
from sklearn.metrics import accuracy_score, f1_score
from xgboost import XGBClassifier

from src.data import ROOT, load_config, load_traffic, time_split
from src.features import add_time_features, build_preprocessor

ES_ROUNDS = 50
MAX_TREES = 2000


def grid(**kw):
    keys = list(kw)
    return [dict(zip(keys, v)) for v in itertools.product(*kw.values())]


GRIDS = {
    "xgboost": grid(learning_rate=[0.05, 0.1], max_depth=[4, 6, 8]),
    "lightgbm": grid(learning_rate=[0.05, 0.1], num_leaves=[31, 63, 127]),
    "catboost": grid(learning_rate=[0.05, 0.1], depth=[4, 6, 8]),
}


def fit_one(name, params, Xtr, ytr, Xva, yva, rs):
    """Returns (fitted model, best n_estimators)."""
    if name == "xgboost":
        m = XGBClassifier(
            n_estimators=MAX_TREES,
            tree_method="hist",
            n_jobs=-1,
            random_state=rs,
            early_stopping_rounds=ES_ROUNDS,
            eval_metric="mlogloss",
            **params,
        )
        m.fit(Xtr, ytr, eval_set=[(Xva, yva)], verbose=False)
        best_iter = m.best_iteration if m.best_iteration is not None else (MAX_TREES - 1)
        return m, int(best_iter) + 1

    if name == "lightgbm":
        m = LGBMClassifier(
            n_estimators=MAX_TREES,
            random_state=rs,
            n_jobs=-1,
            verbose=-1,
            **params,
        )
        m.fit(
            Xtr,
            ytr,
            eval_set=[(Xva, yva)],
            callbacks=[lgb.early_stopping(ES_ROUNDS, verbose=False)],
        )
        best_iter = m.best_iteration_ if m.best_iteration_ else MAX_TREES
        return m, int(best_iter)

    m = CatBoostClassifier(
        iterations=MAX_TREES,
        random_seed=rs,
        thread_count=-1,
        verbose=0,
        early_stopping_rounds=ES_ROUNDS,
        use_best_model=True,
        loss_function="MultiClass",
        **params,
    )
    m.fit(Xtr, ytr, eval_set=(Xva, yva), verbose=False)
    best_iter = m.get_best_iteration()
    if best_iter is None or best_iter < 0:
        best_iter = m.tree_count_ - 1
    return m, int(best_iter) + 1


def main(selected=None):
    cfg = load_config()
    d, rs = cfg["data"], cfg["random_state"]
    target, time_col = d["target"], d["time_col"]

    df = load_traffic(cfg)  # context + lag features + 1h-ahead target
    train, val, _ = time_split(
        df,
        time_col,
        cfg["split"]["val_size"],
        cfg["split"]["test_size"],
        horizon_h=d["forecast_horizon_h"],
    )

    def xy(part):
        X = part.drop(columns=[target])
        X = (
            add_time_features(X, time_col)
            if cfg["features"]["add_time_features"]
            else X.drop(columns=[time_col])
        )
        return X, part[target]

    X_train, y_train_raw = xy(train)
    X_val, y_val_raw = xy(val)
    code = {lab: i for i, lab in enumerate(d["state_labels"])}
    y_train, y_val = y_train_raw.map(code).to_numpy(), y_val_raw.map(code).to_numpy()

    prep = build_preprocessor(X_train, scale=False)
    Xtr, Xva = prep.fit_transform(X_train), prep.transform(X_val)
    print(f"features after preprocessing: {Xtr.shape[1]}\n")

    rows = []
    for name in selected or list(GRIDS):
        for params in GRIDS[name]:
            t0 = time.time()
            model, n_best = fit_one(name, params, Xtr, y_train, Xva, y_val, rs)
            fit_s = time.time() - t0
            pred = model.predict(Xva).ravel().astype(int)
            row = {
                "model": name,
                **params,
                "n_estimators": n_best,
                "val_accuracy": round(accuracy_score(y_val, pred), 4),
                "val_macro_f1": round(f1_score(y_val, pred, average="macro"), 4),
                "fit_seconds": round(fit_s, 1),
            }
            rows.append(row)
            print(row)

    res = pd.DataFrame(rows)
    out = ROOT / "reports/results/boosting_tuning.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    res.to_csv(out, index=False)

    print("\nBest setting per model (by val macro-F1):")
    best = res.sort_values("val_macro_f1", ascending=False).groupby("model").head(1)
    print(best.to_string(index=False))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--models", nargs="+", choices=list(GRIDS))
    main(p.parse_args().models)

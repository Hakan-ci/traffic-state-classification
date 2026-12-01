"""Model registry: every model the team compares lives here.

Each entry is (factory, needs_scaling). To add a model, add one line,
and everyone can then run it with `python -m src.train --models <name>`.
needs_scaling=None means the model gets the raw feature DataFrame (no preprocessing pipeline).

Boosting hyperparameters were tuned on the validation set with
`python -m src.tune_boosting` (early stopping on val picked n_estimators).
"""
from catboost import CatBoostClassifier
from lightgbm import LGBMClassifier
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

from src.baselines import PersistenceClassifier


def get_models(rs: int = 42, cfg: dict | None = None) -> dict:
    d = (cfg or {}).get("data", {})
    source, bins = d.get("target_source", "congestion_index"), d.get("state_bins", [25, 50])
    return {
        # Rule baseline: next hour's state = current state (current congestion binned like the target)
        "persistence": (lambda: PersistenceClassifier(source, bins), None),
        "dummy": (lambda: DummyClassifier(strategy="most_frequent"), False),
        # Tuned (val macro-F1 0.8666): C=1.0, no class weighting (notebooks/05_linear_hk.ipynb).
        # C in 0.01-10 scores within 0.002; class_weight="balanced" gives 0.858 (more Heavy recall, less precision).
        "logreg": (lambda: LogisticRegression(C=1.0, class_weight=None, max_iter=2000, random_state=rs), True),
        # knn / svm tuned on validation macro-F1 in notebooks/06_knn_svm_HR.ipynb (M2), on the 74-column
        # feature table with lag / rolling features. knn (val macro-F1 0.874) is fit on the full training set;
        # svm (val macro-F1 0.895) on the svm_max_samples subset (see src/train.py).
        "knn": (lambda: KNeighborsClassifier(n_neighbors=31, weights="distance", n_jobs=-1), True),
        "svm": (lambda: SVC(kernel="rbf", C=100, gamma=0.003, random_state=rs), True),
        # Tuned on val in notebooks/07_trees_cft.ipynb (M3): val macro-F1 0.917
        "decision_tree": (lambda: DecisionTreeClassifier(max_depth=12, min_samples_leaf=100,
                                                         random_state=rs), False),
        # Tuned on val (M3): val macro-F1 0.921; 25 trees are within 0.001 of 300 and ~10x faster
        "random_forest": (lambda: RandomForestClassifier(n_estimators=25, max_depth=25, min_samples_leaf=20,
                                                         n_jobs=-1, random_state=rs), False),
        # Tuned (val macro-F1 0.9234): lr 0.1, depth 4, 771 trees
        "xgboost": (lambda: XGBClassifier(n_estimators=771, learning_rate=0.1, max_depth=4,
                                          tree_method="hist", random_state=rs, n_jobs=-1), False),
        # Tuned (val macro-F1 0.9232): lr 0.05, 31 leaves, 372 trees
        "lightgbm": (lambda: LGBMClassifier(n_estimators=372, learning_rate=0.05, num_leaves=31,
                                            random_state=rs, verbose=-1), False),
        # Tuned (val macro-F1 0.9234): lr 0.1, depth 6, 890 iterations (early-stopped).
        # lr 0.05 scored 0.9236 but ran into the 2000-iteration cap at ~2x the training time.
        # CatBoost can also take raw categorical columns (cat_features=...). It gets one-hot
        # input here to keep the pipeline the same for all models, which is a possible upgrade later.
        "catboost": (lambda: CatBoostClassifier(iterations=890, learning_rate=0.1, depth=6,
                                                loss_function="MultiClass",
                                                random_seed=rs, verbose=0), False),
    }

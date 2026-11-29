"""Model registry: every model the team compares lives here.

Each entry is (factory, needs_scaling). To add a model, add one line,
and everyone can then run it with `python -m src.train --models <name>`.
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


def get_models(rs: int = 42) -> dict:
    return {
        "dummy": (lambda: DummyClassifier(strategy="most_frequent"), False),
        "logreg": (lambda: LogisticRegression(max_iter=2000, random_state=rs), True),
        "knn": (lambda: KNeighborsClassifier(n_neighbors=15, n_jobs=-1), True),
        "svm": (lambda: SVC(kernel="rbf", C=1.0, random_state=rs), True),
        "decision_tree": (lambda: DecisionTreeClassifier(max_depth=10, random_state=rs), False),
        "random_forest": (lambda: RandomForestClassifier(n_estimators=300, n_jobs=-1, random_state=rs), False),
        "xgboost": (lambda: XGBClassifier(n_estimators=400, learning_rate=0.1, max_depth=6,
                                          tree_method="hist", random_state=rs, n_jobs=-1), False),
        "lightgbm": (lambda: LGBMClassifier(n_estimators=400, learning_rate=0.05,
                                            random_state=rs, verbose=-1), False),
        # CatBoost can also take raw categorical columns (cat_features=...). It gets one-hot
        # input here to keep the pipeline the same for all models, which is a possible upgrade later.
        "catboost": (lambda: CatBoostClassifier(iterations=500, learning_rate=0.1,
                                                random_seed=rs, verbose=0), False),
    }

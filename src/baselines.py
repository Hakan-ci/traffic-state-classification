"""Rule-based baselines (numpy/pandas only, so they can be tested in CI without sklearn)."""
import numpy as np
import pandas as pd


class PersistenceClassifier:
    """Persistence: predict that the state at t+1 equals the state at t.

    The current state is the current `source_col` binned with the same cut-offs as the target
    (`make_target` in src/data.py uses pd.cut(right=False): Free < 25 <= Moderate < 50 <= Heavy).
    Predictions are integer codes 0..K-1 in label order, like the other models in src/train.py.
    Rows where the current value is missing get the most frequent training class.

    Works on the raw feature DataFrame (it needs the column by name), so it is used
    without the preprocessing pipeline.
    """

    def __init__(self, source_col: str = "congestion_index", bins=(25, 50)):
        self.source_col = source_col
        self.bins = bins

    def fit(self, X: pd.DataFrame, y):
        values, counts = np.unique(np.asarray(y), return_counts=True)
        self.fallback_ = int(values[np.argmax(counts)])
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        x = pd.to_numeric(X[self.source_col], errors="coerce").to_numpy(dtype=float)
        pred = np.digitize(x, self.bins)  # x < b0 -> 0, b0 <= x < b1 -> 1, ...
        pred[np.isnan(x)] = self.fallback_
        return pred.astype(int)

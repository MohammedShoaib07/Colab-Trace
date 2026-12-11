import pandas as pd
from app.ml.anomaly import build_features, analyze
def test_insufficient():
    assert analyze(build_features([], []))["status"] == "insufficient_data"
def test_uneven_workload():
    acts = [(1, "commit", pd.Timestamp("2026-01-05") + pd.Timedelta(days=7 * w)) for w in range(4) for _ in range(10)]
    acts += [(2, "commit", pd.Timestamp("2026-01-05"))]
    cats = {f["category"] for f in analyze(build_features(acts, []))["findings"]}
    assert "Unusually low recorded activity" in cats

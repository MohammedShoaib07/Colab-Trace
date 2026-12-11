"""Feature engineering + hybrid anomaly detection. Flags unusual *recorded* patterns, never misconduct."""
import pandas as pd, numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
MIN_ROWS_IF = 20   # member-weeks required before Isolation Forest is used
FEATS = ["commits", "prs", "tasks_done", "tasks_assigned"]
def build_features(acts, tasks):
    """acts: [(user_id, kind, datetime)], tasks: [(user_id, completed_at|None)] -> weekly per-member frame."""
    rows = [dict(u=u, w=pd.Timestamp(t).to_period("W").start_time, k=k) for u, k, t in acts if u]
    rows += [dict(u=u, w=pd.Timestamp(c).to_period("W").start_time, k="task_done") for u, c in tasks if u and c]
    if not rows: return pd.DataFrame(columns=["u", "w"] + FEATS)
    d = pd.DataFrame(rows)
    p = d.pivot_table(index=["u", "w"], columns="k", aggfunc="size", fill_value=0).reset_index()
    for c in ("commit", "pr", "task_done"):
        if c not in p: p[c] = 0
    p = p.rename(columns={"commit": "commits", "pr": "prs", "task_done": "tasks_done"})
    p["tasks_assigned"] = 0
    # fill weeks with zero activity so inactivity is visible
    full = pd.MultiIndex.from_product([p.u.unique(), pd.date_range(p.w.min(), p.w.max(), freq="W-MON")], names=["u", "w"])
    return p.set_index(["u", "w"]).reindex(full, fill_value=0).reset_index()[["u", "w"] + FEATS]
def analyze(df):
    """Returns list of finding dicts. Falls back to statistics when data is insufficient."""
    if df.empty: return {"status": "insufficient_data", "findings": [], "note": "No attributed activity yet."}
    users, weeks = df.u.nunique(), df.w.nunique()
    out, df = [], df.copy(); df["total"] = df.commits + df.prs + df.tasks_done
    share = df.groupby("u").total.sum(); share = share / share.sum() if share.sum() else share
    if users < 2 or weeks < 2:
        return {"status": "insufficient_data", "findings": [], "note": "Need >=2 members and >=2 weeks of data."}
    for u, s in share.items():  # statistical workload analysis
        fair = 1 / users
        if s < fair * 0.4: out.append(_f(u, "Unusually low recorded activity", None, "statistical", {"workload_share": round(float(s), 3), "expected_share": round(fair, 3)}, "Recorded share is well below an equal split; work may exist outside GitHub/tasks."))
        elif s > fair * 2: out.append(_f(u, "Uneven recorded workload", None, "statistical", {"workload_share": round(float(s), 3), "expected_share": round(fair, 3)}, "Recorded share is far above an equal split."))
    for u, g in df.sort_values("w").groupby("u"):  # temporal: sudden change vs own baseline
        t = g.total.values
        if len(t) >= 4 and t[:-1].std() > 0:
            z = (t[-1] - t[:-1].mean()) / t[:-1].std()
            if abs(z) > 2.5: out.append(_f(u, "Sudden activity increase" if z > 0 else "Changes in collaboration patterns", float(z), "temporal", {"latest_week": int(t[-1]), "baseline_mean": round(float(t[:-1].mean()), 2), "z": round(float(z), 2)}, "Latest week deviates from this member's own history."))
    mode = "statistical"
    if len(df) >= MIN_ROWS_IF:  # Isolation Forest on member-week rows
        X = StandardScaler().fit_transform(df[FEATS].astype(float))
        m = IsolationForest(n_estimators=200, contamination="auto", random_state=0).fit(X)
        df["score"] = -m.score_samples(X); thr = df.score.quantile(0.95); mode = "isolation_forest+statistical"
        for _, r in df[df.score >= thr].iterrows():
            out.append(_f(r.u, "Changes in collaboration patterns", float(r.score), "isolation_forest", {"week": str(r.w.date()), **{k: int(r[k]) for k in FEATS}}, "This member-week is an unusual combination of features relative to the team."))
    return {"status": "ok", "mode": mode, "findings": out, "note": "Findings indicate unusual recorded patterns, not misconduct. Commit counts do not measure work quality."}
def _f(u, cat, score, method, ev, why):
    return dict(user_id=int(u), category=cat, score=score, method=method, evidence=ev, explanation=why,
                follow_up="Discuss with the member to gather context before drawing conclusions.")

"""
Demo seed — creates realistic 8-week data for Shoaib's team.
Only runs when DEMO_ENABLED=true in .env. Never touches production data.
"""
import datetime as dt, random
from sqlalchemy.orm import Session
from . import models as m

MEMBERS = [
    dict(github_id=90000001, username="shoaib_dev",  name="Shoaib",  college="RNSIT", department="CSE", semester="6th"),
    dict(github_id=90000002, username="manju_codes", name="Manju",   college="RNSIT", department="CSE", semester="6th"),
    dict(github_id=90000003, username="sindhu_ui",   name="Sindhu",  college="RNSIT", department="CSE", semester="6th"),
    dict(github_id=90000004, username="sneha_ml",    name="Sneha",   college="RNSIT", department="CSE", semester="6th"),
    dict(github_id=90000005, username="sarmas_db",   name="Sarmas",  college="RNSIT", department="CSE", semester="6th"),
    dict(github_id=90000006, username="irfan_ops",   name="Irfan",   college="RNSIT", department="CSE", semester="6th"),
]

# Weekly commit pattern per member over 8 weeks
# Shoaib=leader(steady), Manju(good), Sindhu(drops off wk5+), Sneha(good),
# Sarmas(very low — anomaly), Irfan(deadline spike wk7-8)
COMMIT_PATTERN = {
    "shoaib_dev":  [8, 9, 7, 10, 8, 9, 6, 8],
    "manju_codes": [6, 7, 5, 8,  6, 7, 5, 6],
    "sindhu_ui":   [5, 6, 4, 5,  1, 1, 2, 1],   # drops off — anomaly
    "sneha_ml":    [4, 5, 6, 4,  5, 6, 4, 5],
    "sarmas_db":   [1, 0, 1, 0,  1, 0, 2, 1],   # very low — anomaly
    "irfan_ops":   [2, 1, 2, 1,  2, 1,12,14],   # deadline spike — anomaly
}
PR_PATTERN = {
    "shoaib_dev":  [2,2,1,2,2,2,1,2],
    "manju_codes": [1,2,1,2,1,2,1,1],
    "sindhu_ui":   [1,1,1,1,0,0,0,0],
    "sneha_ml":    [1,1,2,1,1,1,1,1],
    "sarmas_db":   [0,0,0,0,0,0,1,0],
    "irfan_ops":   [0,0,0,0,0,0,3,3],
}
TASKS = [
    ("Design database schema",        "shoaib_dev",  "Completed", "High"),
    ("Set up FastAPI project",         "shoaib_dev",  "Completed", "High"),
    ("GitHub OAuth integration",       "shoaib_dev",  "Completed", "High"),
    ("Build login UI",                 "sindhu_ui",   "Completed", "Medium"),
    ("Dashboard layout",               "sindhu_ui",   "In Progress","Medium"),
    ("Team management API",            "manju_codes", "Completed", "High"),
    ("Project management API",         "manju_codes", "Completed", "High"),
    ("ML anomaly engine",              "sneha_ml",    "Completed", "High"),
    ("Feature engineering module",     "sneha_ml",    "Completed", "High"),
    ("Isolation Forest integration",   "sneha_ml",    "In Progress","High"),
    ("SQLite setup & migrations",      "sarmas_db",   "Completed", "Medium"),
    ("Write unit tests",               "sarmas_db",   "To Do",     "Medium"),
    ("Docker deployment config",       "irfan_ops",   "To Do",     "Low"),
    ("Vercel frontend deploy",         "irfan_ops",   "To Do",     "Low"),
    ("API documentation",              "manju_codes", "To Do",     "Low"),
]
CONTRIBUTIONS = [
    ("shoaib_dev",  "design",    "Designed full system architecture",          "Drew ER diagram, API contract, component tree", 4.0),
    ("shoaib_dev",  "meeting",   "Weekly standup facilitation (8 weeks)",      "Led all 8 weekly standups, tracked blockers",   8.0),
    ("sindhu_ui",   "design",    "Figma wireframes for all pages",             "Created 12 screen wireframes in Figma",         6.0),
    ("sindhu_ui",   "meeting",   "UI review sessions with team",               "3 sessions reviewing component designs",        3.0),
    ("manju_codes", "docs",      "Wrote API documentation",                    "Documented all 25 endpoints with examples",     3.0),
    ("sneha_ml",    "research",  "ML model research",                          "Evaluated 4 anomaly detection approaches",      5.0),
    ("sneha_ml",    "docs",      "ML methodology writeup",                     "Wrote explanation of Isolation Forest choice",  2.0),
    ("sarmas_db",   "research",  "Database optimization research",             "Researched WAL mode and indexing strategies",   2.0),
    ("irfan_ops",   "research",  "Deployment options research",                "Compared Render vs Railway vs Fly.io",          2.0),
    ("manju_codes", "peer_help", "Helped Sindhu debug React routing issue",    "Pair programmed for 2h to fix auth redirect",   2.0),
    ("sneha_ml",    "peer_help", "Explained ML concepts to team",              "1h session explaining Isolation Forest",        1.0),
]

def _week(base: dt.datetime, w: int, day_offset: int = 0) -> dt.datetime:
    return base + dt.timedelta(weeks=w, days=day_offset, hours=random.randint(9, 20))

def seed(db: Session) -> dict:
    # idempotent — check if already seeded
    if db.query(m.User).filter_by(github_id=90000001).first():
        # just log in as shoaib — return his id
        u = db.query(m.User).filter_by(github_id=90000001).first()
        return {"already_seeded": True, "leader_id": u.id}

    base = dt.datetime.utcnow() - dt.timedelta(weeks=8)
    avatars = [
        "https://api.dicebear.com/7.x/initials/svg?seed=Shoaib&backgroundColor=0d9488",
        "https://api.dicebear.com/7.x/initials/svg?seed=Manju&backgroundColor=0284c7",
        "https://api.dicebear.com/7.x/initials/svg?seed=Sindhu&backgroundColor=7c3aed",
        "https://api.dicebear.com/7.x/initials/svg?seed=Sneha&backgroundColor=db2777",
        "https://api.dicebear.com/7.x/initials/svg?seed=Sarmas&backgroundColor=d97706",
        "https://api.dicebear.com/7.x/initials/svg?seed=Irfan&backgroundColor=16a34a",
    ]

    # create users
    users = {}
    for i, md in enumerate(MEMBERS):
        u = m.User(**md, email=f"{md['username']}@demo.collabtrace", avatar_url=avatars[i],
                   last_login=dt.datetime.utcnow())
        db.add(u); db.flush(); users[md["username"]] = u

    # team
    team = m.Team(name="Team Alpha", description="Final year capstone project team",
                  category="Web Application", invite_code="demo1234")
    db.add(team); db.flush()
    db.add(m.TeamMember(team_id=team.id, user_id=users["shoaib_dev"].id, role="leader"))
    for uname in ["manju_codes","sindhu_ui","sneha_ml","sarmas_db","irfan_ops"]:
        db.add(m.TeamMember(team_id=team.id, user_id=users[uname].id,
                            joined_at=base + dt.timedelta(days=1)))

    # project
    proj = m.Project(team_id=team.id, title="CollabTrace — Collaboration Intelligence Platform",
                     description="AI-powered platform to analyze team collaboration patterns using GitHub activity and task management.",
                     tech_stack="React, FastAPI, SQLite, Scikit-learn, Isolation Forest",
                     start_date=base, deadline=base + dt.timedelta(weeks=10), status="Active")
    db.add(proj); db.flush()

    # repository (fake — no real sync needed for demo)
    repo = m.Repository(project_id=proj.id, owner="team-alpha", name="collabtrace",
                        description="CollabTrace source repository", default_branch="main",
                        private=False, sync_status="success", last_synced=dt.datetime.utcnow())
    db.add(repo); db.flush()

    # activities — commits and PRs per week
    act_id = 1000
    pr_id = 1
    gid_map = {md["username"]: md["github_id"] for md in MEMBERS}
    uid_map = {uname: users[uname].id for uname in users}

    for uname, weekly_commits in COMMIT_PATTERN.items():
        for w, count in enumerate(weekly_commits):
            for _ in range(count):
                sha = f"demo{act_id:06d}"
                db.add(m.Activity(repo_id=repo.id, kind="commit", external_id=sha,
                    author_github_id=gid_map[uname], author_login=uname,
                    user_id=uid_map[uname],
                    occurred_at=_week(base, w, random.randint(0,6)),
                    meta={"msg": f"feat: implement module update #{act_id}"}))
                act_id += 1

    for uname, weekly_prs in PR_PATTERN.items():
        for w, count in enumerate(weekly_prs):
            for _ in range(count):
                db.add(m.Activity(repo_id=repo.id, kind="pr", external_id=str(pr_id),
                    author_github_id=gid_map[uname], author_login=uname,
                    user_id=uid_map[uname],
                    occurred_at=_week(base, w, random.randint(0,6)),
                    meta={"state": "merged", "merged_at": _week(base, w, random.randint(0,6)).isoformat()}))
                # PR detail
                db.add(m.PRDetail(repo_id=repo.id, pr_number=pr_id,
                    author_login=uname, user_id=uid_map[uname],
                    additions=random.randint(20,300), deletions=random.randint(5,80),
                    changed_files=random.randint(1,12),
                    title=f"PR #{pr_id}: feature update by {uname}",
                    merged_at=_week(base, w, random.randint(0,6)),
                    created_at=_week(base, w)))
                pr_id += 1

    # tasks
    task_uname_map = {md["username"]: uname for md in MEMBERS for uname in [md["username"]]}
    for i, (title, uname, status, priority) in enumerate(TASKS):
        created = base + dt.timedelta(days=i * 3)
        completed = (created + dt.timedelta(days=random.randint(3,10))) if status == "Completed" else None
        t = m.Task(project_id=proj.id, title=title, assignee_id=uid_map[uname],
                   priority=priority, status=status, created_at=created, completed_at=completed,
                   deadline=base + dt.timedelta(weeks=9))
        db.add(t); db.flush()
        db.add(m.TaskHistory(task_id=t.id, actor_id=users["shoaib_dev"].id,
                             action="created", new=status, at=created))
        if completed:
            db.add(m.TaskHistory(task_id=t.id, actor_id=uid_map[uname],
                                 action="status_changed", old="In Progress", new="Completed", at=completed))

    # non-github contributions
    for uname, cat, title, desc, hours in CONTRIBUTIONS:
        db.add(m.Contribution(project_id=proj.id, user_id=uid_map[uname],
                              category=cat, title=title, description=desc, hours=hours,
                              verified=True, verified_by=users["shoaib_dev"].id,
                              occurred_on=base + dt.timedelta(days=random.randint(1,50))))

    # pre-run ML analysis so findings are ready
    from .ml.anomaly import build_features, analyze
    acts_raw = [(a.user_id, a.kind, a.occurred_at)
                for a in db.query(m.Activity).filter_by(repo_id=repo.id)]
    tasks_raw = [(t.assignee_id, t.completed_at)
                 for t in db.query(m.Task).filter_by(project_id=proj.id)]
    df = build_features(acts_raw, tasks_raw)
    res = analyze(df)
    for f in res["findings"]:
        db.add(m.AnomalyReport(project_id=proj.id, window="weeks 1-8", **f))

    # notifications for shoaib
    db.add(m.Notification(user_id=users["shoaib_dev"].id, kind="anomaly",
        message="3 anomaly findings detected — Sindhu, Sarmas, Irfan require review",
        link=f"/projects/{proj.id}"))
    db.add(m.Notification(user_id=users["shoaib_dev"].id, kind="sync_success",
        message="Repository sync complete: 312 activities imported", link=f"/projects/{proj.id}"))

    db.commit()
    return {"seeded": True, "leader_id": users["shoaib_dev"].id, "project_id": proj.id}

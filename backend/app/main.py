import re, secrets, logging, datetime as dt
import httpx
from fastapi import FastAPI, Depends, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from itsdangerous import URLSafeTimedSerializer, BadSignature
from cryptography.fernet import Fernet
from pydantic import BaseModel, ConfigDict, field_validator
from sqlalchemy import func
from sqlalchemy.orm import Session
from .config import S
from .database import Base, engine, get_db
from . import models as m
from .ml.anomaly import build_features, analyze
from .demo_seed import seed as run_seed

logging.basicConfig(level=logging.INFO); log = logging.getLogger("collabtrace")
Base.metadata.create_all(engine)  # use `alembic revision --autogenerate` for versioned migrations
app = FastAPI(title="CollabTrace")
app.add_middleware(CORSMiddleware, allow_origins=[S.FRONTEND_URL], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logging.exception("Unhandled exception on %s %s", request.method, request.url.path)
    headers = {}
    origin = request.headers.get("origin")
    if origin and origin == S.FRONTEND_URL:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return JSONResponse(status_code=500, content={"detail": "Internal server error"}, headers=headers)
ser = URLSafeTimedSerializer(S.SECRET_KEY); SESSION_TTL = 7 * 86400
fernet = Fernet(S.FERNET_KEY.encode()) if S.FERNET_KEY else None
GH = "https://api.github.com"

def _cookie(resp, k, v, http_only=True):
    resp.set_cookie(
        k,
        v,
        httponly=http_only,
        secure=S.COOKIE_SECURE,
        samesite=S.COOKIE_SAMESITE,
        max_age=SESSION_TTL,
    )

def _delete_cookie(resp, k, http_only=True):
    resp.delete_cookie(
        k,
        httponly=http_only,
        secure=S.COOKIE_SECURE,
        samesite=S.COOKIE_SAMESITE,
    )

# ---------- auth ----------
@app.get("/auth/github")
def gh_login():
    if not S.GITHUB_CLIENT_ID: raise HTTPException(503, "GitHub OAuth not configured (set GITHUB_CLIENT_ID/SECRET)")
    state = secrets.token_urlsafe(24)
    r = RedirectResponse(f"https://github.com/login/oauth/authorize?client_id={S.GITHUB_CLIENT_ID}&scope=read:user%20user:email&state={state}&redirect_uri={S.BACKEND_URL}/auth/callback")
    _cookie(r, "oauth_state", state); return r

@app.get("/auth/callback")
def gh_callback(code: str, state: str, request: Request, db: Session = Depends(get_db)):
    if not secrets.compare_digest(state, request.cookies.get("oauth_state", "")): raise HTTPException(400, "Invalid OAuth state")
    with httpx.Client(timeout=15) as c:
        t = c.post("https://github.com/login/oauth/access_token", json={"client_id": S.GITHUB_CLIENT_ID, "client_secret": S.GITHUB_CLIENT_SECRET, "code": code}, headers={"Accept": "application/json"}).json()
        tok = t.get("access_token")
        if not tok: raise HTTPException(400, "GitHub token exchange failed")
        h = {"Authorization": f"Bearer {tok}"}; p = c.get(f"{GH}/user", headers=h).json()
        email = p.get("email")
        if not email:
            es = c.get(f"{GH}/user/emails", headers=h).json()
            email = next((e["email"] for e in es if e.get("primary")), None) if isinstance(es, list) else None
    u = db.query(m.User).filter_by(github_id=p["id"]).first() or m.User(github_id=p["id"])
    u.username, u.name, u.email, u.avatar_url, u.last_login = p["login"], u.name or p.get("name"), email, p.get("avatar_url"), dt.datetime.utcnow()
    u.token_enc = fernet.encrypt(tok.encode()).decode() if fernet else None  # never returned by API
    db.add(u); db.commit()
    r = RedirectResponse(f"{S.FRONTEND_URL}/dashboard")
    _cookie(r, "session", ser.dumps(u.id)); _cookie(r, "csrf", secrets.token_urlsafe(24), http_only=False); _delete_cookie(r, "oauth_state")
    return r

def me(request: Request, db: Session = Depends(get_db)) -> m.User:
    try: uid = ser.loads(request.cookies.get("session", ""), max_age=SESSION_TTL)
    except BadSignature: raise HTTPException(401, "Not authenticated")
    if request.method not in ("GET", "HEAD") and request.headers.get("x-csrf-token") != request.cookies.get("csrf"): raise HTTPException(403, "CSRF check failed")
    u = db.get(m.User, uid)
    if not u: raise HTTPException(401, "Not authenticated")
    return u

def pub(u): return {k: getattr(u, k) for k in ("id", "username", "name", "email", "avatar_url", "college", "department", "semester")}
@app.get("/auth/me")
def auth_me(request: Request, u=Depends(me)):
    return {**pub(u), "csrf": request.cookies.get("csrf")}
@app.post("/auth/logout")
def logout(r: Response, u=Depends(me)):
    _delete_cookie(r, "session")
    _delete_cookie(r, "csrf", http_only=False)
    return {"ok": True}

@app.post("/auth/demo")
def demo_login(db: Session = Depends(get_db)):
    """Seed demo data and log in as Shoaib (leader). Only works when DEMO_ENABLED=true."""
    if not S.DEMO_ENABLED: raise HTTPException(403, "Demo mode is not enabled")
    result = run_seed(db)
    leader = db.get(m.User, result["leader_id"])
    r = RedirectResponse(f"{S.FRONTEND_URL}/dashboard", status_code=302)
    _cookie(r, "session", ser.dumps(leader.id))
    _cookie(r, "csrf", secrets.token_urlsafe(24), http_only=False)
    return r

# ---------- access helpers ----------
def role_in(db, team_id, uid):
    tm = db.query(m.TeamMember).filter_by(team_id=team_id, user_id=uid).first()
    return tm.role if tm else None
def project_for(db, pid, u, leader=False):
    p = db.get(m.Project, pid)
    r = role_in(db, p.team_id, u.id) if p else None
    if not p or not r: raise HTTPException(404, "Project not found")  # no cross-team leakage
    if leader and r != "leader": raise HTTPException(403, "Team leader only")
    return p, r

# ---------- teams ----------
class TeamIn(BaseModel): name: str; description: str = ""; category: str = ""
class JoinIn(BaseModel):
    invite_code: str | None = None
    invitation_code: str | None = None
@app.post("/teams", status_code=201)
def create_team(b: TeamIn, u=Depends(me), db: Session = Depends(get_db)):
    t = m.Team(**b.model_dump(), invite_code=secrets.token_hex(4)); db.add(t); db.flush()
    db.add(m.TeamMember(team_id=t.id, user_id=u.id, role="leader")); db.commit()
    return {
        "id": t.id,
        "name": t.name,
        "role": "leader",
        "invite_code": t.invite_code,
        "invitation_code": t.invite_code,
    }
@app.get("/teams")
def teams(u=Depends(me), db: Session = Depends(get_db)):
    rows = db.query(m.Team, m.TeamMember.role).join(m.TeamMember).filter(m.TeamMember.user_id == u.id).all()
    return [
        dict(
            id=t.id,
            name=t.name,
            description=t.description,
            role=r,
            invite_code=t.invite_code if r == "leader" else None,
            invitation_code=t.invite_code if r == "leader" else None,
        )
        for t, r in rows
    ]
@app.post("/teams/join")
def join(b: JoinIn, u=Depends(me), db: Session = Depends(get_db)):
    raw_code = b.invite_code if b.invite_code is not None else b.invitation_code
    code = (raw_code or "").strip().lower()
    if not code:
        raise HTTPException(422, "Invitation code is required")
    t = db.query(m.Team).filter(func.lower(m.Team.invite_code) == code).first()
    if not t:
        raise HTTPException(404, "Invalid invitation code")
    r = role_in(db, t.id, u.id)
    if not r:
        db.add(m.TeamMember(team_id=t.id, user_id=u.id))
        notify(db, u.id, "team_joined", f"You joined team '{t.name}'", f"/teams/{t.id}")
        db.commit()
        r = "member"
    code_val = t.invite_code if r == "leader" else None
    return {
        "id": t.id,
        "name": t.name,
        "role": r,
        "invite_code": code_val,
        "invitation_code": code_val,
    }
@app.get("/teams/{tid}/members")
def members(tid: int, u=Depends(me), db: Session = Depends(get_db)):
    if not role_in(db, tid, u.id): raise HTTPException(404, "Team not found")
    rows = db.query(m.User, m.TeamMember).join(m.TeamMember, m.TeamMember.user_id == m.User.id).filter(m.TeamMember.team_id == tid).all()
    return [{**pub(x), "role": tm.role, "joined_at": tm.joined_at} for x, tm in rows]

# ---------- projects ----------
def _normalize_tech_stack_in(v):
    if isinstance(v, list):
        return ", ".join(str(item).strip() for item in v if str(item).strip())
    return v


def _split_tech_stack(v: str | None) -> list[str]:
    if not v:
        return []
    return [item.strip() for item in v.split(",") if item.strip()]


def _project_summary(p: m.Project) -> dict:
    return dict(
        id=p.id,
        team_id=p.team_id,
        title=p.title,
        description=p.description,
        tech_stack=_split_tech_stack(p.tech_stack),
        status=p.status,
        deadline=p.deadline,
        start_date=p.start_date,
    )


class ProjectIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    team_id: int
    title: str
    description: str = ""
    tech_stack: str | list[str] = ""
    deadline: dt.datetime | None = None
    status: str = "Planning"

    @field_validator("tech_stack", mode="before")
    @classmethod
    def _coerce_tech_stack(cls, v):
        return _normalize_tech_stack_in(v)


@app.post("/projects", status_code=201)
def create_project(b: ProjectIn, u=Depends(me), db: Session = Depends(get_db)):
    if role_in(db, b.team_id, u.id) != "leader": raise HTTPException(403, "Team leader only")
    p = m.Project(**b.model_dump(), start_date=dt.datetime.utcnow()); db.add(p); db.commit(); db.refresh(p)
    return _project_summary(p)
@app.get("/projects")
def projects(u=Depends(me), db: Session = Depends(get_db)):
    ps = db.query(m.Project).join(m.TeamMember, m.TeamMember.team_id == m.Project.team_id).filter(m.TeamMember.user_id == u.id).all()
    return [_project_summary(p) for p in ps]
@app.get("/projects/{pid}")
def project(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    p, r = project_for(db, pid, u); repo = db.query(m.Repository).filter_by(project_id=pid).first()
    return dict(**_project_summary(p), role=r,
                repository=repo and {c: getattr(repo, c) for c in ("id", "owner", "name", "description", "default_branch", "private", "sync_status", "last_synced", "last_error")})
def _delete_repo_and_children(db: Session, repo: m.Repository):
    db.query(m.Activity).filter_by(repo_id=repo.id).delete(synchronize_session=False)
    db.query(m.PRDetail).filter_by(repo_id=repo.id).delete(synchronize_session=False)
    db.delete(repo)


@app.delete("/projects/{pid}")
def del_project(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    p, _ = project_for(db, pid, u, leader=True)
    try:
        task_ids = [t_id for (t_id,) in db.query(m.Task.id).filter_by(project_id=pid).all()]
        if task_ids:
            db.query(m.TaskHistory).filter(m.TaskHistory.task_id.in_(task_ids)).delete(synchronize_session=False)
        db.query(m.Task).filter_by(project_id=pid).delete(synchronize_session=False)

        repo = db.query(m.Repository).filter_by(project_id=pid).first()
        if repo:
            _delete_repo_and_children(db, repo)

        db.query(m.AnomalyReport).filter_by(project_id=pid).delete(synchronize_session=False)
        db.query(m.Contribution).filter_by(project_id=pid).delete(synchronize_session=False)
        db.query(m.Notification).filter(
            (m.Notification.link == f"/projects/{pid}") | m.Notification.link.like(f"/projects/{pid}/%")
        ).delete(synchronize_session=False)

        db.delete(p)
        db.commit()
        return {"ok": True}
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        log.exception("Failed to delete project %s", pid)
        raise HTTPException(500, f"Failed to delete project: {exc}")

# ---------- repositories + GitHub sync ----------
class RepoIn(BaseModel): project_id: int; url: str
URL_RE = re.compile(r"^https://github\.com/([\w.-]+)/([\w.-]+?)(?:\.git)?/?$")
def gh_headers(u):
    h = {"Accept": "application/vnd.github+json"}
    if u.token_enc and fernet: h["Authorization"] = "Bearer " + fernet.decrypt(u.token_enc.encode()).decode()
    return h
def gh_paged(c, url, h, params=None, max_pages=20):
    for page in range(1, max_pages + 1):
        r = c.get(url, headers=h, params={**(params or {}), "per_page": 100, "page": page})
        if r.status_code in (403, 429) and r.headers.get("x-ratelimit-remaining") == "0": raise RuntimeError("GitHub rate limit reached; retry later")
        if r.status_code != 200: raise RuntimeError(f"GitHub API {r.status_code} for {url}")
        data = r.json()
        if not data: return
        yield from data
        if len(data) < 100: return
@app.post("/repositories/submit", status_code=201)
def submit_repo(b: RepoIn, u=Depends(me), db: Session = Depends(get_db)):
    p, _ = project_for(db, b.project_id, u, leader=True)
    mt = URL_RE.match(b.url.strip())
    if not mt: raise HTTPException(422, "Only https://github.com/<owner>/<repo> URLs are supported")
    owner, name = mt.groups()
    if db.query(m.Repository).filter_by(project_id=p.id).first(): raise HTTPException(409, "Project already has a repository")
    with httpx.Client(timeout=15) as c: r = c.get(f"{GH}/repos/{owner}/{name}", headers=gh_headers(u))
    if r.status_code == 404: raise HTTPException(404, "Repository not found or not accessible with your authorization")
    if r.status_code != 200: raise HTTPException(502, f"GitHub error {r.status_code}")
    d = r.json(); repo = m.Repository(project_id=p.id, owner=d["owner"]["login"], name=d["name"], description=d.get("description"), default_branch=d["default_branch"], private=d["private"])
    db.add(repo); db.commit(); return {"id": repo.id}
def do_sync(db, repo, u):
    new = 0; known = {(a.kind, a.external_id) for a in db.query(m.Activity.kind, m.Activity.external_id).filter_by(repo_id=repo.id)}
    known_prs = {p.pr_number for p in db.query(m.PRDetail.pr_number).filter_by(repo_id=repo.id)}
    gid = {x.github_id: x.id for x in db.query(m.User)}
    def add(kind, ext, author, at, meta):
        nonlocal new
        if (kind, ext) in known or not at: return
        known.add((kind, ext)); new += 1
        aid = (author or {}).get("id")
        db.add(m.Activity(repo_id=repo.id, kind=kind, external_id=ext, author_github_id=aid, author_login=(author or {}).get("login"), user_id=gid.get(aid), occurred_at=dt.datetime.fromisoformat(at.replace("Z", "+00:00")).replace(tzinfo=None), meta=meta))
    base, h = f"{GH}/repos/{repo.owner}/{repo.name}", gh_headers(u)
    since = {"since": repo.last_synced.isoformat() + "Z"} if repo.last_synced else {}
    try:
        with httpx.Client(timeout=30) as c:
            for x in gh_paged(c, f"{base}/commits", h, since):
                add("commit", x["sha"], x.get("author"), x["commit"]["author"]["date"], {"msg": x["commit"]["message"][:200]})
            for x in gh_paged(c, f"{base}/pulls", h, {"state": "all"}):
                add("pr", str(x["number"]), x.get("user"), x["created_at"], {"state": x["state"], "merged_at": x.get("merged_at")})
                # fetch additions/deletions for code complexity signal
                if x["number"] not in known_prs:
                    try:
                        pd_r = c.get(f"{base}/pulls/{x['number']}", headers=h)
                        if pd_r.status_code == 200:
                            pd = pd_r.json(); aid = (x.get("user") or {}).get("id")
                            merged = pd.get("merged_at")
                            db.add(m.PRDetail(repo_id=repo.id, pr_number=x["number"],
                                author_login=(x.get("user") or {}).get("login"), user_id=gid.get(aid),
                                additions=pd.get("additions", 0), deletions=pd.get("deletions", 0),
                                changed_files=pd.get("changed_files", 0), title=pd.get("title", ""),
                                merged_at=dt.datetime.fromisoformat(merged.replace("Z", "+00:00")).replace(tzinfo=None) if merged else None,
                                created_at=dt.datetime.fromisoformat(x["created_at"].replace("Z", "+00:00")).replace(tzinfo=None)))
                            known_prs.add(x["number"])
                    except Exception: pass  # PR detail failure never blocks main sync
            for x in gh_paged(c, f"{base}/issues", h, {"state": "all", **since}):
                if "pull_request" not in x: add("issue", str(x["number"]), x.get("user"), x["created_at"], {"state": x["state"]})
        repo.sync_status, repo.last_error, repo.last_synced = "success", None, dt.datetime.utcnow()
    except Exception as e:
        log.exception("sync failed"); repo.sync_status, repo.last_error = "failed", str(e)
    db.commit(); return new
@app.post("/repositories/{rid}/sync")
def sync(rid: int, u=Depends(me), db: Session = Depends(get_db)):
    repo = db.get(m.Repository, rid)
    if not repo: raise HTTPException(404, "Not found")
    project_for(db, repo.project_id, u, leader=True)
    n = do_sync(db, repo, u)
    if repo.sync_status == "failed":
        notify(db, u.id, "sync_failed", f"Sync failed for {repo.owner}/{repo.name}: {repo.last_error}", f"/projects/{repo.project_id}")
    else:
        notify(db, u.id, "sync_success", f"Sync complete for {repo.owner}/{repo.name}: {n} new activities", f"/projects/{repo.project_id}")
    db.commit()
    return {"new_activities": n, "status": repo.sync_status, "error": repo.last_error}
@app.delete("/repositories/{rid}")
def disconnect(rid: int, u=Depends(me), db: Session = Depends(get_db)):
    repo = db.get(m.Repository, rid)
    if not repo: raise HTTPException(404, "Not found")
    project_for(db, repo.project_id, u, leader=True)
    try:
        _delete_repo_and_children(db, repo)
        db.commit()
        return {"ok": True}
    except Exception as exc:
        db.rollback()
        log.exception("Failed to disconnect repository %s", rid)
        raise HTTPException(500, f"Failed to disconnect repository: {exc}")

# ---------- tasks ----------
class TaskIn(BaseModel): project_id: int; title: str; description: str = ""; assignee_id: int | None = None; priority: str = "Medium"; deadline: dt.datetime | None = None
class TaskUp(BaseModel): title: str | None = None; assignee_id: int | None = None; priority: str | None = None; status: str | None = None
STATUSES = {"To Do", "In Progress", "Review", "Completed"}
@app.post("/tasks", status_code=201)
def create_task(b: TaskIn, u=Depends(me), db: Session = Depends(get_db)):
    project_for(db, b.project_id, u, leader=True)
    t = m.Task(**b.model_dump()); db.add(t); db.flush()
    db.add(m.TaskHistory(task_id=t.id, actor_id=u.id, action="created", new=t.status))
    if b.assignee_id and b.assignee_id != u.id:
        notify(db, b.assignee_id, "task_assigned", f"You were assigned task '{b.title}'", f"/projects/{b.project_id}/tasks")
    db.commit(); return {"id": t.id}
@app.get("/tasks")
def tasks(project_id: int | None = None, status: str | None = None, assignee_id: int | None = None, u=Depends(me), db: Session = Depends(get_db)):
    if project_id is not None:
        project_for(db, project_id, u)
        q = db.query(m.Task).filter(m.Task.project_id == project_id)
    else:
        q = (
            db.query(m.Task)
            .join(m.Project, m.Project.id == m.Task.project_id)
            .join(m.TeamMember, m.TeamMember.team_id == m.Project.team_id)
            .filter(m.TeamMember.user_id == u.id)
        )
    if status: q = q.filter(m.Task.status == status)
    if assignee_id: q = q.filter(m.Task.assignee_id == assignee_id)
    return [{c.name: getattr(t, c.name) for c in m.Task.__table__.columns} for t in q.all()]
@app.put("/tasks/{tid}")
def update_task(tid: int, b: TaskUp, u=Depends(me), db: Session = Depends(get_db)):
    t = db.get(m.Task, tid)
    if not t: raise HTTPException(404, "Not found")
    _, r = project_for(db, t.project_id, u)
    if r != "leader" and t.assignee_id != u.id: raise HTTPException(403, "Only the assignee or team leader can edit")
    if r != "leader" and (b.assignee_id is not None or b.title or b.priority): raise HTTPException(403, "Only the leader can reassign or edit details")
    if b.status and b.status not in STATUSES: raise HTTPException(422, "Invalid status")
    for k, v in b.model_dump(exclude_none=True).items():
        old = getattr(t, k)
        if old != v: db.add(m.TaskHistory(task_id=t.id, actor_id=u.id, action=f"{k}_changed", old=str(old), new=str(v))); setattr(t, k, v)
    t.completed_at = dt.datetime.utcnow() if t.status == "Completed" and not t.completed_at else (t.completed_at if t.status == "Completed" else None)
    db.commit(); return {"ok": True}
@app.delete("/tasks/{tid}")
def delete_task(tid: int, u=Depends(me), db: Session = Depends(get_db)):
    t = db.get(m.Task, tid)
    if not t: raise HTTPException(404, "Not found")
    project_for(db, t.project_id, u, leader=True)
    try:
        db.query(m.TaskHistory).filter_by(task_id=tid).delete(synchronize_session=False)
        db.delete(t)
        db.commit()
        return {"ok": True}
    except Exception as exc:
        db.rollback()
        log.exception("Failed to delete task %s", tid)
        raise HTTPException(500, f"Failed to delete task: {exc}")
@app.get("/tasks/{tid}/history")
def history(tid: int, u=Depends(me), db: Session = Depends(get_db)):
    t = db.get(m.Task, tid)
    if not t: raise HTTPException(404, "Not found")
    project_for(db, t.project_id, u)
    return [{c.name: getattr(h, c.name) for c in m.TaskHistory.__table__.columns} for h in db.query(m.TaskHistory).filter_by(task_id=tid).order_by(m.TaskHistory.at)]

# ---------- analytics + ML ----------
def _frame(db, pid):
    repo = db.query(m.Repository).filter_by(project_id=pid).first()
    acts = [(a.user_id, a.kind, a.occurred_at) for a in db.query(m.Activity).filter_by(repo_id=repo.id)] if repo else []
    ts = [(t.assignee_id, t.completed_at) for t in db.query(m.Task).filter_by(project_id=pid)]
    return build_features(acts, ts), repo
@app.get("/analytics/{pid}")
def analytics(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    project_for(db, pid, u); df, repo = _frame(db, pid)
    unresolved = db.query(m.Activity).filter(m.Activity.repo_id == repo.id, m.Activity.user_id.is_(None)).count() if repo else 0
    names = {x.id: x.username for x in db.query(m.User)}
    per = [] if df.empty else df.assign(t=df.commits + df.prs + df.tasks_done).groupby("u").agg(commits=("commits", "sum"), prs=("prs", "sum"), tasks_done=("tasks_done", "sum"), total=("t", "sum")).reset_index()
    tot = per.total.sum() if len(per) else 0
    weekly = [] if df.empty else [{"week": str(w.date()), **g[["commits", "prs", "tasks_done"]].sum().astype(int).to_dict()} for w, g in df.groupby("w")]
    return {"members": [{"user": names.get(int(r.u)), "commits": int(r.commits), "prs": int(r.prs), "tasks_done": int(r.tasks_done), "workload_share": round(r.total / tot, 3) if tot else 0} for r in per.itertuples()],
            "weekly": weekly, "unresolved_identity_activities": unresolved,
            "disclaimer": "Recorded activity only; it does not measure contribution quality."}
@app.post("/ml/analyze/{pid}")
def run_ml(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    project_for(db, pid, u, leader=True); df, _ = _frame(db, pid); res = analyze(df)
    for f in res["findings"]:
        db.add(m.AnomalyReport(project_id=pid, window="all recorded weeks", **f))
    if res["findings"]:
        notify(db, u.id, "anomaly", f"{len(res['findings'])} anomaly finding(s) detected — review required", f"/projects/{pid}/anomalies")
    db.commit(); return {k: res[k] for k in ("status", "note")} | {"count": len(res["findings"])}
@app.get("/anomalies/{pid}")
def anomalies(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    _, r = project_for(db, pid, u); q = db.query(m.AnomalyReport).filter_by(project_id=pid)
    if r == "member": q = q.filter_by(user_id=u.id)  # members see only their own findings
    names = {x.id: x.username for x in db.query(m.User)}
    return [{**{c.name: getattr(a, c.name) for c in m.AnomalyReport.__table__.columns}, "member": names.get(a.user_id)} for a in q.order_by(m.AnomalyReport.id.desc())]
class ReviewIn(BaseModel): status: str; note: str = ""
@app.put("/anomalies/{aid}/review")
def review(aid: int, b: ReviewIn, u=Depends(me), db: Session = Depends(get_db)):
    a = db.get(m.AnomalyReport, aid)
    if not a: raise HTTPException(404, "Not found")
    project_for(db, a.project_id, u, leader=True)
    if b.status not in {"New", "Under Review", "Resolved", "Dismissed"}: raise HTTPException(422, "Invalid status")
    a.status, a.reviewer_note = b.status, b.note; db.commit(); return {"ok": True}

# ---------- onboarding / profile ----------
class ProfileIn(BaseModel): name: str | None = None; college: str | None = None; department: str | None = None; semester: str | None = None
@app.put("/auth/profile")
def update_profile(b: ProfileIn, u=Depends(me), db: Session = Depends(get_db)):
    for k, v in b.model_dump(exclude_none=True).items(): setattr(u, k, v)
    db.commit(); return pub(u)

# ---------- team detail ----------
@app.get("/teams/{tid}")
def team_detail(tid: int, u=Depends(me), db: Session = Depends(get_db)):
    r = role_in(db, tid, u.id)
    if not r: raise HTTPException(404, "Team not found")
    t = db.get(m.Team, tid)
    return dict(
        id=t.id,
        name=t.name,
        description=t.description,
        category=t.category,
        role=r,
        invite_code=t.invite_code if r == "leader" else None,
        invitation_code=t.invite_code if r == "leader" else None,
        created_at=t.created_at,
    )

# ---------- project update ----------
class ProjectUp(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str | None = None
    description: str | None = None
    tech_stack: str | list[str] | None = None
    deadline: dt.datetime | None = None
    status: str | None = None

    @field_validator("tech_stack", mode="before")
    @classmethod
    def _coerce_tech_stack(cls, v):
        return _normalize_tech_stack_in(v)
@app.put("/projects/{pid}")
def update_project(pid: int, b: ProjectUp, u=Depends(me), db: Session = Depends(get_db)):
    p, _ = project_for(db, pid, u, leader=True)
    for k, v in b.model_dump(exclude_none=True).items(): setattr(p, k, v)
    db.commit(); return {"ok": True}

# ---------- notifications ----------
def notify(db, user_id: int, kind: str, message: str, link: str = ""):
    db.add(m.Notification(user_id=user_id, kind=kind, message=message, link=link))
@app.get("/notifications")
def get_notifications(u=Depends(me), db: Session = Depends(get_db)):
    ns = db.query(m.Notification).filter_by(user_id=u.id).order_by(m.Notification.id.desc()).limit(50).all()
    return [{c.name: getattr(n, c.name) for c in m.Notification.__table__.columns} for n in ns]
@app.put("/notifications/{nid}/read")
def mark_read(nid: int, u=Depends(me), db: Session = Depends(get_db)):
    n = db.get(m.Notification, nid)
    if not n or n.user_id != u.id: raise HTTPException(404, "Not found")
    n.read = True; db.commit(); return {"ok": True}
@app.put("/notifications/read-all")
def mark_all_read(u=Depends(me), db: Session = Depends(get_db)):
    db.query(m.Notification).filter_by(user_id=u.id, read=False).update({"read": True}); db.commit(); return {"ok": True}

# ---------- reports ----------
@app.get("/reports/{pid}")
def get_report(pid: int, u=Depends(me), db: Session = Depends(get_db)):
    p, r = project_for(db, pid, u)
    repo = db.query(m.Repository).filter_by(project_id=pid).first()
    members_rows = db.query(m.User, m.TeamMember).join(m.TeamMember, m.TeamMember.user_id == m.User.id).filter(m.TeamMember.team_id == p.team_id).all()
    tasks_all = db.query(m.Task).filter_by(project_id=pid).all()
    anoms = db.query(m.AnomalyReport).filter_by(project_id=pid).all()
    contribs = db.query(m.Contribution).filter_by(project_id=pid).all()
    df, _ = _frame(db, pid)
    names = {x.id: x.username for x in db.query(m.User)}
    per = [] if df.empty else df.assign(t=df.commits + df.prs + df.tasks_done).groupby("u").agg(commits=("commits", "sum"), prs=("prs", "sum"), tasks_done=("tasks_done", "sum"), total=("t", "sum")).reset_index()
    tot = per.total.sum() if len(per) else 0
    return {
        "generated_at": dt.datetime.utcnow().isoformat(),
        "project": {"id": p.id, "title": p.title, "description": p.description, "tech_stack": _split_tech_stack(p.tech_stack), "status": p.status, "deadline": p.deadline and p.deadline.isoformat()},
        "team_members": [{**pub(x), "role": tm.role} for x, tm in members_rows],
        "repository": repo and {c: getattr(repo, c) for c in ("owner", "name", "default_branch", "private", "sync_status", "last_synced")},
        "activity_summary": [{"member": names.get(int(row.u)), "commits": int(row.commits), "prs": int(row.prs), "tasks_done": int(row.tasks_done), "workload_share": round(row.total / tot, 3) if tot else 0} for row in per.itertuples()],
        "tasks": {"total": len(tasks_all), "completed": sum(1 for t in tasks_all if t.status == "Completed"), "in_progress": sum(1 for t in tasks_all if t.status == "In Progress")},
        "anomalies": [{"category": a.category, "member": names.get(a.user_id), "method": a.method, "status": a.status, "explanation": a.explanation} for a in anoms],
        "non_github_contributions": [{"member": names.get(c.user_id), "category": c.category, "title": c.title, "hours": c.hours, "verified": c.verified, "occurred_on": c.occurred_on and c.occurred_on.isoformat()} for c in contribs],
        "disclaimer": "Recorded activity only. Commit counts do not measure contribution quality. Anomalies indicate unusual patterns, not misconduct.",
    }

# ---------- manual contributions ----------
CONTRIB_CATS = {"design", "research", "meeting", "docs", "peer_help", "other"}
class ContribIn(BaseModel): project_id: int; category: str; title: str; description: str = ""; hours: float = 0; occurred_on: dt.datetime | None = None
@app.post("/contributions", status_code=201)
def add_contribution(b: ContribIn, u=Depends(me), db: Session = Depends(get_db)):
    project_for(db, b.project_id, u)
    if b.category not in CONTRIB_CATS: raise HTTPException(422, f"category must be one of {CONTRIB_CATS}")
    c = m.Contribution(project_id=b.project_id, user_id=u.id, category=b.category, title=b.title,
                       description=b.description, hours=b.hours, occurred_on=b.occurred_on or dt.datetime.utcnow())
    db.add(c); db.commit(); return {"id": c.id}
@app.get("/contributions")
def get_contributions(project_id: int | None = None, u=Depends(me), db: Session = Depends(get_db)):
    if project_id is not None:
        _, r = project_for(db, project_id, u)
        q = db.query(m.Contribution).filter_by(project_id=project_id)
        if r == "member": q = q.filter_by(user_id=u.id)  # members see only their own
    else:
        q = (
            db.query(m.Contribution)
            .join(m.Project, m.Project.id == m.Contribution.project_id)
            .join(m.TeamMember, m.TeamMember.team_id == m.Project.team_id)
            .filter(m.TeamMember.user_id == u.id)
            .filter((m.TeamMember.role != "member") | (m.Contribution.user_id == u.id))
        )
    names = {x.id: x.username for x in db.query(m.User)}
    return [{**{c.name: getattr(x, c.name) for c in m.Contribution.__table__.columns}, "member": names.get(x.user_id)} for x in q.order_by(m.Contribution.occurred_on.desc())]
@app.put("/contributions/{cid}/verify")
def verify_contribution(cid: int, u=Depends(me), db: Session = Depends(get_db)):
    c = db.get(m.Contribution, cid)
    if not c: raise HTTPException(404, "Not found")
    project_for(db, c.project_id, u, leader=True)
    c.verified, c.verified_by = True, u.id; db.commit(); return {"ok": True}
@app.delete("/contributions/{cid}")
def del_contribution(cid: int, u=Depends(me), db: Session = Depends(get_db)):
    c = db.get(m.Contribution, cid)
    if not c: raise HTTPException(404, "Not found")
    _, r = project_for(db, c.project_id, u)
    if r != "leader" and c.user_id != u.id: raise HTTPException(403, "Not allowed")
    db.delete(c); db.commit(); return {"ok": True}

# ---------- PR code complexity ----------
@app.get("/repositories/{rid}/pr-details")
def pr_details(rid: int, u=Depends(me), db: Session = Depends(get_db)):
    repo = db.get(m.Repository, rid)
    if not repo: raise HTTPException(404, "Not found")
    project_for(db, repo.project_id, u)
    names = {x.id: x.username for x in db.query(m.User)}
    rows = db.query(m.PRDetail).filter_by(repo_id=rid).order_by(m.PRDetail.created_at.desc()).all()
    return [{**{c.name: getattr(r, c.name) for c in m.PRDetail.__table__.columns}, "member": names.get(r.user_id)} for r in rows]

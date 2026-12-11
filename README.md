# CollabTrace
Understand Teamwork. Detect Patterns. Improve Collaboration.

## Backend
```
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env   # fill in GitHub OAuth + keys
uvicorn app.main:app --reload      # docs at :8000/docs
pytest
```
Create a GitHub OAuth App (callback `http://localhost:8000/auth/callback`). Without credentials, `/auth/github` returns 503 (no fake login).

## Frontend
```
cd frontend && npm install && npm run dev   # :5173
```
## Deploy
Render: web service `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, attach a disk, set `DATABASE_PATH=/var/data/collabtrace.db`, plus env vars from `.env.example` (COOKIE_SECURE=true).
Vercel: root `frontend`, env `VITE_API_URL=<render url>`. Use same-site domains so cookies work.

## Implemented vs. not yet
Done: GitHub OAuth (state, HttpOnly session, CSRF), teams/invite codes, projects, repo submit + paginated idempotent sync (commits/PRs/issues, unresolved identities), tasks + audit history, weekly features, Isolation Forest (>=20 member-weeks) with statistical/temporal fallback, anomaly review, analytics.
Not yet: GitHub App private-repo flow, PR reviews/comments sync, deliverable uploads, notifications, PDF reports, Alembic revisions (run `alembic init`/autogenerate), webhooks, frontend polish/charts beyond basics. No model accuracy is claimed; no labelled dataset exists.

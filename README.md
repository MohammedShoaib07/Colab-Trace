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
Render: deploy the backend as a web service with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, attach a persistent disk at `/var/data`, and set `DATABASE_PATH=/var/data/collabtrace.db` plus the variables in `backend/.env.example`. Set `COOKIE_SECURE=true`; use `COOKIE_SAMESITE=none` only when the frontend and API are on different sites. `SameSite=None` requires secure cookies. Prefer frontend and API custom domains under the same parent domain so cookie authentication works consistently.
Deploy the frontend as a static site from `frontend` with build command `npm ci && npm run build` and publish directory `dist`. Set `VITE_API_URL` to the backend URL and add a `/*` → `/index.html` rewrite. Set `FRONTEND_URL` to the exact frontend origin and `BACKEND_URL` to the backend origin. Register `${BACKEND_URL}/auth/callback` as the GitHub OAuth callback URL.

## Implemented vs. not yet
Done: GitHub OAuth (state, HttpOnly session, CSRF), teams/invite codes, projects, repo submit + paginated idempotent sync (commits/PRs/issues, unresolved identities), tasks + audit history, weekly features, Isolation Forest (>=20 member-weeks) with statistical/temporal fallback, anomaly review, analytics.
Not yet: GitHub App private-repo flow, PR reviews/comments sync, deliverable uploads, notifications, PDF reports, Alembic revisions (run `alembic init`/autogenerate), webhooks, frontend polish/charts beyond basics. No model accuracy is claimed; no labelled dataset exists.

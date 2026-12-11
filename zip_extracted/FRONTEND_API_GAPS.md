# Frontend API Gaps & Backend Contract Notes

This document records backend endpoints, response fields, or external credentials that the CollabTrace frontend expects or requires for full end-to-end operation.

## 1. External Credentials Required (Backend)
- **GitHub OAuth App** (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`) for `GET /auth/github` and `GET /auth/callback`.
- **GitHub App** (App ID, Private Key, Installation flow) for private repository access during `POST /repositories/submit` and `POST /repositories/{repository_id}/sync`.

## 2. Profile Update Endpoint
- **Frontend usage:** `PUT /auth/me` in `src/services/api/endpoints.js` (used during Onboarding Step 1 and Settings profile save).
- **Status in Master Prompt.md:** Section 19 lists `GET /auth/me` and `POST /auth/logout` but does not explicitly list `PUT /auth/me`.
- **Frontend handling:** If `PUT /auth/me` returns `404` or `405`, the frontend preserves the profile update in local state without blocking onboarding, and documents the need for `PUT /auth/me` on the FastAPI backend.

## 3. Report PDF Download Endpoint
- **Frontend usage:** `GET /reports/{project_id}/{report_id}/download` (or `pdf_url` field on the report object returned by `GET /reports/{project_id}`).
- **Status in Master Prompt.md:** Section 19 lists `GET /reports/{project_id}` and `POST /reports/{project_id}/generate`.
- **Frontend handling:** If `pdf_url` is present on a report item, the frontend opens it; otherwise it requests `GET /reports/{project_id}/{report_id}/download` with `responseType: "blob"` and displays a clear error toast if unavailable.

## 4. Cross-Origin Cookie & CORS Requirements
- The Axios client (`src/services/api/client.js`) sends `withCredentials: true` for all requests.
- In production (e.g., Vercel frontend + Render backend), the backend must set `Access-Control-Allow-Credentials: true`, explicitly list the frontend origin in `Access-Control-Allow-Origin`, and issue session cookies with `HttpOnly`, `Secure`, and `SameSite=None`.

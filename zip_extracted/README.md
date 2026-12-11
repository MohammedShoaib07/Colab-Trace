# CollabTrace Frontend

**Tagline:** Understand Teamwork. Detect Patterns. Improve Collaboration.

This is the React + Vite + JavaScript frontend for **CollabTrace**, built with Tailwind CSS, shadcn/ui (Rhea + Neutral preset), Radix UI, Axios, React Router, Recharts, and Lucide React.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `VITE_API_BASE_URL` to your running FastAPI backend URL (for example, `http://localhost:8000`).

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

5. Lint:
   ```bash
   npm run lint
   ```

---

## Vercel Deployment

The project includes `vercel.json` for SPA route fallback (`/(.*) -> /index.html`).

1. Set the Root Directory in Vercel to `frontend/vite-app` (or deploy the extracted archive root).
2. Add the environment variable:
   - `VITE_API_BASE_URL=https://your-backend-domain.example`
3. Ensure the FastAPI backend configures:
   - `CORS` `allow_origins` including your Vercel frontend origin and `allow_credentials=True`.
   - `HttpOnly`, `Secure`, `SameSite=None` (for cross-origin frontend/backend) session cookies.
   - GitHub OAuth callback URL pointing to the backend `/auth/callback` endpoint, redirecting back to the frontend `/auth/callback` or `/dashboard`.

---

## Demonstration Mode

When no live backend is attached, users can toggle **Demonstration Mode** from the Sign-In page or Settings to inspect the interface with a clearly labeled sample dataset. Sample data is strictly separated from live API responses.

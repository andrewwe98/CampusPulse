# CampusPulse

CampusPulse is a React + Express + MongoDB campus-event platform.

## Run locally

1. Install and start MongoDB locally, or create a MongoDB Atlas cluster. With Docker available, run `docker compose up -d mongo`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` plus a long `JWT_SECRET`.
3. Run `npm run dev`.
4. Open `http://localhost:5173`.

The Express API runs on port 4000 and the React client proxies `/api` requests to it in development. The first successful MongoDB connection seeds the database with campus events; all event markers are then loaded from MongoDB.

## Included workflows

- Sign up, login, logout, password rules, and JWT-backed protected API routes.
- Profile editing with avatar and interests.
- Create, edit, and delete organizer-owned events.
- Search, category/availability filters, sorting, map/list discovery views.
- Capacity-aware registration, cancellation, waitlist promotion, and attendee lists.
- Event-specific secure check-in codes with duplicate-check-in prevention.
- Authenticated discussion messages that refresh automatically.

## GitHub Pages

Pushing to `main` publishes the React client through the included GitHub Actions workflow at `https://andrewwe98.github.io/CampusPulse/`.

GitHub Pages hosts static files only, so the deployed demo needs an externally deployed Express API and MongoDB database to support sign-up, events, chat, and registrations. For the complete application, run the local stack above or deploy `server/` to a Node host and set the client API URL accordingly.

When deploying the static client, set `VITE_API_BASE_URL` to the public URL of the Express API at build time. If this variable is omitted, the Pages build will clearly explain that the API is not connected instead of attempting to parse the static 404 page as JSON.

## Deploy the Express API

The included [`render.yaml`](render.yaml) deploys the Express service to Render. Create a MongoDB Atlas database, then create a Render Blueprint from this repository and provide its connection string for `MONGODB_URI`. Render generates `JWT_SECRET` and checks `GET /api/health` during deployment.

After Render provides the public API URL, add it as the GitHub Actions repository variable `VITE_API_BASE_URL` (`Settings` → `Secrets and variables` → `Actions` → `Variables`) and rerun the **Deploy React demo to GitHub Pages** workflow. This binds the Pages client to the live Express/MongoDB API.

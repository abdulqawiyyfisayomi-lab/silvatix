# SILVATIX

Discover. Book. Experience.

SILVATIX is being built as a worldwide concert and event ticket marketplace. The existing `index.html` is the preserved static design prototype. The application scaffold lives in `frontend/` and `backend/`.

## Requirements

- Node.js 22.5 or newer
- npm 10 or newer

## Local setup

1. Copy `.env.example` to `.env` and fill in the values needed for the feature you are working on. The local `.env` is connected to the SILVATIX Supabase project. Never commit `.env` or expose server-only keys in `VITE_*` variables.
2. Run `npm install`.
3. Run `npm run dev` to start the Vite frontend and Express API.
4. Open `http://localhost:5173`; the API health endpoint is `http://localhost:4000/api/health`.

Provider integrations remain disabled until their credentials and eligibility are configured.

## Commands

- `npm run dev` — frontend and API with hot reload
- `npm run build` — production frontend build
- `npm run start:api` — production API process

See [ROADMAP.md](./ROADMAP.md) for the phase checklist.

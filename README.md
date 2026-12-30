# SILVATIX

Discover. Book. Experience.

SILVATIX is being built as a worldwide concert and event ticket marketplace. The frontend uses plain HTML, CSS, and JavaScript, served and bundled by Vite. The API lives in `backend/`.

## Requirements

- Node.js 22.5 or newer
- npm 10 or newer

## Local setup

1. Copy `.env.example` to `.env` and fill in the values needed for the feature you are working on. The local `.env` is connected to the SILVATIX Supabase project. Never commit `.env` or expose server-only keys in `VITE_*` variables.
2. Run `npm install`.
3. Run `npm run dev` to start the Vite frontend and Express API.
4. Open `http://localhost:5173`; the API health endpoint is `http://localhost:4000/api/health`.

The frontend has no React runtime. Browser interactions, routes, and Supabase Auth use JavaScript modules.

Paystack checkout currently runs in test mode only. Add `PAYSTACK_SECRET_KEY` (an `sk_test_` key) and `SUPABASE_SERVICE_ROLE_KEY` to the local `.env` before using checkout. Keep both server-only.

## Event listings

Signed-in organisers submit an event with a ticket price, confirmed ticket quantity, and official event link. Admins review submissions in `/admin`; approved listings with ticket tiers can use Paystack test checkout. Sample cards are not purchasable. Paystack payment confirmation is verified server-side; individual digital ticket passes and live payment activation are separate follow-up steps.

## Commands

- `npm run dev` — frontend and API with hot reload
- `npm run build` — production frontend build
- `npm run start:api` — production API process

See [ROADMAP.md](./ROADMAP.md) for the phase checklist.

## Full-stack deployment

`render.yaml` defines one Node web service that builds and serves the frontend and runs the payment API on the same HTTPS origin. Connect this GitHub repository as a Render Blueprint and enter the Supabase URL, publishable key, server secret key, and Paystack test key as environment variables in Render. Do not commit these values.

The existing GitHub Pages workflow can serve static files but cannot run the Express payment API. Use the Render service URL for the Paystack webhook destination: `https://<render-service-domain>/api/webhooks/paystack`. Add the webhook signing secret to `PAYSTACK_WEBHOOK_SECRET` in Render after creating the endpoint.
# GitHub Pages deployment

The `main` branch builds the frontend with Vite and publishes `frontend/dist` to GitHub Pages. Set these repository variables in **Settings → Secrets and variables → Actions → Variables** before using Supabase features:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_API_BASE_URL` (the deployed SILVATIX API origin; needed for Paystack checkout)

GitHub Pages hosts the static frontend only. Deploy the Express API separately using `render.yaml`, then set `CLIENT_URL` to `https://abdulqawiyyfisayomi-lab.github.io` and set the Pages repository variable `VITE_API_BASE_URL` to the Render service URL. Add `https://abdulqawiyyfisayomi-lab.github.io/silvatix/` to the Supabase Auth redirect allow list.

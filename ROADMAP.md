# SILVATIX — Master Project Roadmap

**Tagline:** Discover. Book. Experience.  
**Purpose:** Worldwide concert and event ticket marketplace.  
**Stack:** HTML, CSS, and JavaScript + Vite; Node.js + Express; Supabase; Paystack + Stripe.

We will complete each phase before moving to the next, preserve existing working features, and test major features as they are built. This checklist tracks implementation progress; the initial static prototype is a design artifact, not a production ticketing service.

## Phase 1 — Brand identity & design

- [x] Finalise SILVATIX name and “Discover. Book. Experience.” tagline.
- [x] Create a SILVATIX wordmark treatment and favicon.
- [x] Set the brand palette: near-black, warm white, electric lime, muted grey.
- [x] Choose typography: Space Grotesk for display, DM Sans for interface text.
- [x] Establish reusable button, event card, filter, modal, and notification styles.
- [x] Add subtle loading, hover, and modal transitions.
- [x] Create responsive desktop, tablet, and mobile layouts.
- [x] Establish empty search, saved, selected ticket, and checkout feedback states.

## Phase 2 — Project setup

- [x] Confirm/install Node.js and required VS Code extensions (Node 25.2.1; ESLint and Prettier are available in VS Code).
- [x] Set up the HTML, CSS, and JavaScript frontend using Vite.
- [x] Configure responsive CSS and browser-based page routing.
- [x] Establish frontend and backend folder structure.
- [x] Set up local Git and connect the `silvatix` GitHub remote. Source upload remains in Phase 14.
- [x] Create environment variable templates with server-only secrets separated from Vite values.
- [x] Set up Express backend with Helmet, CORS, rate limiting, and a health endpoint.

## Phase 3 — Homepage

- [x] Navigation, SILVATIX logo, hero, and responsive event search.
- [x] Featured sample concert, trending cards, popular musicians, and upcoming sample calendar.
- [x] Music categories and featured event banner.
- [x] Newsletter signup preview and footer.

Homepage event listings and prices are clearly marked as illustrative until a verified inventory source is connected.

## Phase 4 — Customer features

### Authentication

- [x] Customer registration, login, email verification, forgot password, and password reset through Supabase Auth.
- [x] Customer profile basics (display name stored in Auth metadata).

### Event discovery

- [x] Browse and search sample previews and approved live event listings, musicians, venues, and cities.
- [x] Filter by country, city, date, and music genre.
- [x] Sort by popularity or date and view individual sample event details.

### Customer dashboard

- [x] Profile management basics.
- [ ] Purchased tickets, upcoming events, and previous purchases (depend on the ticket/order flows).
- [ ] Download tickets (depends on generated ticket records).
- [x] Favourite musicians and saved events (stored locally until database tables are ready).

Sample discovery entries and prices are illustrative. Approved live events are stored in Supabase. Email verification and password recovery use Supabase Auth; email delivery and redirect URLs still need production configuration. Saved lists remain in browser storage.

## Phase 5 — Event organiser dashboard

- [ ] Organiser registration, login, verification, and profile.
- [x] Signed-in users can submit an event, poster URL, price, and official ticket link for admin review.
- [x] Admins can approve or reject submitted events; approved listings are public under row-level security.
- [ ] Ticket tiers, inventory, organiser editing, and cancellation dashboard.
- [ ] Sales, revenue, attendee management, and payout requests.

## Phase 6 — Ticket purchasing system

- [x] Approved event detail pages link buyers to the organiser's official ticket checkout.
- [ ] SILVATIX-managed ticket availability and regular, VIP, VVIP, and early-bird categories.
- [ ] Quantity selection, cart, checkout, customer details, and order summary.
- [ ] Payment confirmation, ticket generation, unique IDs, QR codes, downloads, and email delivery.

## Phase 7 — Payment integration

- [ ] Paystack and supported Stripe integration.
- [ ] Multi-currency display and payment verification/records.
- [ ] Failed payment and refund handling, service fees, commissions, and organiser payouts.
- [ ] Enable methods only in supported countries and business regions.

## Phase 8 — QR ticket verification

- [ ] Generate unique QR codes connected to ticket records.
- [ ] Organiser scanning and verification interface.
- [ ] Prevent duplicate entry and show valid/invalid/used ticket status.

## Phase 9 — Super admin dashboard

- [x] Admin authentication and secure admin role assignment for `abdulqawiyyfisayomi@gmail.com`.
- [ ] Admin dashboard statistics and website settings.
- [ ] Manage users, artists, organisers, events, ticket categories, payments, revenue, commissions, payouts, refunds, suspensions, and reports.

## Phase 10 — Database development

- [ ] Model customer and organiser profiles, artists, venues, ticket categories, tickets, orders, order items, payments, QR verification, payouts, refunds, reviews, favourites, and notifications.
- [x] Create the event listing table, constraints, indexes, and row-level security for public published events, owner submissions, and admin review.

## Phase 11 — Additional features

- [ ] Artist follows, reviews, notifications, email, reminders, discount codes, campaigns, referrals, recently viewed events, recommendations, support, contact, about, and FAQ.

## Phase 12 — Security

- [ ] Secure authentication and protected admin/organiser routes.
- [ ] Validate backend input and secure database policies.
- [ ] Verify payment webhooks; prevent duplicate payments and purchases.
- [ ] Rate limiting, secret management, audit logs, and fraud prevention.

## Phase 13 — Testing

- [ ] Test registration, login, event creation/approval, purchasing, payments, QR generation/scanning, duplicate prevention, and refunds.
- [ ] Check mobile responsiveness, performance, and security.

## Phase 14 — Deployment

- [ ] Publish frontend repository and deploy frontend/backend.
- [ ] Configure production Supabase and environment variables.
- [ ] Connect domain and SSL; configure payment providers.
- [ ] Verify production payments and launch SILVATIX.

## Development progress

| Phase | Status |
|---|---|
| Brand identity | ✅ Complete |
| Project setup | ✅ Complete — vanilla HTML/CSS/JavaScript frontend |
| Homepage | ✅ Complete |
| Customer features | 🟡 In progress — live listings are available; ticket history and downloads need direct checkout |
| Organiser dashboard | 🟡 In progress — event submission and admin review are available |
| Ticket system | 🟡 In progress — official organiser checkout links are supported |
| Payments | ⬜ Not started |
| QR verification | ⬜ Not started |
| Admin dashboard | 🟡 In progress — secure admin role and console entry point are ready; management tools remain |
| Database | 🟡 In progress — event listings and access policies are live |
| Security | ⬜ Not started |
| Testing | ⬜ Not started |
| Deployment | ⬜ Not started |

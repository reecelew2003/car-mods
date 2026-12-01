# Car Mods — Railway-ready app (v2: sign-in + private garages)

A web app for tracking car modifications for **any car**. Garage, parts
tracker, mod plans and a parts finder — the same feature set as the private
Car Mods app, rebuilt as standalone deployable code.

## Sign-in and privacy — how it works

- **Private by default.** Every visitor must sign up / log in with an
  email and password (passwords are hashed with bcrypt; sessions are
  random tokens stored hashed in the database and sent as an httpOnly
  cookie, valid for 30 days). A signed-in user sees **only their own
  garage** — their cars, parts and plans. Unauthenticated visitors see
  nothing except the log-in / sign-up page: no cars, parts, plans,
  prices or example data from anyone else.
- **Sharing one car.** On a car, use **Share car** to turn sharing on.
  That generates an unguessable link (`/share/<token>`) — anyone with
  the link can **view** that one car, its parts and plans, read-only,
  without signing in. They cannot edit anything, and they cannot see
  your other cars. **Stop sharing** (or **New link**) turns the old link
  off immediately. Order and tracking refs are withheld from shared
  views. There is no public list or browse of other users' cars.
- **No personal data is seeded.** A new account gets one clearly
  labelled generic example car — a 2019 Volkswagen Golf GTI — with
  three example parts and one example plan, in *their own* garage.
  Delete it in the UI and add your own. No data, parts, prices or
  orders from any private app are included anywhere in this code.
- **Parts finder links out, it does not invent listings.** It builds an
  eBay UK search and a Google Shopping search from what the visitor
  types. Prices come from the seller's own page; nothing here is a
  quoted price.
- **Wheelbase Alloys for wheels — listings shown in the app.**
  When a finder search is about wheels (the "wheels" category chip,
  or a part name containing wheel / wheels / alloy / alloys / rim /
  rims), the app fetches real Wheelbase Alloys listings live from
  Wheelbase's own search API
  (`POST https://www.wheelbasealloys.com/API/bz`, `{c:"Search",
  m:"getWheels", criteria:"<keyword>"}`) via
  `GET /api/finder/wheelbase?q=<query>` on this server, and shows
  them as cards in the finder: wheel name, size/colour/detail, image
  when available, price as Wheelbase states it (a set of 4 — shown
  as e.g. "£695 · set of 4"), and a link to the wheel on
  wheelbasealloys.com. Each card has an **Add to parts** button that
  adds that wheel to the selected car's tracker as Watching, with
  seller "Wheelbase Alloys" and the Wheelbase link in its notes.
  Wheelbase's keyword search matches wheel brand / model names
  (e.g. "Bola", "Japan Racing", "BBS") — a car name on its own
  returns nothing, because Wheelbase finds wheels by vehicle
  fitment, not by car name — so if a query returns nothing, the
  finder suggests popular wheel brands to try, and still shows the
  Wheelbase site search and fitment-guide links
  (`https://www.wheelbasealloys.com/alloy-wheels/fitment-guide` —
  find wheels by vehicle make, model and size). If Wheelbase cannot
  be reached or its API changes, the finder falls back to those
  links. Only listings Wheelbase actually returns are ever shown —
  no listings, prices, stock, or specific wheel models are invented.
  Results are cached server-side for 10 minutes per query.
  Non-wheel searches (e.g. coilovers) do not show Wheelbase
  listings or links.
- **Admin panel — visitor tracking.** Every page load is counted
  server-side in a `visits` table: when it happened, which page path
  was loaded (`/`, `/admin`, `/share/<token>`, …), and a visitor
  identifier that is the sha256 hash of the visitor's IP address +
  user-agent, peppered with `SESSION_SECRET`. **What is NOT tracked:**
  raw IP addresses are never stored, no cookies or fingerprinting
  beyond that one hash, and no third-party analytics (no Google
  Analytics or similar) — everything stays in your own Postgres.
  Repeat visits from the same visitor count once towards "unique
  visitors". API calls, CSS/JS files and in-app tab switches are not
  counted — only full page loads.

## Admin panel — how to use it

- **Open it:** sign in, then click **Admin** in the top bar, or go
  straight to `/admin`. It shows total visits (all time), total unique
  visitors (all time), visits this month, unique visitors this month,
  a monthly breakdown (visits + unique visitors per month, newest
  first, last 12 months), and the 50 most recent visits (page + time).
- **Who is admin:** the **first user to sign up is automatically the
  admin** — so sign up first yourself before sharing the link. Anyone
  else who signs up is a normal user: they get `403 — Admin access
  only` from `/api/admin/*` and never see the Admin link.
- **Making someone else admin later:** set the `ADMIN_EMAIL`
  environment variable (Railway: service Variables) to that user's
  email address and redeploy. That user is then admin too, even if
  they signed up before the variable was set. To remove admin access,
  unset `ADMIN_EMAIL` and, if needed, set `is_admin = false` for that
  user in Postgres (`UPDATE users SET is_admin = false WHERE
  email = '...';`). There is no admin UI for managing users.
- **Months are calendar months in the database server's timezone**
  (UTC on Railway), so "this month" flips over at midnight UTC.

## Features

- **Garage:** add multiple cars (make, model, year, trim/spec, registration,
  colour, notes), switch between them, edit and delete. Make, model and
  year are dropdowns: pick a common make, then a model for that make,
  then a year (1990 to the current year) — each with an "Other…" option
  that lets you type your own make or model instead. The parts finder's
  by-car picker is a dropdown of your garage cars too.
- **Spec plate per car:** live totals — spent so far, parts fitted, planned
  estimate, next mod up.
- **Parts tracker per car:** name, category, price, seller, order ref,
  tracking ref, dates, notes. Status stepper
  Watching → Wanted → Ordered → Delivered → Fitted; moving to Ordered /
  Delivered / Fitted stamps that date automatically. Search and
  status/category filters. Edit price/notes, delete.
- **Mod plans per car:** title, category, priority, estimated cost, target
  date, status (Idea / Researching / Ready to buy / In progress / Done),
  notes. Parts can be linked to a plan; each plan shows fitted progress
  (fitted / linked) and spend on linked parts.
- **Parts finder:** search by part name (optionally for a specific car) and
  browse by car with category chips (coilovers, exhaust, brakes, wheels,
  induction kit, intercooler, remap, lowering springs, body kit).
  Wheel searches also link to Wheelbase Alloys (site search + fitment
  guide) — see "Parts finder" under Sign-in and privacy above.

## Tech stack

- Node.js 18+ + Express — serves the single-page frontend (plain
  HTML/CSS/JS in `public/`, no build step) and a REST API.
- Postgres via `DATABASE_URL` — tables (`users`, `sessions`, `cars`,
  `parts`, `plans`, `visits`) are created on startup if they do not
  exist. Upgrading from v1: the startup migration adds `user_id`,
  `share_token` and `shared` to `cars`. Cars created under v1 have no
  owner, so they belong to nobody and are never listed for any user —
  they are invisible, not leaked. Upgrading from v2: the startup
  migration adds `is_admin` to `users` and creates the `visits` table;
  existing users keep `is_admin = false`, so set `ADMIN_EMAIL` to
  name an admin (see "Admin panel" above).
- API: `POST /api/auth/signup`, `POST /api/auth/login`,
  `POST /api/auth/logout`, `GET /api/auth/me`,
  `GET/POST/PATCH/DELETE /api/cars` (owner only),
  `POST /api/cars/:id/share`, `POST /api/cars/:id/unshare`,
  `POST /api/cars/:id/regenerate-share`,
  `GET /api/share/:token` (public, read-only),
  `GET /api/admin/stats` (admin only — 403 for everyone else),
  `GET /api/finder/wheelbase?q=<query>` (signed in only — live
  Wheelbase Alloys listings for wheel searches, see above),
  `GET/POST /api/cars/:carId/parts`, `PATCH/DELETE /api/parts/:id`,
  `GET/POST /api/cars/:carId/plans`, `PATCH/DELETE /api/plans/:id`,
  `GET /api/health`. Every owner endpoint returns 401 when signed out.

## Run locally

```bash
npm install
# With a local Postgres (optional):
#   createdb car_mods
#   cp .env.example .env   # then set DATABASE_URL and SESSION_SECRET
npm start
# Open http://localhost:3000 — sign up, and a fresh example Golf GTI
# appears in your own garage.
```

Without `DATABASE_URL` the server still starts and serves the frontend, but
every API call returns `503 — Database not configured`. That is intentional:
it makes a missing database obvious instead of silently losing data.

## Deploy to Railway — step by step

You need a Railway account and a GitHub account.

1. **Put this code on GitHub.**
   Create a new repository (e.g. `car-mods`), then from this folder:
   ```bash
   git init
   git add .
   git commit -m "Car Mods for Railway"
   git branch -M main
   git remote add origin https://github.com/<your-username>/car-mods.git
   git push -u origin main
   ```
   (`.env` and `node_modules/` are git-ignored — never commit a real
   `.env` or database password.)
2. **In Railway, create a new project.**
   Railway dashboard → **New Project** → **GitHub Repository** → pick the
   `car-mods` repo. Railway detects Node.js (Nixpacks) and deploys it.
   `railway.json` sets the start command to `npm start`.
3. **Add a Postgres database to the same project.**
   In the project canvas: **New → Database → Add Postgres**. Wait for it
   to provision.
4. **Connect the database and set the session secret.**
   Click the app service → **Variables** → **New Variable**:
   - Name: `DATABASE_URL`
   - Value: `${{Postgres.DATABASE_URL}}`
   
   (Use the exact name of your Postgres service — if Railway named it
   differently, use that name inside `${{...}}`. Alternatively, copy the
   Postgres service's `DATABASE_URL` value and paste it as a plain variable;
   the `${{...}}` reference is better because it updates if the database
   is recreated.)
   - Name: `SESSION_SECRET`
   - Value: a long random string — generate one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
     and paste the result. **This is required in production.** Without it
     the app runs on an insecure dev default and sessions are not properly
     protected. If you ever change it, everyone is signed out and must
     log in again.
   - (Optional) Name: `ADMIN_EMAIL` — Value: your email address. Only
     needed if you want an admin other than the first user to sign up;
     see "Admin panel" above.
   
   `PORT` is set automatically by Railway; do not set it yourself.
5. **Open the app.** Railway gives the service a domain under
   **Settings → Networking → Generate Domain** (or add your own domain).
   Open that URL — you should see the log-in page. **Sign up first
   yourself: the first account created is the admin** (it gets the
   Admin panel — see "Admin panel" above). Your own garage appears
   with the example Golf GTI. Delete it and add your own cars. Each
   account sees only its own garage; share a car with its link only
   when you want someone to see that one build.

## Costs (as of Dec 2026 — check Railway's pricing page)

- Railway Hobby plan is about **$5/month** after the trial credit runs out;
  the app service plus Postgres both draw from that usage. A small app like
  this normally stays well within Hobby usage, but check the usage meter in
  the Railway dashboard after the first week.

## Limitations

- **Email + password only.** No password reset, no email verification,
  no social log-in, no two-factor auth. If someone forgets their
  password, there is currently no way to recover the account from the
  app — the owner would need to delete the user row in Postgres (or
  you add a reset flow later).
- **Anyone can sign up.** There is no invite list or admin approval —
  anyone with the URL can create an account and get their own private
  garage. That is fine for a small shared app, but it is not a closed
  community.
- **Shared links are unguessable, not password-protected.** Anyone who
  has a share link can view that car. If a link leaks, turn sharing off
  or regenerate it.
- **Parts finder is mostly links, not live listings.** It links out to
  eBay UK / Google Shopping searches. The exception is Wheelbase
  Alloys for wheel searches, where real listings are fetched live
  from Wheelbase (see above) — if Wheelbase blocks the fetch or
  changes its API, those listings fall back to a link.
- **No backups configured.** Railway Postgres can be backed up from the
  dashboard; set that up if the data matters to you.
- **Single database, single region.** Fine for a small app; not
  designed for high traffic.

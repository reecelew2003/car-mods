// Car Mods — private-by-default app
// Node.js + Express + Postgres (via DATABASE_URL).
//
// Auth: email + password sign-up / log-in. Passwords are hashed with
// bcryptjs; sessions are random tokens stored hashed in the database and
// sent as an httpOnly cookie. A forgotten password can be reset via
// "Forgot password?" (POST /api/auth/forgot-password emails a
// single-use link, 1 hour; POST /api/auth/reset-password sets the new
// password and signs the user out everywhere) — that needs email
// sending set (see README "Password reset"): the Brevo HTTPS API
// (BREVO_API_KEY) on Railway, where SMTP is blocked on Trial/Hobby,
// with SMTP_* kept only as a local / Railway Pro fallback.
// Without either, the form says so and nothing breaks. Every car, part and plan belongs to a user
// (cars.user_id); a signed-in user sees ONLY their own garage.
// Unauthenticated visitors see nothing except the login / sign-up page.
//
// Sharing: the owner of a car can turn sharing on, which generates an
// unguessable share token and a link /share/<token>. Anyone with that
// link can VIEW that one car (parts + plans) read-only, without signing
// in. Turning sharing off (or regenerating the token) revokes the old
// link. Comments are the one thing a visitor can add to a shared
// build: anyone with the link can read them, signed-in users can post
// one (GET/POST /api/share/:token/comments), and a comment can be
// deleted by its author or by the build owner (DELETE /api/comments/:id).
// The owner can also read their own builds' comments from the garage
// (GET /api/cars/:id/comments, owner only; the garage car list carries
// a comment count per car), without opening the share link.
// There is no public (signed-out) list of other users' cars —
// discovery is signed-in only, via the Suggested builds tab in the
// Community dropdown (GET /api/suggested-builds), which lists only
// cars other users currently share. Car groups (GET /api/groups,
// /groups page) let signed-in users join a group — e.g. owners of
// one model — see the group's members as @usernames only and the
// shared builds of its members; a member's private/unshared cars
// never appear, and no emails are ever returned for other users.
//
// No personal data is seeded. A new account starts with an empty
// garage — no cars, parts or plans — and adds their own car. No data,
// parts, prices or orders from any private app are included anywhere
// in this code.
//
// Wheelbase finder: GET /api/finder/wheelbase fetches real Wheelbase
// Alloys listings live from Wheelbase's own search API and returns
// them (name, price as stated, image, product URL) — never invented.
// See the endpoint below for the details and the fallback behaviour.
//
// Visitor tracking + admin panel: only SIGNED-IN users' page loads
// are logged, in a `visits` table (timestamp, page path, user_id).
// Signed-out, guest and share-link page loads are not logged at all —
// no row is created for them. The visitor identifier is a sha256 hash
// of the signed-in user's id, peppered with SESSION_SECRET — raw IPs
// are never stored and no IP is used at all. One row = one page load;
// unique visitors are counted by distinct signed-in accounts. The first user
// to sign up is the admin; the ADMIN_EMAIL env var can also name an
// admin. Only the admin can open /admin and /api/admin/stats.
// Feedback: signed-in users can send feedback (type + message, optional
// contact) via POST /api/feedback, stored in a `feedback` table; only
// the admin can list it (GET /api/admin/feedback). No IPs are stored
// with feedback.
//
// Maintenance: per-car records (oil changes, services, MOTs, …) in a
// `maintenance` table — owner only, never shown on share links (see
// /api/share/:token, which does not query maintenance at all). The
// Maintenance tab also has a service-kit finder:
// GET /api/finder/service-kits?carId=<id> tries to fetch real eBay UK
// service-kit listings live for that exact car, cheapest first, and
// falls back to honest eBay UK / Google Shopping search links when
// eBay blocks the fetch — see that endpoint below.
//
// Usernames + following: a username is REQUIRED when signing up
// (3–20 chars, letters/digits/underscore, stored lowercase, unique
// case-insensitively) and is shown as @username on shared builds, in the
// top bar and in admin lists. Accounts created before it was required
// may have no username — they keep working and are prompted to pick
// one (never forced, and never invented for them). A username is
// PERMANENT once set: it can never be changed or removed, by the user,
// by sign-up, or by an admin — PATCH /api/auth/profile rejects any
// change to an existing username (see that endpoint). A signed-in user can follow a shared car
// (`follows` table); following never makes an unshared car visible,
// and unsharing a car cuts followers' access until it is shared
// again. Emails are never shown to other users on share views or in
// Following lists — only @usernames. User lookup
// (GET /api/users/search and GET /api/users/:username, signed-in
// only) finds a user by @username and shows their public profile:
// @username plus their currently shared builds only — never private
// cars, emails or user_ids, and capped / rate-limited so it cannot
// be used to enumerate users. A user's public profile also shows
// the social links they chose to add on their My Profile page
// (GET /api/users/:username returns them as `socials`) — only links
// they set, never their email.
//
// Social links (My Profile): each user can add links for Instagram,
// TikTok, YouTube, Facebook, X (Twitter) and a personal Website,
// stored as JSONB on users.social_links. The server normalises
// every link to a safe https URL (see normalizeSocialLink) and
// rejects javascript:/data:/non-http(s) schemes, so a stored link
// can always be rendered as a plain <a href>. PATCH
// /api/auth/profile updates them for the signed-in user only.
//
// Photos: the owner of a car can add photos to a build (`car_photos`
// table, stored as bytea in Postgres — Railway's disk is ephemeral,
// so files on disk would be wiped by a redeploy, but the database
// is not). Up to 10 photos per car, 5 MB each, JPEG/PNG/WebP only —
// the type is checked from the file's magic bytes, never from its
// extension or a client-supplied content type. Photos are served
// only to the owner, or to anyone when the car is shared; photos of
// a private car are never exposed. Uploads are sent as base64 JSON
// (no new dependency), resized in the browser first so they stay
// small. The first photo is the car's cover image.
//
// Photo map + Gallery: signed-in users can post a photo spot on the
// separate /map page (GET /api/photo-spots, POST /api/photo-spots) — a
// photo pinned where it was taken, shown on a Leaflet map (OpenStreetMap
// tiles, no API key) centred on the UK — and the same spots are shown
// as a photo grid on the separate /gallery page. A spot is public to
// all signed-in users, like a shared build: posting one means sharing
// that photo and that pin. The pin is placed by tapping the map
// (never by auto-detecting the user's location), and the form warns
// not to pin a home address. Spots posted from the Gallery may have
// no location at all (lat/lng are optional there) — those show in the
// Gallery grid but have no pin on the map. Spots show the
// photographer's @username only, never emails; only the poster (or a
// site admin) can delete one (DELETE /api/photo-spots/:id).
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const DATABASE_URL = process.env.DATABASE_URL;
// Used to sign session cookies. In production set a long random value
// (Railway: Variables -> SESSION_SECRET). The fallback below is for
// local development only and must not be used in production.
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me-in-production';
if (!process.env.SESSION_SECRET) {
  console.warn('WARNING: SESSION_SECRET is not set. Using an insecure dev default — set a long random SESSION_SECRET in Railway before going live.');
}
// Optional: the email of the admin user (see README "Admin panel").
// The first user to sign up is always admin; if ADMIN_EMAIL is set, the
// user with that email is admin too, even if they signed up later.
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

// ---- Outgoing email (password reset) -------------------------------------
// Railway blocks ALL outbound SMTP on Free, Trial and Hobby plans
// ("SMTP is only available on the Pro plan and above"), so SMTP
// cannot work on the user's Railway Trial plan — no host or port
// helps, Gmail included. The working path on Railway is therefore
// Brevo's HTTPS API (port 443, which Railway allows):
// POST https://api.brevo.com/v3/smtp/email with an api-key header.
// That is used whenever BREVO_API_KEY is set. SMTP (nodemailer)
// is kept only as a fallback for local development and for
// Railway Pro, used when no Brevo API key is set.
// Both paths are configured ONLY by environment variables — no
// credentials are ever hard-coded here (see README "Password reset").
// The Brevo sender is BREVO_SENDER, falling back to SMTP_FROM so
// an existing SMTP_FROM still works; it must be a sender verified
// in Brevo (Settings → Senders & IPs).
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';
const BREVO_SENDER = (process.env.BREVO_SENDER || '').trim();
const BREVO_API_URL = (process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email').trim();
// SMTP fallback — see below. SMTP_SECURE=true means implicit TLS
// (port 465); the default is STARTTLS on port 587.
const SMTP_HOST = (process.env.SMTP_HOST || '').trim();
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10) || 587;
const SMTP_USER = (process.env.SMTP_USER || '').trim();
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = (process.env.SMTP_FROM || '').trim();
const SMTP_SECURE = String(process.env.SMTP_SECURE || '').toLowerCase() === 'true';
const MAIL_SENDER = BREVO_SENDER || SMTP_FROM;
// Brevo needs only a key and a sender; SMTP needs all four values.
// A half-filled config is treated as not set up at all — the
// forgot form then says which variables are missing instead of
// failing later with a bare "Load failed".
const BREVO_MISSING = [
  ['BREVO_API_KEY', BREVO_API_KEY],
  ['BREVO_SENDER', MAIL_SENDER],
].filter(([, v]) => !v).map(([name]) => name);
const brevoConfigured = BREVO_MISSING.length === 0;
const SMTP_MISSING = [
  ['SMTP_HOST', SMTP_HOST],
  ['SMTP_USER', SMTP_USER],
  ['SMTP_PASS', SMTP_PASS],
  ['SMTP_FROM', SMTP_FROM],
].filter(([, v]) => !v).map(([name]) => name);
const smtpConfigured = SMTP_MISSING.length === 0;
const mailConfigured = brevoConfigured || smtpConfigured;
// Brevo wins when both are set: it is the only path that works on
// Railway Trial / Hobby, and there is no reason to prefer SMTP.
const mailProvider = brevoConfigured ? 'brevo' : smtpConfigured ? 'smtp' : null;
let mailTransporter = null;
function getMailTransporter() {
  if (!smtpConfigured) return null;
  if (!mailTransporter) {
    mailTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE || SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      // Without these, a wrong host/port or a Brevo outage can leave
      // the forgot-password request hanging until the browser gives
      // up — on iOS Safari that surfaces as a bare "Load failed"
      // with no clue what went wrong. Fail fast instead.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return mailTransporter;
}
// Sends one password-reset email via the Brevo HTTPS API, using the
// built-in fetch (Node 18+) — no new dependency. The reset link and
// wording are the same as the SMTP email. Throws an Error tagged
// with provider 'brevo' and brevoStatus so the caller can turn it
// into an actionable message; the API key is never put in an error.
async function sendResetEmailViaBrevo(to, resetUrl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: 'Car Mods', email: MAIL_SENDER },
        to: [{ email: to }],
        subject: 'Reset your Car Mods password',
        textContent: `You asked to reset your Car Mods password.\n\nReset it here (the link works once and expires in 1 hour):\n${resetUrl}\n\nIf you didn't ask for this, you can ignore this email — your password won't change.`,
        htmlContent: `<p>You asked to reset your Car Mods password.</p><p><a href="${resetUrl}">Reset your password</a> — the link works once and expires in 1 hour.</p><p>If you didn't ask for this, you can ignore this email — your password won't change.</p>`,
      }),
      signal: controller.signal,
    });
    if (res.ok) return;
    let detail = '';
    try {
      const data = await res.json();
      if (data && typeof data.message === 'string') detail = data.message;
      else if (data && typeof data.code === 'string') detail = data.code;
    } catch (e) { /* Brevo error body is not always JSON — use the status instead. */ }
    const err = new Error(`Brevo API returned HTTP ${res.status}${detail ? ': ' + detail : ''}`);
    err.provider = 'brevo';
    err.brevoStatus = res.status;
    err.brevoDetail = detail;
    throw err;
  } catch (e) {
    if (e.provider === 'brevo') throw e;
    // fetch() failure (network, DNS, timeout/abort): tag it the
    // same way so the caller can name Brevo, not SMTP.
    const err = new Error(e.name === 'AbortError' ? 'Brevo API request timed out' : `Could not reach Brevo: ${e.message}`);
    err.provider = 'brevo';
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
// Sends the reset email by whichever path is configured — Brevo
// HTTPS API first, SMTP only when no Brevo key is set.
async function sendResetEmail(to, resetUrl) {
  if (mailProvider === 'brevo') return sendResetEmailViaBrevo(to, resetUrl);
  const transporter = getMailTransporter();
  if (!transporter) throw new Error('Email is not configured.');
  return transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject: 'Reset your Car Mods password',
    text: `You asked to reset your Car Mods password.\n\nReset it here (the link works once and expires in 1 hour):\n${resetUrl}\n\nIf you didn't ask for this, you can ignore this email — your password won't change.`,
    html: `<p>You asked to reset your Car Mods password.</p><p><a href="${resetUrl}">Reset your password</a> — the link works once and expires in 1 hour.</p><p>If you didn't ask for this, you can ignore this email — your password won't change.</p>`,
  });
}
if (!mailConfigured) {
  console.warn(`WARNING: Password reset emails are not configured — missing: ${BREVO_MISSING.join(', ')} (Brevo API path) and ${SMTP_MISSING.join(', ')} (SMTP fallback). Set BREVO_API_KEY + BREVO_SENDER in Railway to enable "Forgot password?" (see README.md "Password reset").`);
}

// Photo uploads are base64 JSON and can be larger than the normal
// 256kb API limit — this route-specific parser (registered first)
// accepts up to 8 MB for photo uploads only; the global parser below
// skips bodies that are already parsed.
app.use('/api/cars/:carId/photos', express.json({ limit: '8mb' }));
app.use('/api/photo-spots', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '256kb' }));

// Session loading runs before visit logging, so a signed-in visitor's
// page load can be linked to their account (see recordVisit below).
app.use(loadSession);

// ---- Visit tracking (no third-party analytics) --------------------------
// ONLY signed-in users' real page loads are logged in the `visits`
// table: when it happened, which page path was loaded, and the
// signed-in user's id, so the admin's visitor list can show their
// email and how many times they have visited. Signed-out, guest and
// share-link page loads are NOT
// logged at all — recordVisit returns early and no row is created.
// The visitor identifier is the sha256 hash of the user's id,
// peppered with SESSION_SECRET. Raw IPs are never stored and no IP
// or user-agent is used for tracking. One row = one page load;
// unique visitors are counted by distinct user ids. API calls,
// static assets (CSS/JS) and non-HTML requests are not counted.
// Logging is fire-and-forget — a failed insert must never break the page load.
function isPageLoad(req) {
  if (req.method !== 'GET') return false;
  if (req.path.startsWith('/api/')) return false;
  if (/\.(css|js|mjs|png|jpg|jpeg|gif|svg|ico|webp|map|json|woff2?|ttf|eot)$/i.test(req.path)) return false;
  // Browser navigations send Accept: text/html; fetch()/XHR calls do not.
  return (req.headers.accept || '').includes('text/html');
}

async function recordVisit(req) {
  if (!pool) return;
  // Only log visits for signed-in users.
  if (!req.user) return;
  const visitorHash = sha256(SESSION_SECRET + '|' + req.user.id);
  await pool.query(
    'INSERT INTO visits (visitor_hash, path, user_id) VALUES ($1, $2, $3)',
    [visitorHash, req.path, req.user.id]
  );
}

app.use((req, res, next) => {
  if (isPageLoad(req)) {
    recordVisit(req).catch((e) => console.error('Visit logging failed:', e.message));
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

let pool = null;
if (DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: DATABASE_URL, ssl: false });
  pool.on('error', (err) => console.error('Postgres pool error:', err.message));
} else {
  console.warn('WARNING: DATABASE_URL is not set. The frontend will load, but the API will return 503 until a Postgres database is connected.');
}

function dbRequired(req, res, next) {
  if (!pool) {
    return res.status(503).json({ error: 'Database not configured. Set DATABASE_URL to a Postgres database (see README.md).' });
  }
  next();
}

// ---- Schema -------------------------------------------------------------
async function initDb() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_admin BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS visits (
      id SERIAL PRIMARY KEY,
      visitor_hash TEXT NOT NULL,
      path TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_visits_visited_at ON visits(visited_at);
    CREATE INDEX IF NOT EXISTS idx_visits_visitor_hash ON visits(visitor_hash);
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL
    );
    -- Password reset tokens: only the sha256 of the token is ever
    -- stored, so a stolen database cannot be used to reset a
    -- password. One row per request; a token is single-use
    -- (used_at is set when it is redeemed) and expires after
    -- 1 hour. Requesting a new reset deletes any earlier unused
    -- tokens for that user, so only the newest link ever works.
    CREATE TABLE IF NOT EXISTS password_resets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
    CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);
    CREATE TABLE IF NOT EXISTS feedback (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      contact TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
    CREATE TABLE IF NOT EXISTS cars (
      id SERIAL PRIMARY KEY,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER,
      trim TEXT,
      engine_type TEXT,
      induction TEXT,
      power_ps INTEGER,
      registration TEXT,
      colour TEXT,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS plans (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT,
      priority TEXT NOT NULL DEFAULT 'Medium',
      est_cost_pence INTEGER,
      target_date DATE,
      status TEXT NOT NULL DEFAULT 'Idea',
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS maintenance (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      date DATE NOT NULL,
      mileage INTEGER,
      oil_type TEXT,
      oil_filter TEXT,
      parts_used TEXT,
      cost_pence INTEGER,
      garage TEXT,
      notes TEXT,
      next_due_date DATE,
      next_due_mileage INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_maintenance_car_id ON maintenance(car_id);
    -- Reminders (owner only, never shared): MOT / Tax / Service /
    -- Other, each with a due date, optional mileage and note, and a
    -- done flag. MOT and tax dates pulled in from a DVLA lookup are
    -- stored on the car itself (mot_expiry_date / tax_due_date) and
    -- shown as reminders automatically -- they are not separate rows
    -- in this table, so a lookup can never duplicate them. The next
    -- service due date from Maintenance is likewise surfaced
    -- automatically, not copied into this table.
    CREATE TABLE IF NOT EXISTS reminders (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('MOT', 'Tax', 'Service', 'Other')),
      due_date DATE NOT NULL,
      mileage INTEGER,
      note TEXT,
      done BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_reminders_car_id ON reminders(car_id);
    CREATE TABLE IF NOT EXISTS follows (
      id SERIAL PRIMARY KEY,
      follower_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (follower_user_id, car_id)
    );
    CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_user_id);
    CREATE INDEX IF NOT EXISTS idx_follows_car ON follows(car_id);
    CREATE TABLE IF NOT EXISTS car_photos (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data BYTEA NOT NULL,
      caption TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_car_photos_car_id ON car_photos(car_id);
    CREATE TABLE IF NOT EXISTS groups (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS group_members (
      id SERIAL PRIMARY KEY,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (group_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON group_members(group_id);
    CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON group_members(user_id);
    CREATE TABLE IF NOT EXISTS group_meets (
      id SERIAL PRIMARY KEY,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      meet_at TIMESTAMPTZ NOT NULL,
      location TEXT NOT NULL,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_group_meets_group_id ON group_meets(group_id);
    CREATE TABLE IF NOT EXISTS meet_rsvps (
      id SERIAL PRIMARY KEY,
      meet_id INTEGER NOT NULL REFERENCES group_meets(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('going', 'maybe', 'cant')),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (meet_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_meet_rsvps_meet_id ON meet_rsvps(meet_id);
    CREATE TABLE IF NOT EXISTS group_announcements (
      id SERIAL PRIMARY KEY,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_group_announcements_group_id ON group_announcements(group_id);
    CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_comments_car_id ON comments(car_id);
    CREATE TABLE IF NOT EXISTS photo_spots (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      car_id INTEGER REFERENCES cars(id) ON DELETE SET NULL,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data BYTEA NOT NULL,
      caption TEXT,
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_photo_spots_created_at ON photo_spots(created_at);
    CREATE TABLE IF NOT EXISTS parts (
      id SERIAL PRIMARY KEY,
      car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT,
      price_pence INTEGER,
      seller TEXT,
      order_ref TEXT,
      tracking_ref TEXT,
      status TEXT NOT NULL DEFAULT 'watching',
      date_ordered DATE,
      date_delivered DATE,
      date_fitted DATE,
      notes TEXT,
      plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  // Migrations for databases created by v1 (shared garage, no users):
  // add ownership + sharing columns to cars. Existing rows keep
  // user_id NULL, which means they belong to nobody and are never
  // listed for any user — they are invisible, not leaked.
  await pool.query(`
    ALTER TABLE photo_spots ALTER COLUMN lat DROP NOT NULL;
    ALTER TABLE photo_spots ALTER COLUMN lng DROP NOT NULL;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS trim TEXT;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS mot_expiry_date DATE;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS tax_due_date DATE;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS engine_type TEXT;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS induction TEXT;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS power_ps INTEGER;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE;
    ALTER TABLE cars ADD COLUMN IF NOT EXISTS shared BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '{}'::jsonb;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower
      ON users (lower(username)) WHERE username IS NOT NULL;
    ALTER TABLE visits ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_visits_user_id ON visits(user_id);
    CREATE INDEX IF NOT EXISTS idx_cars_user_id ON cars(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_parts_car_id ON parts(car_id);
    CREATE INDEX IF NOT EXISTS idx_plans_car_id ON plans(car_id);
  `);
}

// ---- Helpers ------------------------------------------------------------
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const toIntOrNull = (v) => (v === '' || v === null || v === undefined ? null : parseInt(v, 10));
const toStrOrNull = (v) => (v === '' || v === null || v === undefined ? null : String(v).trim());
const today = () => new Date().toISOString().slice(0, 10);
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Full engine label: engine size + fuel, with the forced-induction
// type inserted before the fuel where it applies, e.g. "1.6 Petrol"
// + "Turbo" -> "1.6 Turbo Petrol". Naturally aspirated adds nothing
// (it is the default), an engine that already says Turbo /
// Supercharged is left alone so it is never doubled, and Electric
// cars have no induction type to add.
function fullEngineType(engineType, induction) {
  const engine = String(engineType || '').trim();
  if (!engine) return null;
  const ind = String(induction || '').trim();
  if (!ind || ind === 'Naturally aspirated') return engine;
  if (/turbo|supercharg/i.test(engine)) return engine;
  if (/^electric/i.test(engine)) return engine;
  const words = engine.split(/\s+/);
  if (words.length < 2) return engine + ' ' + ind;
  const fuel = words.pop();
  return [...words, ind, fuel].join(' ');
}

// Power label, e.g. 350 -> "350 PS". Only ever from the PS the user
// entered for their car — no PS value is ever invented for an engine.
function powerLabel(ps) {
  const n = Number(ps);
  return Number.isFinite(n) && n > 0 ? `${Math.trunc(n)} PS` : null;
}

// Parses the PS field: empty -> null (not set), a whole number 1–2000
// -> that number, anything else -> undefined (invalid, rejected).
function parsePowerPs(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = parseInt(v, 10);
  if (!Number.isFinite(n) || n < 1 || n > 2000) return undefined;
  return n;
}

const PART_STATUSES = ['watching', 'wanted', 'ordered', 'delivered', 'fitted'];
const PLAN_STATUSES = ['Idea', 'Researching', 'Ready to buy', 'In progress', 'Done'];
// Public usernames: 3–20 chars, letters, digits and underscores only,
// stored lowercase so uniqueness is case-insensitive. Returns the
// normalised username, null for an empty value, or undefined when
// the value is present but invalid. An empty value never clears a
// username — see PATCH /api/auth/profile, which rejects clearing
// (or changing) a username once one is set.
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
function parseUsername(v) {
  if (v === '' || v === null || v === undefined) return null;
  const clean = String(v).trim().toLowerCase();
  if (!USERNAME_RE.test(clean)) return undefined;
  return clean;
}
async function usernameTaken(username, exceptUserId) {
  const { rows } = await pool.query(
    'SELECT id FROM users WHERE lower(username) = $1 AND id <> $2',
    [username, exceptUserId || -1]);
  return !!rows[0];
}

// ---- Social links (My Profile) ------------------------------------------
// A user's public social links, stored as JSONB on users.social_links:
// { instagram: "https://www.instagram.com/name", youtube: "...", ... }.
// Only links the user set are stored; an empty value removes a link.
// The server normalises every link to a safe https URL and rejects
// anything else, so the frontend can render a stored link as a plain
// <a href> without re-validating: no javascript:/data:/non-http(s)
// scheme can ever be stored.
const SOCIAL_PLATFORMS = {
  instagram: { label: 'Instagram', domains: ['instagram.com', 'www.instagram.com'], handleBase: 'https://www.instagram.com/' },
  tiktok: { label: 'TikTok', domains: ['tiktok.com', 'www.tiktok.com'], handleBase: 'https://www.tiktok.com/@' },
  youtube: { label: 'YouTube', domains: ['youtube.com', 'www.youtube.com', 'youtu.be'], handleBase: 'https://www.youtube.com/@' },
  facebook: { label: 'Facebook', domains: ['facebook.com', 'www.facebook.com'], handleBase: 'https://www.facebook.com/' },
  x: { label: 'X (Twitter)', domains: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'], handleBase: 'https://x.com/' },
  website: { label: 'Website', domains: null, handleBase: null },
};
const SOCIAL_ORDER = Object.keys(SOCIAL_PLATFORMS);
const SOCIAL_HANDLE_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,59}$/;
const MAX_SOCIAL_RAW = 500;

// Normalise one raw social-link value to a safe https URL for that
// platform. Accepts a handle ("@name"), a bare domain
// ("instagram.com/name") or a full http(s) URL. Returns the
// normalised URL, null for an empty value (remove the link), or
// undefined when the value is invalid.
function normalizeSocialLink(platform, raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return undefined;
  const value = raw.trim();
  if (!value) return null;
  if (value.length > MAX_SOCIAL_RAW) return undefined;
  if (/[\s\x00-\x1f\x7f]/.test(value)) return undefined;
  const cfg = SOCIAL_PLATFORMS[platform];
  if (!cfg) return undefined;
  // A scheme that is not http(s) — javascript:, data:, ftp:, … — is
  // rejected outright, never stored.
  const schemeMatch = value.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
  if (schemeMatch && !/^https?$/i.test(schemeMatch[1])) return undefined;
  // Handle: "@name" (platforms only — a website has no handle).
  if (value.startsWith('@')) {
    if (!cfg.handleBase) return undefined;
    const handle = value.slice(1);
    if (!SOCIAL_HANDLE_RE.test(handle)) return undefined;
    return cfg.handleBase + handle;
  }
  // Full URL or bare domain — a bare domain gets https:// prepended.
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
  } catch (e) {
    return undefined;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
  if (url.username || url.password) return undefined;
  const host = url.hostname.toLowerCase();
  if (!host) return undefined;
  if (cfg.domains) {
    // A platform link must point at that platform, and at a profile
    // path — a bare instagram.com is not a profile link.
    if (!cfg.domains.includes(host)) return undefined;
    if (!url.pathname || url.pathname === '/') return undefined;
  } else {
    // A website can point anywhere, but it needs a real host.
    if (!host.includes('.')) return undefined;
  }
  url.protocol = 'https:';
  const normalised = url.href;
  if (normalised.length > 2048) return undefined;
  return normalised;
}

// Validates a whole { platform: value, ... } object from the client.
// Returns { ok: true, changes } where each provided platform maps
// to its normalised URL, or null when the value was empty (remove
// that link) — or { ok: false, error } for the first bad value.
// Unknown platforms and non-object values are rejected. Platforms
// the client does not mention are not in `changes` at all, so a
// partial update merges into the links already stored instead of
// wiping them.
function parseSocialLinks(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Social links must be an object, e.g. { "instagram": "@name" }.' };
  }
  const changes = {};
  for (const [platform, raw] of Object.entries(value)) {
    const cfg = SOCIAL_PLATFORMS[platform];
    if (!cfg) return { ok: false, error: `Unknown social platform: ${platform}.` };
    const normalised = normalizeSocialLink(platform, raw);
    if (normalised === undefined) {
      const hint = cfg.domains
        ? `use @username, ${cfg.domains[0]}/username or a full https link`
        : 'use a full https address, e.g. https://example.com';
      return { ok: false, error: `That ${cfg.label} link doesn’t look right — ${hint}.` };
    }
    changes[platform] = normalised;
  }
  return { ok: true, changes };
}

// Defence in depth for links read back from the database: only
// platform keys with a plain https URL are ever returned, so a
// hand-edited row can never smuggle a javascript: link (or an
// unknown platform) into a response.
function cleanStoredSocials(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [platform, url] of Object.entries(raw)) {
    if (SOCIAL_PLATFORMS[platform] && typeof url === 'string'
      && url.startsWith('https://') && url.length <= 2048) out[platform] = url;
  }
  return out;
}
// Public display name for a user: @username when set, otherwise the
// email. Only ever used where the viewer is allowed to see it —
// share views and Following lists show @username only (never email).
function displayName(user) {
  if (!user) return null;
  return user.username ? '@' + user.username : user.email;
}
const MAINTENANCE_TYPES = ['Oil change', 'Interim service', 'Full service', 'MOT', 'Brake service', 'Coolant', 'Other'];
// Common oil grades — the frontend offers these plus an "Other" box for
// anything else; the server stores whatever text was sent.
const OIL_GRADES = ['0W-20', '0W-30', '0W-40', '5W-20', '5W-30', '5W-40', '10W-30', '10W-40', '15W-40'];
const SESSION_DAYS = 30;
// A short (not remembered) session: the browser cookie has no long
// expiry, so it ends when the browser/tab is closed, and the
// server-side session expires after this many hours at most, so a
// stolen token does not linger.
const SHORT_SESSION_HOURS = 24;

// ---- Sessions / cookies ---------------------------------------------------
// Cookie value is "<sessionId>.<rawToken>"; only the sha256 of the raw
// token is stored, so a stolen database does not hand out live sessions.
function parseSessionCookie(req) {
  const header = req.headers.cookie || '';
  const m = header.match(/(?:^|;\s*)cm_session=([^;]+)/);
  if (!m) return null;
  const parts = decodeURIComponent(m[1]).split('.');
  if (parts.length !== 2) return null;
  return { sessionId: parts[0], token: parts[1] };
}

// remember = true (default): a 30-day session, kept in a cookie
// with a 30-day Max-Age ("Keep me logged in"). remember = false: a
// short session — the cookie has no Max-Age, so it is a session
// cookie that ends when the browser/tab is closed, and the
// server-side row expires after SHORT_SESSION_HOURS. Either way the
// cookie is httpOnly, Secure on https, SameSite=Lax, and the
// session check (loadSession) only ever honours the stored
// expires_at, so sessions issued before this option existed keep
// working until their stored expiry.
function setSessionCookie(res, req, sessionId, token, remember = true) {
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const value = `${sessionId}.${token}`;
  const attrs = [
    `cm_session=${encodeURIComponent(value)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
  ];
  if (remember) attrs.push(`Max-Age=${SESSION_DAYS * 24 * 3600}`);
  if (secure) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'cm_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
}

async function createSession(res, req, userId, remember = true) {
  const token = crypto.randomBytes(32).toString('hex');
  const amount = remember ? SESSION_DAYS : SHORT_SESSION_HOURS;
  const unit = remember ? 'days' : 'hours';
  const { rows } = await pool.query(
    `INSERT INTO sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 || ' ' || $4)::interval) RETURNING id`,
    [userId, sha256(token), String(amount), unit]
  );
  setSessionCookie(res, req, rows[0].id, token, remember);
}

// Attaches req.user when a valid, unexpired session cookie is present.
// Does not reject on its own — use requireAuth for protected routes.
async function loadSession(req, res, next) {
  req.user = null;
  const parsed = parseSessionCookie(req);
  if (parsed && pool) {
    try {
      const { rows } = await pool.query(
        `SELECT s.user_id, u.id, u.email, u.username, u.social_links, u.is_admin FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.id = $1 AND s.token_hash = $2 AND s.expires_at > NOW()`,
        [parsed.sessionId, sha256(parsed.token)]
      );
      if (rows[0]) req.user = { id: rows[0].id, email: rows[0].email, username: rows[0].username || null, socials: cleanStoredSocials(rows[0].social_links), is_admin: !!rows[0].is_admin };
    } catch (e) {
      console.error('Session lookup failed:', e.message);
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to continue.' });
  next();
}

// Admin = the is_admin flag on the user, OR the user whose email matches
// the ADMIN_EMAIL env var (so an admin can be named without touching
// the database, even for an account created before the flag existed).
function isAdminUser(user) {
  if (!user) return false;
  if (user.is_admin) return true;
  return !!ADMIN_EMAIL && String(user.email || '').toLowerCase() === ADMIN_EMAIL;
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to continue.' });
  if (!isAdminUser(req.user)) return res.status(403).json({ error: 'Admin access only.' });
  next();
}

// Ownership helpers — every check is scoped by the signed-in user's id.
async function ownCar(userId, carId) {
  const { rows } = await pool.query(
    'SELECT * FROM cars WHERE id = $1 AND user_id = $2', [carId, userId]);
  return rows[0] || null;
}
// Returns the car a part/plan belongs to, only if the user owns that car.
async function ownCarForPart(userId, partId) {
  const { rows } = await pool.query(
    `SELECT c.* FROM parts p JOIN cars c ON c.id = p.car_id
     WHERE p.id = $1 AND c.user_id = $2`, [partId, userId]);
  return rows[0] || null;
}
async function ownCarForPlan(userId, planId) {
  const { rows } = await pool.query(
    `SELECT c.* FROM plans p JOIN cars c ON c.id = p.car_id
     WHERE p.id = $1 AND c.user_id = $2`, [planId, userId]);
  return rows[0] || null;
}
// Returns the car a maintenance record belongs to, only if the user
// owns that car.
async function ownCarForMaintenance(userId, maintenanceId) {
  const { rows } = await pool.query(
    `SELECT c.* FROM maintenance m JOIN cars c ON c.id = m.car_id
     WHERE m.id = $1 AND c.user_id = $2`, [maintenanceId, userId]);
  return rows[0] || null;
}
// Returns the car a photo belongs to, only if the user owns that car.
async function ownCarForPhoto(userId, photoId) {
  const { rows } = await pool.query(
    `SELECT c.* FROM car_photos p JOIN cars c ON c.id = p.car_id
     WHERE p.id = $1 AND c.user_id = $2`, [photoId, userId]);
  return rows[0] || null;
}

// ---- Photos: type/size validation ---------------------------------------
// Photos are JPEG, PNG or WebP only, max 5 MB, max 10 per car. The
// type is detected from the file's magic bytes — never from the
// filename, extension or a client-supplied content type — so a
// renamed executable or script cannot be smuggled in as a photo.
const MAX_PHOTOS_PER_CAR = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
function detectImageType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}
// Public photo metadata — never includes the binary data or the
// owner's email / user_id. The binary is only served by
// GET /api/photos/:id, which checks access first.
function photoMeta(row) {
  return {
    id: row.id,
    car_id: row.car_id,
    filename: row.filename,
    content_type: row.content_type,
    caption: row.caption || null,
    created_at: row.created_at,
    url: '/api/photos/' + row.id,
  };
}
const COVER_PHOTO_SQL = `(SELECT id FROM car_photos WHERE car_id = c.id ORDER BY created_at ASC, id ASC LIMIT 1) AS cover_photo_id`;

// Maintenance field validation. parseMileage / parseCost return null
// for an empty value, the number when valid, and undefined when the
// value is present but invalid (so the endpoint can reject it).
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (v) => typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(v));
function parseMileage(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = parseInt(v, 10);
  if (!Number.isFinite(n) || n < 0 || n > 2000000) return undefined;
  return n;
}
function parseCostPence(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = parseInt(v, 10);
  if (!Number.isFinite(n) || n < 0 || n > 100000000) return undefined;
  return n;
}

// ---- Health -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: !!pool, signedIn: !!req.user });
});

// ---- Wheelbase Alloys finder (signed-in users only) ----------------------
// Wheelbase's search page is an Angular app: the real listings come from
// its own JSON API, POST https://www.wheelbasealloys.com/API/bz with
// {c:"Search", m:"getWheels", criteria:"<keyword>"}. That search matches
// wheel brand / model keywords (e.g. "Bola", "Japan Racing", "BBS") —
// a car name on its own ("Ford Fiesta alloy wheels") returns nothing,
// because Wheelbase finds wheels by vehicle fitment, not by car name.
// So this endpoint tries the query as-is, then any known wheel-brand
// keyword found in it. Only listings Wheelbase actually returns are
// shown, with the price only as Wheelbase states it (PriceIncVat — the
// price for a set of 4 wheels, as shown on Wheelbase product pages).
// If Wheelbase cannot be reached, returns no results, or its API
// changes shape, the endpoint returns listings: [] with an error /
// message and the frontend falls back to the Wheelbase search link.
// Nothing is ever invented here. Results are cached in memory for
// 10 minutes per query so repeat searches are fast and do not hammer
// Wheelbase.
const WHEELBASE_API = 'https://www.wheelbasealloys.com/API/bz';
const WHEELBASE_BASE = 'https://www.wheelbasealloys.com';
// Wheelbase product pictures, verified live 3 Dec 2026: Wheelbase's
// own product pages serve their main image from
// https://cdn4.wheelbasealloys.com/product-images/<filename>, where
// <filename> is the ImageMedium / primaryImage filename the API
// returns (e.g. "product-797973_733.jpg" — HEAD on that URL returns
// 200 image/jpeg; checked 12/12 for a Fiesta 17" fitment list and
// 12/12 for a "Bola wheels" search). The search API also returns a
// full supplier photo URL in attributes.wheelPhoto1 (also 12/12
// HEAD 200), kept as a fallback when Wheelbase gives no filename.
// A wheel with neither gets image_url null — never guess a URL.
const WHEELBASE_CDN = 'https://cdn4.wheelbasealloys.com/product-images/';
const WHEELBASE_PAGE_SIZE = 12; // wheels shown per page, see below.
function wheelbaseImageUrl(p) {
  const file = (typeof p.ImageMedium === 'string' && p.ImageMedium.trim())
    || (typeof p.primaryImage === 'string' && p.primaryImage.trim()) || '';
  if (file) {
    if (/^https?:\/\//i.test(file)) return file;
    if (!file.includes('/')) return WHEELBASE_CDN + encodeURIComponent(file);
  }
  const photo = p.attributes && typeof p.attributes.wheelPhoto1 === 'string' ? p.attributes.wheelPhoto1.trim() : '';
  if (/^https?:\/\//i.test(photo)) return photo;
  return null;
}
function parsePage(req) {
  const p = Number(req.query.page);
  return Number.isFinite(p) && p >= 1 ? Math.min(Math.floor(p), 1000) : 1;
}
// Slice a full Wheelbase listing array into one page. The server
// fetches (and caches) the full list once per query, then pages
// through it — so "Load more" never re-fetches from Wheelbase and
// never repeats a wheel already shown.
function paginateListings(listings, page) {
  const start = (page - 1) * WHEELBASE_PAGE_SIZE;
  return {
    listings: listings.slice(start, start + WHEELBASE_PAGE_SIZE),
    page,
    page_size: WHEELBASE_PAGE_SIZE,
    has_more: start + WHEELBASE_PAGE_SIZE < listings.length,
    total: listings.length,
  };
}
const WHEELBASE_BRANDS = [
  'Bola', 'Japan Racing', 'BBS', 'OZ', 'MSW', 'Rotiform', 'Sparco',
  'Enkei', 'Rays', 'Work', '3SDM', 'Rota', 'Wolfrace', 'Calibre',
  'Romac', 'Lenso', 'Dotz', 'Alutec', 'Dezent', 'Rial', 'ATS',
  'Borbet', 'Fondmetal', 'Fox', 'Inovit', 'Axe', 'BK Racing',
  'Keskin', 'Momo', 'OZ Racing', 'Team Dynamics',
];
const wheelbaseCache = new Map(); // query -> { at, result }

async function fetchWheelbase(criteria) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(WHEELBASE_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Car Mods finder; +https://github.com/reecelew2003/car-mods)',
        Accept: 'application/json',
      },
      body: JSON.stringify({ c: 'Search', m: 'getWheels', criteria }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Wheelbase returned HTTP ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.Products)) throw new Error('Wheelbase returned an unexpected response');
    return data.Products;
  } finally {
    clearTimeout(timeout);
  }
}

function mapWheelbaseProduct(p) {
  const attrs = p.attributes || {};
  const price = p.PriceIncVat != null ? Number(p.PriceIncVat) : null;
  const permalink = p.Permalink ? String(p.Permalink) : null;
  const name = p.ProductName || p.Name || [attrs.wheelBrand, attrs.wheelModel].filter(Boolean).join(' ');
  if (!name) return null;
  return {
    name,
    detail: attrs.description || '',
    brand: attrs.wheelBrand || '',
    model: attrs.wheelModel || '',
    colour: attrs.wheelColour || '',
    size_inch: attrs.wheelSize != null ? Number(attrs.wheelSize) : null,
    width: attrs.wheelWidth || '',
    price_pence: price != null && Number.isFinite(price) ? Math.round(price * 100) : null,
    price_label: price != null && Number.isFinite(price) ? '£' + price.toFixed(2).replace(/\.00$/, '') + ' · set of 4' : null,
    url: permalink ? `${WHEELBASE_BASE}/alloy-wheels/${permalink}` : `${WHEELBASE_BASE}/search?q=${encodeURIComponent(name)}`,
    image_url: wheelbaseImageUrl(p),
    seller: 'Wheelbase Alloys',
  };
}

app.get('/api/finder/wheelbase', requireAuth, asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 200);
  if (!q) return res.status(400).json({ error: 'Add a search term first.' });
  const page = parsePage(req);
  const cacheKey = q.toLowerCase();
  const cached = wheelbaseCache.get(cacheKey);
  // Cached value holds the FULL listing array (see below); each page
  // is sliced from it, so paging never re-fetches from Wheelbase.
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    if (cached.result.listings) return res.json({ ...cached.result, ...paginateListings(cached.result.listings, page), cached: true });
    return res.json({ ...cached.result, cached: true });
  }
  const searched = [];
  let products = [];
  try {
    searched.push(q);
    products = await fetchWheelbase(q);
    if (!products.length) {
      // Wheelbase keyword search matches wheel brands/models, not car
      // names — retry with any known brand mentioned in the query.
      const lower = q.toLowerCase();
      const brands = WHEELBASE_BRANDS.filter((b) => lower.includes(b.toLowerCase()));
      for (const brand of brands) {
        if (brand.toLowerCase() === q.toLowerCase()) break;
        searched.push(brand);
        products = await fetchWheelbase(brand);
        if (products.length) break;
      }
    }
  } catch (e) {
    console.error('Wheelbase fetch failed:', e.message);
    const result = {
      listings: [], total: 0, searched_terms: searched,
      error: 'Wheelbase could not be reached just now — use the Wheelbase search link above instead.',
      fallback_url: `${WHEELBASE_BASE}/search?q=${encodeURIComponent(q)}`,
      suggestions: WHEELBASE_BRANDS.slice(0, 8),
    };
    wheelbaseCache.set(cacheKey, { at: Date.now(), result });
    if (wheelbaseCache.size > 50) wheelbaseCache.delete(wheelbaseCache.keys().next().value);
    return res.json(result);
  }
  const seen = new Set();
  const listings = [];
  for (const p of products) {
    const item = mapWheelbaseProduct(p);
    if (!item || seen.has(item.url)) continue;
    seen.add(item.url);
    listings.push(item);
  }
  const result = {
    listings, // full list — paginated per request below, not here.
    searched_terms: searched,
    message: listings.length ? null
      : 'No Wheelbase alloys matched that search. Wheelbase search works by wheel brand or model — try a brand like Bola, Japan Racing or BBS, or use the Wheelbase fitment guide link.',
    fallback_url: `${WHEELBASE_BASE}/search?q=${encodeURIComponent(q)}`,
    suggestions: WHEELBASE_BRANDS.slice(0, 8),
  };
  wheelbaseCache.set(cacheKey, { at: Date.now(), result });
  if (wheelbaseCache.size > 50) wheelbaseCache.delete(wheelbaseCache.keys().next().value);
  res.json({ ...result, ...paginateListings(listings, page) });
}));

// ---- Wheelbase fitment by vehicle (PCD) ---------------------------------
// How Wheelbase determines fitment (verified against the live site,
// 1 Dec 2026): its fitment guide is a vehicle selector — make -> model
// -> variant (year range, e.g. "2008 to 2017 (Mk7)") -> wheel size —
// driven by its own JSON API, POST https://www.wheelbasealloys.com/API/bz:
//   {c:"WheelSelector", m:"getModelsForManufacturer", Maker:{ID, ...}}
//   {c:"WheelSelector", m:"getVariantsForModel", Model:{ID, ...}}
//   {c:"WheelSelector", m:"getSizesForVariant", Variant:{ID, ...}}
//   {c:"SelectorSearch", m:"getProducts", sizeId, variantId, ...}
// getProducts returns only wheels Wheelbase has fitment-checked for
// that exact vehicle variant + size (PCD, offset and bore included in
// its checking). The PCD itself is not in that response — it comes from
// Wheelbase's own fitment data embedded in a returned wheel's product
// page: "fitment":{"pcd":"4x108","minOffset":30,"maxOffset":43,...}.
// Verified live: a 2008-2017 Ford Fiesta (Mk7) gives PCD 4x108, offset
// 30-43mm; a 2013-2019 Volkswagen Golf (Mk7) gives PCD 5x112, offset
// 38-54mm. So this endpoint resolves the user's car to a Wheelbase
// variant, fetches its fitment-checked wheels, and reads the PCD from
// Wheelbase's own fitment data for one of those wheels. If any step
// fails — make/model/variant not listed, no year on the car, Wheelbase
// unreachable — the endpoint says so instead of guessing a PCD.
// Results are cached in memory for 10 minutes per car + size.
const WHEELBASE_FITMENT_GUIDE = 'https://www.wheelbasealloys.com/alloy-wheels/fitment-guide';
const fitmentCache = new Map(); // "carId:size" -> { at, result }
let wheelbaseMakesCache = null; // { at, makes }

async function wbApi(payload, timeoutMs = 10000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(WHEELBASE_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Car Mods finder; +https://github.com/reecelew2003/car-mods)',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Wheelbase returned HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function getWheelbaseMakes() {
  if (wheelbaseMakesCache && Date.now() - wheelbaseMakesCache.at < 24 * 3600 * 1000) {
    return wheelbaseMakesCache.makes;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(WHEELBASE_FITMENT_GUIDE, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Car Mods finder)' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Wheelbase fitment guide returned HTTP ' + res.status);
    const html = await res.text();
    const m = html.match(/var vM =(\[.*?\]);/s);
    if (!m) throw new Error('Could not read the make list from Wheelbase');
    const makes = JSON.parse(m[1]);
    wheelbaseMakesCache = { at: Date.now(), makes };
    return makes;
  } finally {
    clearTimeout(timeout);
  }
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const MAKE_ALIASES = { vw: 'volkswagen', merc: 'mercedes-benz', mercedes: 'mercedes-benz' };

function pickWheelbaseModel(models, carModel, trim) {
  const carNorm = norm(carModel);
  const carTokens = carNorm.split(' ');
  const scored = models.map((m) => {
    const mn = norm(m.Model);
    let score = 0;
    if (mn === carNorm) score = 100;
    else if (mn === carTokens[0]) score = 80;
    else if (carNorm.startsWith(mn + ' ')) score = 70;
    else if (carNorm.includes(' ' + mn) || carNorm.endsWith(' ' + mn)) score = 60;
    else if (mn.startsWith(carTokens[0] + ' ')) score = 50;
    // A trim/model like "Fiesta ST" lives as its own Wheelbase model —
    // prefer it when the car's model or trim says ST.
    if (/\bst\b/.test(carNorm + ' ' + norm(trim)) && mn.endsWith(' st')) score += 25;
    return { model: m, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  return scored.length ? scored[0].model : null;
}

function parseVariantYears(variantStr) {
  const m = String(variantStr || '').match(/(\d{4})\s*to\s*(\d{4})/);
  return m ? { start: Number(m[1]), end: Number(m[2]) } : null;
}

async function resolveWheelbaseVehicle(car) {
  const makes = await getWheelbaseMakes();
  const wanted = MAKE_ALIASES[norm(car.make)] || norm(car.make);
  const maker = makes.find((m) => norm(m.Manufacturer) === wanted)
    || makes.find((m) => norm(m.Manufacturer).startsWith(wanted) || wanted.startsWith(norm(m.Manufacturer)));
  if (!maker) return { error: `Wheelbase doesn’t list the make "${car.make}" in its fitment guide, so the PCD can't be determined from Wheelbase for this car. Use the Wheelbase fitment-guide link to check it there.` };
  const { Models } = await wbApi({ Maker: maker, c: 'WheelSelector', m: 'getModelsForManufacturer' });
  if (!Array.isArray(Models)) throw new Error('Wheelbase returned an unexpected response');
  const model = pickWheelbaseModel(Models, car.model, car.trim);
  if (!model) return { error: `Wheelbase doesn’t list the model "${car.model}" for ${maker.Manufacturer} in its fitment guide, so the PCD can't be determined from Wheelbase for this car. Use the Wheelbase fitment-guide link to check it there.` };
  if (!car.year) return { error: 'Add the year to this car first — Wheelbase picks the variant (and its PCD) by year range.' };
  const { Variants } = await wbApi({ Model: model, c: 'WheelSelector', m: 'getVariantsForModel' });
  if (!Array.isArray(Variants)) throw new Error('Wheelbase returned an unexpected response');
  const variant = Variants.find((v) => {
    const y = parseVariantYears(v.Variant);
    return y && car.year >= y.start && car.year <= y.end;
  });
  if (!variant) return { error: `Wheelbase doesn’t list a variant of the ${maker.Manufacturer} ${model.Model} covering ${car.year}, so the PCD can't be determined from Wheelbase for this car. Use the Wheelbase fitment-guide link to check it there.` };
  const { Sizes } = await wbApi({ Variant: variant, c: 'WheelSelector', m: 'getSizesForVariant' });
  return { maker, model, variant, sizes: Array.isArray(Sizes) ? Sizes : [] };
}

function mapFitmentProduct(p) {
  const price = p.PriceIncVat != null ? Number(p.PriceIncVat) : null;
  const name = p.Name || [p.brand && p.brand.name, p.attributes && p.attributes.wheelModel].filter(Boolean).join(' ');
  if (!name || !p.Permalink) return null;
  const detail = [p.attributes && p.attributes.wheelModel, p.attributes && p.attributes.wheelColour].filter(Boolean).join(' · ');
  return {
    name,
    detail,
    brand: (p.brand && p.brand.name) || '',
    model: (p.attributes && p.attributes.wheelModel) || '',
    colour: (p.attributes && p.attributes.wheelColour) || '',
    size_inch: null,
    price_pence: price != null && Number.isFinite(price) ? Math.round(price * 100) : null,
    price_label: price != null && Number.isFinite(price) ? '£' + price.toFixed(2).replace(/\.00$/, '') + ' · set of 4' : null,
    url: `${WHEELBASE_BASE}/alloy-wheels/${p.Permalink}`,
    image_url: wheelbaseImageUrl(p), // ImageMedium filename -> Wheelbase CDN (see above).
    seller: 'Wheelbase Alloys',
  };
}

// Reads the PCD (and offset range) from Wheelbase's own fitment data
// embedded in a wheel's product page. Tries up to 3 listings; returns
// null when the data cannot be read — the caller then shows the
// fitment-checked wheels without stating a PCD.
async function readPcdFromProductPage(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Car Mods finder)' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/"fitment":\{"id":\d+,"width":[\d.]+,"diameter":[\d.]+,"pcd":"([^"]+)","minOffset":(\d+),"maxOffset":(\d+)/);
    if (!m) return null;
    return { pcd: m[1], offset_min: Number(m[2]), offset_max: Number(m[3]) };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/finder/wheelbase-fitment', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = Number(req.query.carId);
  if (!carId) return res.status(400).json({ error: 'Pick a car from your garage first.' });
  const car = await ownCar(req.user.id, carId);
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  const wantedSize = req.query.size ? Number(req.query.size) : null;
  const page = parsePage(req);
  const cacheKey = carId + ':' + (wantedSize || 'auto');
  const cached = fitmentCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    // Cached value holds the FULL listing array; slice one page from it.
    if (Array.isArray(cached.result.listings)) return res.json({ ...cached.result, ...paginateListings(cached.result.listings, page), cached: true });
    return res.json({ ...cached.result, cached: true });
  }
  let resolved;
  try {
    resolved = await resolveWheelbaseVehicle(car);
  } catch (e) {
    console.error('Wheelbase fitment lookup failed:', e.message);
    const result = {
      car, vehicle: null, pcd: null, offset_min: null, offset_max: null,
      sizes: [], size_inch: null, listings: [], total: 0,
      wheelbase_url: WHEELBASE_FITMENT_GUIDE, fitment_url: WHEELBASE_FITMENT_GUIDE,
      error: 'Wheelbase could not be reached just now — use the Wheelbase fitment-guide link instead.',
    };
    fitmentCache.set(cacheKey, { at: Date.now(), result });
    return res.json(result);
  }
  if (resolved.error) {
    const result = {
      car, vehicle: null, pcd: null, offset_min: null, offset_max: null,
      sizes: [], size_inch: null, listings: [], total: 0,
      wheelbase_url: WHEELBASE_FITMENT_GUIDE, fitment_url: WHEELBASE_FITMENT_GUIDE,
      message: resolved.error,
    };
    fitmentCache.set(cacheKey, { at: Date.now(), result });
    return res.json(result);
  }
  const { maker, model, variant, sizes } = resolved;
  const sizeNums = sizes.map((s) => ({ id: s.ID, inch: parseInt(String(s.Size).replace(/[^0-9]/g, ''), 10), rewrite: s.Rewrite }));
  let chosen = null;
  if (wantedSize) chosen = sizeNums.find((s) => s.inch === wantedSize) || null;
  if (!chosen) chosen = sizeNums.find((s) => s.inch === 17) || sizeNums[Math.floor(sizeNums.length / 2)] || null;
  if (!chosen) {
    return res.json({
      car, vehicle: { make: maker.Manufacturer, model: model.Model, variant: variant.Variant, year: car.year },
      pcd: null, offset_min: null, offset_max: null, sizes: sizeNums, size_inch: null,
      listings: [], total: 0,
      wheelbase_url: `${WHEELBASE_BASE}/alloy-wheels/${maker.Rewrite}/${model.Rewrite}/${variant.Rewrite}`,
      fitment_url: WHEELBASE_FITMENT_GUIDE,
      message: 'Wheelbase lists this vehicle but no wheel sizes for it, so no fitment-checked wheels could be shown.',
    });
  }
  let products = [];
  try {
    const data = await wbApi({ c: 'SelectorSearch', m: 'getProducts', sizeId: chosen.id, variantId: variant.ID, displayIncompleteProducts: false, isSwamperSession: 0 });
    products = Array.isArray(data.products) ? data.products : [];
  } catch (e) {
    console.error('Wheelbase fitment products failed:', e.message);
    return res.json({
      car, vehicle: { make: maker.Manufacturer, model: model.Model, variant: variant.Variant, year: car.year },
      pcd: null, offset_min: null, offset_max: null, sizes: sizeNums, size_inch: chosen.inch,
      listings: [], total: 0,
      wheelbase_url: `${WHEELBASE_BASE}/alloy-wheels/${maker.Rewrite}/${model.Rewrite}/${variant.Rewrite}/${chosen.rewrite}`,
      fitment_url: WHEELBASE_FITMENT_GUIDE,
      error: 'Wheelbase could not be reached just now — use the Wheelbase fitment-guide link instead.',
    });
  }
  const seen = new Set();
  const listings = [];
  for (const p of products) {
    const item = mapFitmentProduct(p);
    if (!item || seen.has(item.url)) continue;
    seen.add(item.url);
    item.size_inch = chosen.inch;
    listings.push(item);
  }
  // PCD from Wheelbase's own fitment data on one of these wheels.
  let pcdInfo = null;
  for (const item of listings.slice(0, 3)) {
    pcdInfo = await readPcdFromProductPage(item.url);
    if (pcdInfo) break;
  }
  const result = {
    car,
    vehicle: { make: maker.Manufacturer, model: model.Model, variant: variant.Variant, year: car.year },
    pcd: pcdInfo ? pcdInfo.pcd : null,
    offset_min: pcdInfo ? pcdInfo.offset_min : null,
    offset_max: pcdInfo ? pcdInfo.offset_max : null,
    sizes: sizeNums,
    size_inch: chosen.inch,
    listings, // full list — paginated per request below, not here.
    total: listings.length,
    wheelbase_url: `${WHEELBASE_BASE}/alloy-wheels/${maker.Rewrite}/${model.Rewrite}/${variant.Rewrite}/${chosen.rewrite}`,
    fitment_url: WHEELBASE_FITMENT_GUIDE,
    message: pcdInfo ? null
      : (listings.length
        ? 'These wheels are fitment-checked by Wheelbase for this vehicle, but the PCD could not be read from Wheelbase just now — confirm it on the Wheelbase product page before ordering.'
        : 'Wheelbase lists this vehicle but returned no wheels in this size — try another size, or check the Wheelbase fitment guide.'),
  };
  fitmentCache.set(cacheKey, { at: Date.now(), result });
  if (fitmentCache.size > 50) fitmentCache.delete(fitmentCache.keys().next().value);
  res.json({ ...result, ...paginateListings(listings, page) });
}));

// ---- Similar cars for sale (eBay, Facebook Marketplace, AutoTrader) ----
// eBay, Facebook Marketplace and AutoTrader have no open public
// listings API for this, so this endpoint does NOT fetch or show
// listings — it builds real search URLs for each site from the car's
// own specs (make + model + trim where known, year ± 2 years where
// the year is known) and the frontend shows them as labelled
// link-outs, opening in a new tab. Prices, locations and individual
// cars come from the seller's own page; nothing here is a quoted
// listing and nothing is ever invented.
//
// URL patterns (verified 1 Dec 2026):
//   eBay UK cars: https://www.ebay.co.uk/sch/6001/i.html?_nkw=<query>
//     (category 6001 = Cars; a plain curl gets a 403 from eBay's bot
//     protection, but the link works in a real browser.)
//   Facebook Marketplace: https://www.facebook.com/marketplace/search/?query=<query>
//     (Facebook redirects anonymous requests to log in — the link
//     works for a signed-in Facebook user.)
//   AutoTrader: https://www.autotrader.co.uk/car-search?make=<Make>&model=<Model>
//     &year-from=<y>&year-to=<y> (verified: returns 200 for a real
//     make/model/year range; AutoTrader matches make/model
//     case-insensitively and ignores a model it does not recognise.)
app.get('/api/similar-cars', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = parseInt(req.query.carId, 10);
  if (!carId) return res.status(400).json({ error: 'Pick a car first.' });
  const car = await ownCar(req.user.id, carId);
  if (!car) return res.status(404).json({ error: 'Car not found.' });

  const make = (car.make || '').trim();
  const model = (car.model || '').trim();
  const trim = (car.trim || '').trim();
  const engineType = fullEngineType(car.engine_type, car.induction);
  const induction = (car.induction || '').trim();
  const powerPs = car.power_ps != null ? Number(car.power_ps) : null;
  const year = car.year ? Number(car.year) : null;
  if (!make || !model) {
    return res.json({
      car: { id: car.id, make, model, trim, engine_type: engineType, induction, power_ps: powerPs, year },
      query: null,
      links: [],
      message: 'Add a make and model to this car first — similar-car searches need both.',
    });
  }

  // Search text: make + model + trim + engine type + PS, e.g.
  // "Volkswagen Golf GTI 2.0 Turbo Petrol 350 PS" — so the searches are
  // filtered to this car's exact engine, not just its model. PS is
  // only included when the user entered it for this car.
  const queryParts = [make, model, trim, engineType, powerLabel(powerPs)].filter(Boolean);
  const query = queryParts.join(' ');
  // Year window: ±2 years around the car's year, when known.
  const yearFrom = year ? Math.max(1900, year - 2) : null;
  const yearTo = year ? year + 2 : null;
  const yearLabel = year ? `${yearFrom}–${yearTo}` : null;

  const links = [
    {
      site: 'eBay',
      label: 'eBay UK — Cars',
      url: 'https://www.ebay.co.uk/sch/6001/i.html?_nkw=' + encodeURIComponent(query),
      note: `Cars for sale on eBay UK matching "${query}"${yearLabel ? `, around ${yearLabel}` : ''}. Prices and locations are on eBay.`,
    },
    {
      site: 'Facebook Marketplace',
      label: 'Facebook Marketplace',
      url: 'https://www.facebook.com/marketplace/search/?query=' + encodeURIComponent(query),
      note: `Marketplace listings matching "${query}"${yearLabel ? `, around ${yearLabel}` : ''}. You need to be signed in to Facebook to browse them.`,
    },
    {
      site: 'AutoTrader',
      label: 'AutoTrader',
      url: 'https://www.autotrader.co.uk/car-search?make=' + encodeURIComponent(make) +
        '&model=' + encodeURIComponent(model) +
        (yearFrom ? `&year-from=${yearFrom}` : '') +
        (yearTo ? `&year-to=${yearTo}` : ''),
      note: `AutoTrader cars — ${make} ${model}${trim ? ' ' + trim : ''}${engineType ? ' ' + engineType : ''}${powerLabel(powerPs) ? ' ' + powerLabel(powerPs) : ''}${yearLabel ? `, ${yearFrom} to ${yearTo}` : ''}. AutoTrader's search URL has no engine filter, so check the engine on the listing — the eBay and Marketplace searches above do include it. Narrow it by price, mileage and postcode on AutoTrader.`,
    },
  ];

  res.json({
    car: { id: car.id, make, model, trim, engine_type: engineType, induction, power_ps: powerPs, year },
    query,
    year_from: yearFrom,
    year_to: yearTo,
    links,
    message: null,
  });
}));

// ---- Registration lookup (DVLA Vehicle Enquiry Service + DVSA MOT history) -
// Official UK sources. DVLA VES: POST https://driver-vehicle-licensing.api.gov.uk/
// vehicle-enquiry/v1/vehicles with header x-api-key, body
// {"registrationNumber": "<VRN>"}. A free key is issued from DVLA's
// developer portal (developer-portal.driver-vehicle-licensing.api.gov.uk)
// — set it as the DVLA_API_KEY env var (Railway: service Variables).
//
// What DVLA actually returns — and what it does NOT:
//   Returns: make, yearOfManufacture, colour, fuelType, engineCapacity,
//   taxStatus, motStatus, yearOfFirstRegistration, co2Emissions, ...
//   Does NOT return: model, trim/spec, or owner details.
//
// The model comes from a second, also free, official source — the DVSA
// MOT History API (documentation.history.mot.api.gov.uk). Its single-
// vehicle endpoint GET https://history.mot.api.gov.uk/v1/trade/vehicles/
// registration/{reg} returns make and model (e.g. "Fiesta") plus MOT
// test history. It needs its own credentials, emailed by DVSA after
// registering (free, review can take up to 5 working days): an API key,
// a client ID, a client secret and a tenant ID. The client credentials
// are exchanged for a short-lived access token via OAuth 2.0 client
// credentials flow at Microsoft Entra ID
// (https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token,
// scope https://tapi.dvsa.gov.uk/.default, token valid ~60 minutes —
// cached in memory and refreshed when it is about to expire), and
// every MOT request carries both "Authorization: Bearer <token>" and
// "X-API-Key: <api key>". Env vars: MOT_API_KEY, MOT_CLIENT_ID,
// MOT_CLIENT_SECRET, MOT_TENANT_ID. Quota is 500,000 requests a day;
// a key unused for 90 days is revoked, and client secrets expire
// after 2 years. The MOT record only exists for vehicles that have
// had an MOT (or a DVLA-sourced record) — a brand-new car with no MOT
// yet may return 404, which is treated as "no model found", not an
// error.
//
// Trim: no free source returns it. DVLA VES has no trim field and
// neither does the MOT History API (its vehicle record is make/model
// only). Paid aggregators do return a variant/derivative (e.g.
// DealerPricing's vehicle decode, pay-as-you-go from £0.16 per
// lookup), but that is not wired in — the trim always stays a manual
// dropdown pick, and nothing is ever guessed.
//
// How the two sources combine in GET /api/lookup/reg: DVLA is called
// first and is required — without a DVLA key, or a DVLA lookup that
// finds nothing, the endpoint says so. The MOT lookup is best-effort
// and runs second: if its credentials are not set, it returns no
// model, or it fails, the DVLA result is still returned exactly as
// before, with mot_model_status explaining why no model was filled in.
// The combined result is cached for 10 minutes per registration, so
// adding MOT credentials can take up to 10 minutes to show for a
// registration looked up just before they were set.
const DVLA_API_KEY = (process.env.DVLA_API_KEY || '').trim();
const DVLA_URL = process.env.DVLA_API_URL || 'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles';
const MOT_API_KEY = (process.env.MOT_API_KEY || '').trim();
const MOT_CLIENT_ID = (process.env.MOT_CLIENT_ID || '').trim();
const MOT_CLIENT_SECRET = (process.env.MOT_CLIENT_SECRET || '').trim();
const MOT_TENANT_ID = (process.env.MOT_TENANT_ID || '').trim();
// Test overrides (local development only, never set in production):
// MOT_TOKEN_URL / MOT_API_BASE_URL point the MOT flow at a local mock
// server so the flow can be tested without real DVSA credentials.
const MOT_TOKEN_URL = process.env.MOT_TOKEN_URL || null;
const MOT_API_BASE_URL = process.env.MOT_API_BASE_URL || 'https://history.mot.api.gov.uk';
const regLookupCache = new Map(); // normalised reg -> { at, result }
let motTokenCache = null; // { token, expiresAt } — in-memory only, never logged

function titleCaseWord(s) {
  return String(s || '').toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase());
}
// DVLA returns makes in capitals ("FORD", "MERCEDES-BENZ"). Normalise to
// the capitalisation the frontend dropdowns use, so a looked-up make
// lands on the right dropdown option instead of "Other".
function normaliseMake(make) {
  const upper = String(make || '').trim().toUpperCase();
  const known = {
    'AUDI': 'Audi', 'BMW': 'BMW', 'FORD': 'Ford', 'HONDA': 'Honda',
    'HYUNDAI': 'Hyundai', 'KIA': 'Kia', 'MERCEDES-BENZ': 'Mercedes-Benz',
    'MERCEDES': 'Mercedes-Benz', 'NISSAN': 'Nissan', 'PEUGEOT': 'Peugeot',
    'RENAULT': 'Renault', 'SEAT': 'Seat', 'SKODA': 'Skoda',
    'TOYOTA': 'Toyota', 'VAUXHALL': 'Vauxhall', 'VOLKSWAGEN': 'Volkswagen',
    'VOLVO': 'Volvo',
  };
  return known[upper] || titleCaseWord(upper);
}

// MOT History model: "FIESTA" / "3 SERIES" / "A-CLASS" -> "Fiesta" /
// "3 Series" / "A-Class". The frontend also matches models
// case-insensitively, so a capitalisation mismatch can never strand
// a model on "Other" by itself.
function normaliseModel(model) {
  return String(model || '').trim().replace(/\s+/g, ' ')
    .split(/([\s-])/).map((part) => {
      if (/^[\s-]$/.test(part) || !part) return part;
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }).join('');
}

// Exchanges the DVSA client credentials for an access token (OAuth 2.0
// client credentials flow). Tokens are cached in memory until a minute
// before they expire, so a lookup does not mint a fresh token every
// time. Returns the token string, or null when credentials are missing
// or the token endpoint refuses them (the caller treats that as
// "MOT unavailable" — it never fails the DVLA lookup).
async function getMotAccessToken() {
  if (!MOT_API_KEY || !MOT_CLIENT_ID || !MOT_CLIENT_SECRET || !MOT_TENANT_ID) return null;
  if (motTokenCache && motTokenCache.expiresAt > Date.now() + 60 * 1000) return motTokenCache.token;
  const tokenUrl = MOT_TOKEN_URL || `https://login.microsoftonline.com/${encodeURIComponent(MOT_TENANT_ID)}/oauth2/v2.0/token`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: MOT_CLIENT_ID,
        client_secret: MOT_CLIENT_SECRET,
        scope: 'https://tapi.dvsa.gov.uk/.default',
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error('MOT token request failed: HTTP ' + res.status);
      return null;
    }
    const data = await res.json();
    if (!data.access_token) return null;
    // DVSA says tokens last ~60 minutes; honour expires_in when given,
    // with a 60-second safety margin, and never cache one for less
    // than a minute.
    const ttlMs = Math.max(60 * 1000, ((Number(data.expires_in) || 3600) - 60) * 1000);
    motTokenCache = { token: data.access_token, expiresAt: Date.now() + ttlMs };
    return data.access_token;
  } catch (e) {
    console.error('MOT token request failed:', e.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Best-effort model lookup via the DVSA MOT History API. Returns
// { model, status } where status is one of:
//   'ok' — a model was returned (model is the normalised model name)
//   'not_configured' — MOT credentials are not set at all
//   'not_found' — DVSA has no MOT record for this registration (e.g.
//     a brand-new car with no MOT yet)
//   'unavailable' — credentials were rejected, DVSA could not be
//     reached, or it returned an unexpected response
// Nothing here ever throws, and no credential value is ever logged.
async function getMotModel(reg) {
  if (!MOT_API_KEY || !MOT_CLIENT_ID || !MOT_CLIENT_SECRET || !MOT_TENANT_ID) {
    return { model: null, status: 'not_configured' };
  }
  const token = await getMotAccessToken();
  if (!token) return { model: null, status: 'unavailable' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${MOT_API_BASE_URL}/v1/trade/vehicles/registration/${encodeURIComponent(reg)}`, {
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer ' + token,
        'X-API-Key': MOT_API_KEY,
        'User-Agent': 'Car Mods reg lookup',
      },
      signal: controller.signal,
    });
    if (res.status === 404) return { model: null, status: 'not_found' };
    if (!res.ok) {
      console.error('MOT history lookup failed: HTTP ' + res.status);
      return { model: null, status: 'unavailable' };
    }
    const data = await res.json();
    const model = data && typeof data.model === 'string' ? normaliseModel(data.model) : null;
    return model ? { model, status: 'ok' } : { model: null, status: 'not_found' };
  } catch (e) {
    console.error('MOT history lookup failed:', e.message);
    return { model: null, status: 'unavailable' };
  } finally {
    clearTimeout(timeout);
  }
}

// Calls the DVLA Vehicle Enquiry Service for one registration.
// Returns { dvla } on success, or { error, status } where status is
// the HTTP status the caller should answer with. Shared by the
// registration lookup and by POST /api/cars/:id/refresh-dates, so
// both read the same MOT expiry / tax due dates.
async function fetchDvla(reg) {
  let response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      response = await fetch(DVLA_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-api-key': DVLA_API_KEY,
          'User-Agent': 'Car Mods reg lookup',
        },
        body: JSON.stringify({ registrationNumber: reg }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (e) {
    console.error('DVLA lookup failed:', e.message);
    return { error: 'DVLA could not be reached just now — try again in a moment.', status: 502 };
  }
  if (response.status === 404) {
    return { error: 'No vehicle found for that registration. Check the plate and try again.', status: 404 };
  }
  if (response.status === 400) {
    return { error: 'That registration was not accepted by DVLA. Check the plate and try again.', status: 400 };
  }
  if (response.status === 401 || response.status === 403) {
    return { error: 'DVLA rejected the API key. Check DVLA_API_KEY in Railway and redeploy.', status: 502 };
  }
  if (response.status === 429) {
    return { error: 'DVLA rate limit reached — wait a minute and try again.', status: 502 };
  }
  if (!response.ok) {
    return { error: 'DVLA lookup failed (HTTP ' + response.status + '). Try again in a moment.', status: 502 };
  }
  return { dvla: await response.json() };
}

app.get('/api/lookup/reg', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const reg = String(req.query.reg || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{2,8}$/.test(reg)) {
    return res.status(400).json({ error: 'Enter a valid UK registration, e.g. AB12CDE.' });
  }
  if (!DVLA_API_KEY) {
    return res.status(503).json({
      error: 'Registration lookup needs a DVLA API key. Get a free key from DVLA\u2019s developer portal (developer-portal.driver-vehicle-licensing.api.gov.uk), then set DVLA_API_KEY in Railway (service Variables) and redeploy — see README.md.',
      code: 'dvla_key_missing',
    });
  }
  const cached = regLookupCache.get(reg);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    return res.json({ ...cached.result, cached: true });
  }
  const { dvla, error, status } = await fetchDvla(reg);
  if (error) return res.status(status).json({ error });
  // Derive an engine type from DVLA's capacity + fuel, e.g. 1596cc
  // Petrol -> "1.6 Petrol". The frontend offers this as the engine
  // type; the user can change it before saving.
  const engineType = (dvla.engineCapacity != null && dvla.fuelType)
    ? (Number(dvla.engineCapacity) / 1000).toFixed(1) + ' ' + titleCaseWord(dvla.fuelType)
    : null;
  // Model, best-effort, from the DVSA MOT History API — DVLA does not
  // return one. A failure here never fails the DVLA result: the model
  // is simply left null and mot_model_status says why.
  const mot = await getMotModel(reg);
  const modelNote = mot.status === 'ok'
    ? `Model found via MOT history: ${mot.model} — trim still needs picking, as no source returns trim.`
    : mot.status === 'not_configured'
      ? 'DVLA does not return the model — add the free MOT history credentials (see README “Registration lookup”) to fill the model in automatically, and pick the trim from the dropdown.'
      : mot.status === 'not_found'
        ? 'No MOT record was found for this registration, so no model could be filled in — pick it from the dropdown. (A car with no MOT yet may have no MOT record.)'
        : 'The model could not be read from MOT history just now — pick it from the dropdown.';
  const result = {
    registration: reg,
    make: normaliseMake(dvla.make),
    engine_type: engineType,
    // Model from the DVSA MOT History API when its credentials are set
    // and it has a record for this registration; otherwise null and
    // the user picks it from the dropdown.
    model: mot.model,
    model_source: mot.status === 'ok' ? 'mot' : null,
    // Named mot_model_status (not mot_status) because mot_status
    // already means DVLA's MOT status further down this object.
    mot_model_status: mot.status,
    // No source returns trim/spec — the user always fills that in.
    trim: null,
    year: dvla.yearOfManufacture || dvla.yearOfFirstRegistration || null,
    colour: dvla.colour ? titleCaseWord(dvla.colour) : null,
    fuel_type: dvla.fuelType ? titleCaseWord(dvla.fuelType) : null,
    engine_capacity_cc: dvla.engineCapacity != null ? Number(dvla.engineCapacity) : null,
    tax_status: dvla.taxStatus || null,
    tax_due_date: dvla.taxDueDate || null,
    mot_status: dvla.motStatus || null,
    mot_expiry_date: dvla.motExpiryDate || dvla.motExpiry || null,
    year_of_first_registration: dvla.yearOfFirstRegistration || null,
    co2_emissions: dvla.co2Emissions != null ? Number(dvla.co2Emissions) : null,
    note: modelNote,
  };
  regLookupCache.set(reg, { at: Date.now(), result });
  if (regLookupCache.size > 50) regLookupCache.delete(regLookupCache.keys().next().value);
  res.json(result);
}));

// ---- Auth ---------------------------------------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/auth/signup', dbRequired, asyncHandler(async (req, res) => {
  const { email, password, username } = req.body || {};
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  // Username is REQUIRED at sign-up — same validation rules, and
  // permanent once set (this only creates a new user, so it can
  // never overwrite an existing account's username). Accounts
  // created before this was required may still have no username;
  // they keep working and pick one later via PATCH /api/auth/profile.
  const cleanUsername = parseUsername(username);
  if (cleanUsername === null) {
    return res.status(400).json({ error: 'Pick a username — it’s required when you create an account (3–20 characters, letters, numbers and underscores only).' });
  }
  if (cleanUsername === undefined) {
    return res.status(400).json({ error: 'Username must be 3–20 characters, letters, numbers and underscores only.' });
  }
  if (cleanUsername && await usernameTaken(cleanUsername, -1)) {
    return res.status(409).json({ error: 'That username is already taken — pick another one.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
  if (existing.rows[0]) return res.status(409).json({ error: 'An account with that email already exists. Try logging in instead.' });
  // The FIRST user to sign up is the admin. The ADMIN_EMAIL env var can
  // also make a user admin (checked on every request, so it works even
  // for accounts created before it was set).
  const { rows: countRows } = await pool.query('SELECT COUNT(*)::int AS n FROM users');
  const makeAdmin = countRows[0].n === 0 || cleanEmail === ADMIN_EMAIL;
  const hash = await bcrypt.hash(String(password), 10);
  const { rows } = await pool.query(
    'INSERT INTO users (email, password_hash, is_admin, username) VALUES ($1, $2, $3, $4) RETURNING id, email, username, is_admin',
    [cleanEmail, hash, makeAdmin, cleanUsername]
  );
  const user = rows[0];
  await createSession(res, req, user.id);
  res.status(201).json({ id: user.id, email: user.email, username: user.username || null, socials: {}, is_admin: isAdminUser(user) });
}));

app.post('/api/auth/login', dbRequired, asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const cleanEmail = String(email).trim().toLowerCase();
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
  const user = rows[0];
  // Same generic error whether the email or the password is wrong, so
  // the endpoint does not reveal which accounts exist.
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  // "Keep me logged in" — ticked (the default) means a 30-day
  // session; unticked means a short session that ends when the
  // browser is closed (24 hours at most server-side). A missing
  // `remember` (older clients) means keep-logged-in, so existing
  // behaviour is unchanged.
  const keepLoggedIn = remember === undefined || remember === null
    ? true
    : !(remember === false || remember === 0 || remember === 'false' || remember === '0');
  await createSession(res, req, user.id, keepLoggedIn);
  res.json({ id: user.id, email: user.email, username: user.username || null, socials: cleanStoredSocials(user.social_links), is_admin: isAdminUser(user) });
}));

app.post('/api/auth/logout', dbRequired, asyncHandler(async (req, res) => {
  const parsed = parseSessionCookie(req);
  if (parsed) await pool.query('DELETE FROM sessions WHERE id = $1', [parsed.sessionId]);
  clearSessionCookie(res);
  res.json({ ok: true });
}));

// ---- Forgot password / password reset -----------------------------------
// A forgotten password used to need deleting the user row in
// Postgres. Now: "Forgot password?" asks for the account email and
// emails a one-time reset link (/reset-password?token=...).
//
// Security, by design:
// - The request response NEVER says whether the email exists —
//   existing and non-existing emails get the same success message,
//   and no token is ever returned in an API response or logged.
// - Tokens are 32 random bytes, stored only as a sha256 hash,
//   single-use (used_at is set on redeem) and expire after 1 hour.
//   Asking again deletes earlier unused tokens, so only the newest
//   link works.
// - Reset requests are rate-limited: 5 per hour per email and 5 per
//   hour per IP. A limited request gets a 429, never a hint about
//   whether the account exists.
// - Redeeming a token re-hashes the new password with bcrypt and
//   deletes ALL of the user's sessions, so they are signed out
//   everywhere (including any device that may not be theirs).
// - If email sending is not configured, the request fails with a
//   clear 503 ("Password reset emails aren't set up yet") and no
//   token is created — the reset link is never shown in the app,
//   so a token cannot leak through the UI.
const RESET_TOKEN_TTL_MINUTES = 60;
const RESET_REQUESTS_PER_HOUR = 5;
const resetRequestRate = new Map(); // key -> [timestamps]
function resetRequestAllowed(key) {
  const now = Date.now();
  const recent = (resetRequestRate.get(key) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= RESET_REQUESTS_PER_HOUR) return false;
  recent.push(now);
  resetRequestRate.set(key, recent);
  return true;
}
const RESET_SENT_MESSAGE = 'If an account exists for that email, a password reset link has been sent. The link expires in 1 hour.';

// Turns a Brevo API send failure into a message the site admin
// can act on, without leaking the API key or the token. The
// underlying error (status + Brevo's message only) is logged
// server-side for Railway logs.
function classifyBrevoError(e) {
  const status = Number(e.brevoStatus || 0);
  const detail = String(e.brevoDetail || e.message || '').toLowerCase();
  if (status === 401 || status === 403 || detail.includes('invalid api key') || detail.includes('unauthorised') || detail.includes('unauthorized') && detail.includes('api key')) {
    return 'The Brevo API key was rejected — check BREVO_API_KEY in Railway (Brevo → Settings → SMTP & API → API Keys; generate a new key if needed) and redeploy.';
  }
  if (status === 400 || detail.includes('sender') || detail.includes('not verified') || detail.includes('unverified') || detail.includes('unauthorized sender') || detail.includes('unauthorised sender')) {
    return 'Brevo rejected the sender address — check BREVO_SENDER is a sender address verified in Brevo (Settings → Senders & IPs) and redeploy.';
  }
  if (detail.includes('timed out') || detail.includes('could not reach brevo') || detail.includes('fetch failed') || detail.includes('getaddrinfo') || detail.includes('econnrefused')) {
    return 'Could not reach Brevo just now — check your connection and try again; if it keeps failing, check the server logs.';
  }
  return 'The reset email couldn’t be sent just now — check BREVO_API_KEY and BREVO_SENDER in Railway and the server logs, then try again.';
}

// Turns a nodemailer send failure into a message the site admin can
// act on, without leaking credentials, tokens or SMTP internals.
// The underlying error (code + message, which never contains the
// password) is logged server-side for Railway logs. These messages
// only ever reach someone resetting a password on their own account
// — a non-existent email returns before any send is attempted.
function classifySmtpError(e) {
  const code = String(e.code || '');
  const responseCode = Number(e.responseCode || 0);
  const msg = String(e.message || '').toLowerCase();
  if (code === 'EAUTH' || responseCode === 535 || msg.includes('invalid login') || msg.includes('authentication failed') || msg.includes('535')) {
    return 'The email login was rejected — check SMTP_USER and SMTP_PASS in Railway (SMTP_USER must be the xxx@smtp-brevo.com login from Brevo, not your Brevo account email) and redeploy.';
  }
  if (responseCode === 550 || responseCode === 553 || msg.includes('sender') || msg.includes('not verified') || msg.includes('unverified') || msg.includes('unauthorized sender') || msg.includes('unauthorised sender')) {
    return 'Brevo rejected the sender address — check SMTP_FROM is a sender address verified in Brevo (Settings → Senders & IPs) and redeploy.';
  }
  if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ENOTFOUND' || code === 'ECONNREFUSED' || code === 'ESOCKET' || msg.includes('timed out') || msg.includes('connection') || msg.includes('getaddrinfo') || msg.includes('econnrefused')) {
    return 'Could not reach the email server — check SMTP_HOST and SMTP_PORT in Railway and redeploy.';
  }
  return 'The reset email couldn’t be sent just now — check the SMTP settings in Railway and the server logs, then try again.';
}

app.post('/api/auth/forgot-password', dbRequired, asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  // Rate-limit before looking the user up, so the limit applies
  // identically whether the email exists or not.
  const ip = req.ip || 'unknown';
  if (!resetRequestAllowed('email:' + cleanEmail) || !resetRequestAllowed('ip:' + ip)) {
    return res.status(429).json({ error: 'Too many reset requests — try again in an hour.' });
  }
  if (!mailConfigured) {
    // Name the Brevo path, which is the one that works on Railway
    // Trial/Hobby; the SMTP fallback's missing vars are listed in
    // the server log, not here, to keep the message short.
    return res.status(503).json({ error: `Password reset emails aren’t set up yet — ${BREVO_MISSING.join(', ')} ${BREVO_MISSING.length > 1 ? 'are' : 'is'} missing in Railway. Add ${BREVO_MISSING.length > 1 ? 'them' : 'it'} in the car-mods service → Variables and redeploy (see README “Password reset”).` });
  }
  const { rows } = await pool.query('SELECT id, email FROM users WHERE email = $1', [cleanEmail]);
  const user = rows[0];
  // Same response either way — never reveal whether the account exists.
  if (!user) return res.json({ ok: true, message: RESET_SENT_MESSAGE });
  // Only the newest link works: drop any earlier unused tokens.
  await pool.query('DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL', [user.id]);
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval)`,
    [user.id, sha256(token), String(RESET_TOKEN_TTL_MINUTES)]
  );
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;
  try {
    // Brevo HTTPS API when BREVO_API_KEY is set (works on Railway
    // Trial, where SMTP is blocked); SMTP only as the fallback.
    await sendResetEmail(user.email, resetUrl);
  } catch (e) {
    // The email did not go out: drop the token so a link nobody
    // received can never be used, and say so honestly. Log the
    // underlying error (code/status + message only — never
    // credentials or the token) so the failure can be diagnosed
    // in Railway logs.
    await pool.query('DELETE FROM password_resets WHERE user_id = $1 AND token_hash = $2', [user.id, sha256(token)]);
    console.error('Password reset email failed:', e.provider || 'smtp', e.code || e.brevoStatus || '', e.message);
    const message = e.provider === 'brevo' ? classifyBrevoError(e) : classifySmtpError(e);
    return res.status(503).json({ error: message });
  }
  res.json({ ok: true, message: RESET_SENT_MESSAGE });
}));

// Checks a reset token without consuming it, so the reset page can
// say "this link is invalid or has expired" before the user types a
// new password. Returns only whether it is usable — never the user.
app.get('/api/auth/reset-password', dbRequired, asyncHandler(async (req, res) => {
  const token = String(req.query.token || '');
  if (!/^[0-9a-f]{64}$/.test(token)) return res.status(400).json({ error: 'This reset link is invalid or has expired. Ask for a new one from “Forgot password?”.' });
  const { rows } = await pool.query(
    `SELECT id FROM password_resets
     WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()`,
    [sha256(token)]
  );
  if (!rows[0]) return res.status(400).json({ error: 'This reset link is invalid or has expired. Ask for a new one from “Forgot password?”.' });
  res.json({ ok: true, valid: true });
}));

app.post('/api/auth/reset-password', dbRequired, asyncHandler(async (req, res) => {
  const { token, password, confirm_password } = req.body || {};
  if (!token || !/^[0-9a-f]{64}$/.test(String(token))) {
    return res.status(400).json({ error: 'This reset link is invalid or has expired. Ask for a new one from “Forgot password?”.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (confirm_password !== undefined && String(confirm_password) !== String(password)) {
    return res.status(400).json({ error: 'The two passwords don’t match.' });
  }
  const { rows } = await pool.query(
    `SELECT id, user_id FROM password_resets
     WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()`,
    [sha256(String(token))]
  );
  const reset = rows[0];
  if (!reset) {
    return res.status(400).json({ error: 'This reset link is invalid or has expired. Ask for a new one from “Forgot password?”.' });
  }
  const hash = await bcrypt.hash(String(password), 10);
  // Consume the token and set the new password in one go, then sign
  // the user out everywhere by deleting all of their sessions.
  await pool.query('UPDATE password_resets SET used_at = NOW() WHERE id = $1', [reset.id]);
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, reset.user_id]);
  await pool.query('DELETE FROM sessions WHERE user_id = $1', [reset.user_id]);
  await pool.query('DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL', [reset.user_id]);
  res.json({ ok: true, message: 'Your password has been reset. You can log in with your new password now.' });
}));

app.get('/api/auth/me', dbRequired, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Not signed in.' });
  res.json({ id: req.user.id, email: req.user.email, username: req.user.username || null, socials: req.user.socials || {}, is_admin: isAdminUser(req.user) });
});

// ---- Profile: set username (once, permanently) + social links ----------
// Signed-in user only. Username is optional — existing users without
// one keep working and are never locked out; this endpoint lets them
// pick one for the first time. Once a username is set it is
// PERMANENT: it can never be changed or removed — not by this
// endpoint, not by signing up again, and not by an admin (there is
// no admin endpoint that touches usernames). 3–20 chars,
// letters/digits/underscore, stored lowercase, unique
// case-insensitively — 400 for an invalid name, 409 when taken, and
// 409 with "Username is permanent once set" for any attempt to
// change or clear an existing username. Re-sending the same
// username is a no-op and returns the user unchanged.
//
// The same endpoint also manages the user's own social links: send
// `socials` as { platform: value, ... } — a handle ("@name"), a bare
// domain ("instagram.com/name") or a full http(s) URL per platform;
// an empty value removes that link. Every value is normalised
// server-side to a safe https URL (see parseSocialLinks) and a bad
// value is a 400 for the whole request — nothing is half-saved. The
// username lock and the social links are independent: sending only
// `socials` never trips the permanence check, and sending only
// `username` leaves the social links untouched. Only the signed-in
// user's own row is ever updated — there is no way to touch
// another user's links.
app.patch('/api/auth/profile', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const body = req.body || {};
  const hasUsername = Object.prototype.hasOwnProperty.call(body, 'username');
  const hasSocials = Object.prototype.hasOwnProperty.call(body, 'socials');
  // Read the current username + social links from the database (not
  // the session snapshot) so a stale session can never bypass the lock.
  const { rows: currentRows } = await pool.query(
    'SELECT username, social_links FROM users WHERE id = $1', [req.user.id]);
  const existingUsername = currentRows[0] ? currentRows[0].username : null;
  const currentSocials = cleanStoredSocials(currentRows[0] ? currentRows[0].social_links : null);

  // Username: only touched when the client actually sends one, so a
  // social-links-only update never trips the permanence check.
  let newUsername = existingUsername;
  if (hasUsername) {
    const cleanUsername = parseUsername(body.username);
    if (cleanUsername === undefined) {
      return res.status(400).json({ error: 'Username must be 3–20 characters, letters, numbers and underscores only.' });
    }
    if (existingUsername) {
      if (cleanUsername && cleanUsername === String(existingUsername).toLowerCase()) {
        // Re-sending the same username is a no-op.
      } else {
        return res.status(409).json({ error: 'Username is permanent once set — it can’t be changed or removed.' });
      }
    } else {
      if (cleanUsername && await usernameTaken(cleanUsername, req.user.id)) {
        return res.status(409).json({ error: 'That username is already taken — pick another one.' });
      }
      newUsername = cleanUsername;
    }
  }

  // Social links: only touched when the client sends them. Each
  // value is normalised server-side to a safe https URL (see
  // parseSocialLinks); a bad value is a 400 for the whole request,
  // so nothing is half-saved. Changes merge into the links already
  // stored — a platform the client does not mention is left alone,
  // and an empty value removes that one link.
  let newSocials = currentSocials;
  if (hasSocials) {
    const parsed = parseSocialLinks(body.socials);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    newSocials = { ...currentSocials };
    for (const [platform, url] of Object.entries(parsed.changes)) {
      if (url === null) delete newSocials[platform];
      else newSocials[platform] = url;
    }
  }

  const { rows } = await pool.query(
    'UPDATE users SET username = $2, social_links = $3 WHERE id = $1 RETURNING id, email, username, is_admin',
    [req.user.id, newUsername, JSON.stringify(newSocials)]
  );
  const user = rows[0];
  res.json({ id: user.id, email: user.email, username: user.username || null, socials: newSocials, is_admin: isAdminUser(user) });
}));

// ---- Public share view (read-only, no sign-in) --------------------------
// Returns one shared car + its parts/plans. Order and tracking refs are
// withheld from shared views — the owner shares the build, not their
// order history. Maintenance records are never included at all: they
// stay private to the owner even when sharing is on, so no costs,
// garages or service history leak through a share link. The owner's
// social links (only the ones they set on their My Profile page,
// cleaned to safe https URLs by cleanStoredSocials) are included as
// `socials`, so the share view can show them next to the Follow
// button — never the owner's email or user_id.
app.get('/api/share/:token', dbRequired, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.user_id, c.make, c.model, c.year, c.trim, c.engine_type, c.induction, c.power_ps, c.colour, c.notes, c.created_at,
            u.username AS owner_username, u.social_links AS owner_social_links
     FROM cars c LEFT JOIN users u ON u.id = c.user_id
     WHERE c.share_token = $1 AND c.shared = TRUE`,
    [req.params.token]
  );
  const car = rows[0];
  if (!car) return res.status(404).json({ error: 'This share link is not available. It may have been turned off.' });
  const parts = await pool.query(
    `SELECT id, name, category, price_pence, seller, status,
            date_ordered, date_delivered, date_fitted, notes, plan_id
     FROM parts WHERE car_id = $1 ORDER BY created_at DESC, id DESC`, [car.id]);
  const plans = await pool.query(
    `SELECT id, title, category, priority, est_cost_pence, target_date, status, notes
     FROM plans WHERE car_id = $1 ORDER BY created_at ASC, id ASC`, [car.id]);
  // Photos of a shared build are public to anyone with the link
  // (metadata only here — the binary comes from /api/photos/:id,
  // which also checks that the car is shared).
  const photos = await pool.query(
    `SELECT id, car_id, filename, content_type, caption, created_at
     FROM car_photos WHERE car_id = $1 ORDER BY created_at ASC, id ASC`, [car.id]);
  // Follow info: everyone sees the count; only the owner sees WHO
  // follows (their @usernames). The viewer's own follow state is
  // included when they are signed in — the share page is public, so
  // a signed-out visitor gets following: false and a log-in prompt
  // in the frontend instead of a button.
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM follows WHERE car_id = $1', [car.id]);
  const followerCount = countRows[0].n;
  const { rows: commentCountRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM comments WHERE car_id = $1', [car.id]);
  const commentCount = commentCountRows[0].n;
  let following = false;
  let followers = null;
  if (req.user) {
    const { rows: mine } = await pool.query(
      'SELECT id FROM follows WHERE follower_user_id = $1 AND car_id = $2', [req.user.id, car.id]);
    following = !!mine[0];
  }
  if (req.user && req.user.id === car.user_id) {
    const { rows: fr } = await pool.query(
      `SELECT u.username FROM follows f JOIN users u ON u.id = f.follower_user_id
       WHERE f.car_id = $1 ORDER BY f.created_at ASC, f.id ASC`, [car.id]);
    followers = fr.map((r) => r.username || null);
  }
  // Never expose the owner's email (or user_id) on a public view.
  const { user_id, owner_social_links, ...publicCar } = car;
  const socials = cleanStoredSocials(owner_social_links);
  res.json({ car: publicCar, parts: parts.rows, plans: plans.rows, photos: photos.rows.map(photoMeta), owner_username: car.owner_username || null, socials, follower_count: followerCount, following, followers, comment_count: commentCount });
}));

// ---- Comments on shared builds ------------------------------------------
// Anyone with a share link can READ comments on that build; only
// signed-in users can post one, and a comment can be deleted by its
// author or by the build owner — nobody else. Comments are the only
// thing a share-link visitor can add: the rest of the share view
// stays read-only. A comment is only visible while the car stays
// shared — unsharing (or regenerating the link) makes the comments
// endpoints return 404, and deleting the car deletes its comments
// (ON DELETE CASCADE). Only @usernames are ever returned, never
// emails or user_ids; `can_delete` tells the viewer whether they
// may delete a comment, so the frontend never needs an id to decide.
async function sharedCarByToken(token) {
  const { rows } = await pool.query(
    'SELECT * FROM cars WHERE share_token = $1 AND shared = TRUE', [token]);
  return rows[0] || null;
}
function parseCommentBody(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const body = String(v).trim();
  if (body.length < 1 || body.length > 1000) return undefined;
  return body;
}
function commentJson(row, viewerId, ownerId) {
  const canDelete = viewerId != null && (Number(viewerId) === Number(row.user_id) || Number(viewerId) === Number(ownerId));
  return {
    id: row.id,
    body: row.body,
    posted_by_username: row.posted_by_username || null,
    created_at: row.created_at,
    can_delete: canDelete,
  };
}
const commentCreateRate = new Map(); // userId -> [timestamps]
function commentCreateAllowed(userId) {
  const now = Date.now();
  const recent = (commentCreateRate.get(userId) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= 10) return false;
  recent.push(now);
  commentCreateRate.set(userId, recent);
  return true;
}

app.get('/api/share/:token/comments', dbRequired, asyncHandler(async (req, res) => {
  const car = await sharedCarByToken(req.params.token);
  if (!car) return res.status(404).json({ error: 'This share link is not available. It may have been turned off.' });
  const { rows } = await pool.query(
    `SELECT cm.id, cm.car_id, cm.user_id, cm.body, cm.created_at, u.username AS posted_by_username
     FROM comments cm LEFT JOIN users u ON u.id = cm.user_id
     WHERE cm.car_id = $1
     ORDER BY cm.created_at DESC, cm.id DESC`,
    [car.id]);
  const viewerId = req.user ? req.user.id : null;
  res.json(rows.map((r) => commentJson(r, viewerId, car.user_id)));
}));

app.post('/api/share/:token/comments', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await sharedCarByToken(req.params.token);
  if (!car) return res.status(404).json({ error: 'This share link is not available. It may have been turned off.' });
  const body = parseCommentBody((req.body || {}).body);
  if (body === undefined) return res.status(400).json({ error: 'Write a comment (up to 1000 characters).' });
  if (!commentCreateAllowed(req.user.id)) return res.status(429).json({ error: 'Too many comments posted — please wait a while and try again.' });
  const { rows } = await pool.query(
    `INSERT INTO comments (car_id, user_id, body) VALUES ($1, $2, $3)
     RETURNING id, car_id, user_id, body, created_at`,
    [car.id, req.user.id, body]);
  res.status(201).json(commentJson({ ...rows[0], posted_by_username: req.user.username || null }, req.user.id, car.user_id));
}));

// ---- Comments in the owner's garage --------------------------------------
// The owner can read (and delete) the comments on their own builds
// without opening the share link. Owner only: another user's car is
// 403 here (a missing car is 404), so a car id cannot be used to
// read someone else's comments. An unshared car simply has no
// comments, so this returns an empty list — never an error. Deleting reuses DELETE /api/comments/:id
// (the owner may delete any comment on their own car); replying
// reuses POST /api/share/:token/comments, so it only works while
// the car is shared.
app.get('/api/cars/:id/comments', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows: carRows } = await pool.query('SELECT * FROM cars WHERE id = $1', [req.params.id]);
  const car = carRows[0];
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  if (Number(car.user_id) !== Number(req.user.id)) return res.status(403).json({ error: 'Only the owner of this build can see its comments from the garage.' });
  const { rows } = await pool.query(
    `SELECT cm.id, cm.car_id, cm.user_id, cm.body, cm.created_at, u.username AS posted_by_username
     FROM comments cm LEFT JOIN users u ON u.id = cm.user_id
     WHERE cm.car_id = $1
     ORDER BY cm.created_at DESC, cm.id DESC`,
    [car.id]);
  res.json(rows.map((r) => commentJson(r, req.user.id, car.user_id)));
}));

app.delete('/api/comments/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const commentId = Number(req.params.id);
  if (!commentId) return res.status(404).json({ error: 'Comment not found.' });
  const { rows } = await pool.query(
    `SELECT cm.id, cm.car_id, cm.user_id, c.user_id AS owner_id
     FROM comments cm JOIN cars c ON c.id = cm.car_id WHERE cm.id = $1`, [commentId]);
  const comment = rows[0];
  if (!comment) return res.status(404).json({ error: 'Comment not found.' });
  const isAuthor = Number(comment.user_id) === Number(req.user.id);
  const isOwner = Number(comment.owner_id) === Number(req.user.id);
  if (!isAuthor && !isOwner) return res.status(403).json({ error: 'Only the person who wrote the comment, or the owner of the build, can delete it.' });
  await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);
  res.json({ deleted: true, id: commentId });
}));

// ---- Follows: follow a shared build, Following feed ---------------------
// Following never makes a car visible: a follow only works on a car
// that is already shared, and only while it stays shared. If the
// owner turns sharing off (or regenerates the link — the token is
// not part of the follow), followers lose access: the Following feed
// only lists cars that are still shared, and the follow-status
// endpoint returns 404 for an unshared car. Following your own car
// is rejected (400) — it would only clutter your own feed.
// The owner can see who follows their car (GET /api/cars/:id/
// followers, owner only); everyone else sees only the count.
async function visibleSharedCar(carId) {
  const { rows } = await pool.query(
    'SELECT * FROM cars WHERE id = $1 AND shared = TRUE', [carId]);
  return rows[0] || null;
}

app.get('/api/following', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.make, c.model, c.year, c.trim, c.engine_type, c.induction, c.power_ps,
            c.colour, c.share_token, c.created_at, u.username AS owner_username,
            ${COVER_PHOTO_SQL},
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id AND p.status = 'fitted') AS fitted_count,
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id) AS parts_count,
            (SELECT COUNT(*)::int FROM plans pl WHERE pl.car_id = c.id) AS plans_count,
            (SELECT MAX(updated_at) FROM parts p WHERE p.car_id = c.id) AS latest_activity,
            f.created_at AS followed_at
     FROM follows f
     JOIN cars c ON c.id = f.car_id
     LEFT JOIN users u ON u.id = c.user_id
     WHERE f.follower_user_id = $1 AND c.shared = TRUE
     ORDER BY f.created_at DESC, f.id DESC`,
    [req.user.id]);
  // Owner email is never included — only @username (or null).
  res.json(rows.map(({ share_token, ...rest }) => ({
    ...rest,
    share_path: share_token ? `/share/${share_token}` : null,
  })));
}));

// ---- Feed: news feed for followed builds --------------------------------
// Signed-in only. Recent activity on the builds the viewer follows,
// newest first, capped at 50 and limited to the last 90 days. Only
// builds that are still shared appear — unsharing drops a build's
// activity at once (the follow row itself stays, as with
// Following). The viewer's own cars never appear: following your
// own car is rejected anyway, and the query excludes them.
//
// The feed is derived from the records that already exist — no
// separate activity table, so nothing can go stale or half-wire:
// parts (added, and fitted), plans (added), car photos (added) and
// comments (posted). Nothing is invented: only real timestamps and
// real values (part name, price if set, plan title, photo caption,
// comment text) are used. The one inference is "fitted": a part
// counts as fitted in the feed when its status is fitted, it has a
// fitted date, and it was updated after it was added — a part that
// was created already fitted shows only as "added a part", never
// as a second fitted event. Only @usernames are returned, never
// emails or user_ids, and no maintenance, order/tracking refs or
// per-part costs beyond the part/plan price itself (which the
// share view already shows).
app.get('/api/feed', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `WITH followed AS (
       SELECT c.id AS car_id, c.share_token, u.username AS owner_username
       FROM follows f
       JOIN cars c ON c.id = f.car_id
       LEFT JOIN users u ON u.id = c.user_id
       WHERE f.follower_user_id = $1 AND c.shared = TRUE
         AND c.user_id IS NOT NULL AND c.user_id <> $1
     )
     SELECT kind, item_key, activity_at, car_id, car_title, owner_username,
            actor_username, share_path, title, detail, price_pence, status, photo_id
     FROM (
       SELECT 'part_added' AS kind, ('part:' || p.id) AS item_key, p.created_at AS activity_at,
              c.id AS car_id,
              TRIM(CONCAT_WS(' ', c.year::text, c.make, c.model, c.trim)) AS car_title,
              fw.owner_username AS owner_username, fw.owner_username AS actor_username,
              ('/share/' || c.share_token) AS share_path,
              p.name AS title, NULL::text AS detail, p.price_pence AS price_pence,
              p.status AS status, NULL::int AS photo_id
       FROM parts p
       JOIN cars c ON c.id = p.car_id
       JOIN followed fw ON fw.car_id = c.id
       UNION ALL
       SELECT 'part_fitted' AS kind, ('part-fitted:' || p.id) AS item_key, p.updated_at AS activity_at,
              c.id AS car_id,
              TRIM(CONCAT_WS(' ', c.year::text, c.make, c.model, c.trim)) AS car_title,
              fw.owner_username AS owner_username, fw.owner_username AS actor_username,
              ('/share/' || c.share_token) AS share_path,
              p.name AS title, NULL::text AS detail, p.price_pence AS price_pence,
              p.status AS status, NULL::int AS photo_id
       FROM parts p
       JOIN cars c ON c.id = p.car_id
       JOIN followed fw ON fw.car_id = c.id
       WHERE p.status = 'fitted' AND p.date_fitted IS NOT NULL AND p.updated_at > p.created_at
       UNION ALL
       SELECT 'plan_added' AS kind, ('plan:' || pl.id) AS item_key, pl.created_at AS activity_at,
              c.id AS car_id,
              TRIM(CONCAT_WS(' ', c.year::text, c.make, c.model, c.trim)) AS car_title,
              fw.owner_username AS owner_username, fw.owner_username AS actor_username,
              ('/share/' || c.share_token) AS share_path,
              pl.title AS title, NULL::text AS detail, pl.est_cost_pence AS price_pence,
              pl.status AS status, NULL::int AS photo_id
       FROM plans pl
       JOIN cars c ON c.id = pl.car_id
       JOIN followed fw ON fw.car_id = c.id
       UNION ALL
       SELECT 'photo_added' AS kind, ('photo:' || ph.id) AS item_key, ph.created_at AS activity_at,
              c.id AS car_id,
              TRIM(CONCAT_WS(' ', c.year::text, c.make, c.model, c.trim)) AS car_title,
              fw.owner_username AS owner_username, fw.owner_username AS actor_username,
              ('/share/' || c.share_token) AS share_path,
              ph.caption AS title, ph.caption AS detail, NULL::int AS price_pence,
              NULL::text AS status, ph.id AS photo_id
       FROM car_photos ph
       JOIN cars c ON c.id = ph.car_id
       JOIN followed fw ON fw.car_id = c.id
       UNION ALL
       SELECT 'comment' AS kind, ('comment:' || cm.id) AS item_key, cm.created_at AS activity_at,
              c.id AS car_id,
              TRIM(CONCAT_WS(' ', c.year::text, c.make, c.model, c.trim)) AS car_title,
              fw.owner_username AS owner_username, cu.username AS actor_username,
              ('/share/' || c.share_token) AS share_path,
              NULL::text AS title, cm.body AS detail, NULL::int AS price_pence,
              NULL::text AS status, NULL::int AS photo_id
       FROM comments cm
       JOIN cars c ON c.id = cm.car_id
       JOIN followed fw ON fw.car_id = c.id
       LEFT JOIN users cu ON cu.id = cm.user_id
     ) AS feed
     WHERE activity_at >= NOW() - INTERVAL '90 days'
     ORDER BY activity_at DESC, item_key DESC
     LIMIT 50`,
    [req.user.id]);
  res.json(rows);
}));

// ---- Suggested builds: discover other users' shared builds -------------
// Signed-in only. Lists shared builds from OTHER users (never the
// viewer's own cars, never unshared cars), most-followed first, then
// most recently updated, capped at 20. Only the fields a card needs
// are returned: car + cover photo, owner's @username, fitted /
// tracked counts, follower count and the viewer's follow state.
// Never the owner's email or user_id, never maintenance, never
// order/tracking refs, never per-part costs. If an owner stops
// sharing, the WHERE clause drops their build from this list at
// once (the follow row itself stays, as with Following, and resumes
// if the car is shared again). Rate-limited like user search (30
// loads per user per minute) so it cannot be used to scrape the
// garage. There is no signed-out version of this list.
const suggestedRate = new Map(); // userId -> [timestamps]
function suggestedAllowed(userId) {
  const now = Date.now();
  const recent = (suggestedRate.get(userId) || []).filter((t) => now - t < 60000);
  if (recent.length >= 30) return false;
  recent.push(now);
  suggestedRate.set(userId, recent);
  return true;
}

app.get('/api/suggested-builds', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  if (!suggestedAllowed(req.user.id)) return res.status(429).json({ error: 'Too many requests — please wait a minute and try again.' });
  const { rows } = await pool.query(
    `SELECT c.id, c.make, c.model, c.year, c.trim, c.engine_type, c.induction, c.power_ps,
            c.colour, c.share_token, c.created_at, u.username AS owner_username,
            ${COVER_PHOTO_SQL},
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id AND p.status = 'fitted') AS fitted_count,
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id) AS parts_count,
            (SELECT COUNT(*)::int FROM follows f WHERE f.car_id = c.id) AS follower_count,
            EXISTS (SELECT 1 FROM follows f WHERE f.car_id = c.id AND f.follower_user_id = $1) AS following,
            (SELECT MAX(updated_at) FROM parts p WHERE p.car_id = c.id) AS latest_activity
     FROM cars c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.shared = TRUE AND c.user_id IS NOT NULL AND c.user_id <> $1
     ORDER BY follower_count DESC,
              latest_activity DESC NULLS LAST,
              c.created_at DESC, c.id DESC
     LIMIT 20`,
    [req.user.id]);
  // Owner email / user_id are never selected, so they cannot leak;
  // only the share path (not the raw token field) is exposed.
  res.json(rows.map(({ share_token, latest_activity, ...rest }) => ({
    ...rest,
    share_path: share_token ? `/share/${share_token}` : null,
  })));
}));

// ---- Car groups: join a group, see its members and their shared builds --
// Signed-in only. A group is a named community (e.g. owners of one
// model): anyone signed in can create one, join it or leave it. The
// group page (/groups) is a separate page, reached from the
// Community dropdown. Members are shown as @usernames only — never
// emails, never user_ids — and the builds shown for a group are only
// the cars its members currently share (shared = TRUE); a member's
// private/unshared cars never appear, even though they are a member.
// If an owner stops sharing, their build drops out of the group at
// once (the follow row, if any, stays — as with Following). Leaving
// a group never deletes it, even if the leaver created it: the group
// stays for its remaining members. No groups are seeded — if there
// are none yet, the page invites the first user to create one.
// Group creation is rate-limited (10 per user per hour) so one
// account cannot flood the list.
//
// Group admin: the group's creator (created_by) is its admin —
// there is no promotion to admin and no separate admin role.
// Only the creator can post, edit or delete meet announcements
// (group_meets) and general announcements (group_announcements)
// for that group; every signed-in user who opens the group can
// see them, members and non-members alike. Past meets stay
// listed, after the upcoming ones, marked as past. Only the
// creator can delete the group itself (DELETE /api/groups/:id,
// below): that removes the group, its memberships and its meets
// and announcements, and nothing else — no member's cars, parts,
// plans, photos, follows or accounts are touched.
const groupCreateRate = new Map(); // userId -> [timestamps]
function groupCreateAllowed(userId) {
  const now = Date.now();
  const recent = (groupCreateRate.get(userId) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= 10) return false;
  recent.push(now);
  groupCreateRate.set(userId, recent);
  return true;
}
function parseGroupName(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const name = String(v).trim();
  if (name.length < 3 || name.length > 50) return undefined;
  return name;
}
function parseGroupDescription(v) {
  if (v === '' || v === null || v === undefined) return null;
  const desc = String(v).trim();
  if (desc.length > 500) return undefined;
  return desc;
}
async function groupById(id) {
  const { rows } = await pool.query(
    `SELECT g.id, g.name, g.description, g.created_at, g.created_by, u.username AS created_by_username
     FROM groups g LEFT JOIN users u ON u.id = g.created_by WHERE g.id = $1`, [id]);
  return rows[0] || null;
}
// Group admin = the group's creator (created_by). No promotion —
// a group whose creator has left (or whose account was deleted, so
// created_by is NULL) simply has no admin until/unless the creator
// rejoins as a member; the check below is by user id, not by
// membership, so a creator who left is still the admin.
function isGroupAdmin(group, userId) {
  return !!group && group.created_by != null && Number(group.created_by) === Number(userId);
}
// Meet announcement validation. Each parser returns the cleaned
// value, null for an empty optional value, or undefined when the
// value is present but invalid (so the endpoint can reject it).
// A meet date must be a real date in the future.
function parseMeetTitle(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const title = String(v).trim();
  if (title.length < 3 || title.length > 100) return undefined;
  return title;
}
function parseMeetLocation(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const location = String(v).trim();
  if (location.length < 1 || location.length > 200) return undefined;
  return location;
}
function parseMeetDescription(v) {
  if (v === '' || v === null || v === undefined) return null;
  const desc = String(v).trim();
  if (desc.length > 1000) return undefined;
  return desc || null;
}
function parseMeetAt(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return undefined;
  if (d.getTime() <= Date.now()) return undefined;
  return d.toISOString();
}
function meetJson(row) {
  return {
    id: row.id,
    group_id: row.group_id,
    title: row.title,
    meet_at: row.meet_at,
    location: row.location,
    description: row.description || null,
    posted_by_username: row.posted_by_username || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    // RSVP summary (added by the meets list endpoint; the
    // single-meet create/update responses leave the defaults):
    // headcounts per status, the @usernames of everyone going,
    // and the viewing user's own answer (or null).
    rsvp_counts: row.rsvp_counts || { going: 0, maybe: 0, cant: 0 },
    going_usernames: row.going_usernames || [],
    my_rsvp: row.my_rsvp || null,
  };
}
// Meet RSVP status: 'going', 'maybe', or 'cant' ("can't make it").
// Returns the cleaned value or undefined when invalid.
function parseRsvpStatus(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const status = String(v).trim().toLowerCase();
  if (status !== 'going' && status !== 'maybe' && status !== 'cant') return undefined;
  return status;
}
// RSVP summary for one meet: headcounts per status, the
// @usernames of everyone going (in the order they answered),
// and the viewing user's own answer (or null). Only usernames
// are returned — never emails or user ids.
async function getMeetRsvpSummary(meetId, viewerUserId) {
  const { rows: countRows } = await pool.query(
    `SELECT status, COUNT(*)::int AS n FROM meet_rsvps
     WHERE meet_id = $1 GROUP BY status`, [meetId]);
  const counts = { going: 0, maybe: 0, cant: 0 };
  for (const r of countRows) counts[r.status] = r.n;
  const { rows: goingRows } = await pool.query(
    `SELECT u.username FROM meet_rsvps mr JOIN users u ON u.id = mr.user_id
     WHERE mr.meet_id = $1 AND mr.status = 'going'
     ORDER BY mr.updated_at ASC, mr.id ASC`, [meetId]);
  const goingUsernames = goingRows.map((r) => r.username).filter(Boolean);
  let myRsvp = null;
  if (viewerUserId) {
    const { rows: mine } = await pool.query(
      'SELECT status FROM meet_rsvps WHERE meet_id = $1 AND user_id = $2',
      [meetId, viewerUserId]);
    if (mine[0]) myRsvp = mine[0].status;
  }
  return { rsvp_counts: counts, going_usernames: goingUsernames, my_rsvp: myRsvp };
}
const meetCreateRate = new Map(); // userId -> [timestamps]
function meetCreateAllowed(userId) {
  const now = Date.now();
  const recent = (meetCreateRate.get(userId) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= 10) return false;
  recent.push(now);
  meetCreateRate.set(userId, recent);
  return true;
}
// General announcement validation: same title rule as a meet
// (3–100 characters, so cards stay readable), and a message body
// is required, up to 2000 characters. No date or location — an
// announcement is timestamped with when it was posted.
function parseAnnouncementTitle(v) {
  return parseMeetTitle(v);
}
function parseAnnouncementBody(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const body = String(v).trim();
  if (body.length < 1 || body.length > 2000) return undefined;
  return body;
}
function announcementJson(row) {
  return {
    id: row.id,
    group_id: row.group_id,
    title: row.title,
    body: row.body,
    posted_by_username: row.posted_by_username || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
const announcementCreateRate = new Map(); // userId -> [timestamps]
function announcementCreateAllowed(userId) {
  const now = Date.now();
  const recent = (announcementCreateRate.get(userId) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= 10) return false;
  recent.push(now);
  announcementCreateRate.set(userId, recent);
  return true;
}
const GROUP_BUILD_SELECT = `
  SELECT c.id, c.make, c.model, c.year, c.trim, c.engine_type, c.induction, c.power_ps,
         c.colour, c.share_token, c.created_at, u.username AS owner_username,
         ${COVER_PHOTO_SQL},
         (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id AND p.status = 'fitted') AS fitted_count,
         (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id) AS parts_count,
         (SELECT COUNT(*)::int FROM follows f WHERE f.car_id = c.id) AS follower_count,
         EXISTS (SELECT 1 FROM follows f WHERE f.car_id = c.id AND f.follower_user_id = $1) AS following
  FROM cars c
  LEFT JOIN users u ON u.id = c.user_id`;
function groupBuildsJson(rows) {
  return rows.map(({ share_token, ...rest }) => ({
    ...rest,
    share_path: share_token ? `/share/${share_token}` : null,
  }));
}

app.get('/api/groups', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT g.id, g.name, g.description, g.created_at, u.username AS created_by_username,
            (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
            (SELECT COUNT(DISTINCT c.id)::int FROM cars c
             JOIN group_members gm ON gm.user_id = c.user_id
             WHERE gm.group_id = g.id AND c.shared = TRUE) AS shared_builds_count,
            EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id = $1) AS is_member
     FROM groups g LEFT JOIN users u ON u.id = g.created_by
     ORDER BY member_count DESC, g.created_at DESC, g.id DESC`,
    [req.user.id]);
  res.json(rows);
}));

app.post('/api/groups', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const name = parseGroupName((req.body || {}).name);
  if (name === undefined) return res.status(400).json({ error: 'Give the group a name between 3 and 50 characters.' });
  const description = parseGroupDescription((req.body || {}).description);
  if (description === undefined) return res.status(400).json({ error: 'Keep the description under 500 characters.' });
  if (!groupCreateAllowed(req.user.id)) return res.status(429).json({ error: 'Too many groups created — please wait a while and try again.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO groups (name, description, created_by) VALUES ($1, $2, $3) RETURNING id, name, description, created_at',
      [name, description, req.user.id]);
    const group = rows[0];
    await client.query(
      'INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT (group_id, user_id) DO NOTHING',
      [group.id, req.user.id]);
    await client.query('COMMIT');
    res.status(201).json({
      ...group,
      created_by_username: req.user.username || null,
      member_count: 1,
      shared_builds_count: 0,
      is_member: true,
    });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}));

app.get('/api/groups/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const [members, builds] = await Promise.all([
    pool.query(
      `SELECT u.id AS user_id, u.username, gm.joined_at FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = $1 ORDER BY gm.joined_at ASC, gm.id ASC`, [groupId]),
    pool.query(
      GROUP_BUILD_SELECT + `
       JOIN group_members gm ON gm.user_id = c.user_id
       WHERE gm.group_id = $2 AND c.shared = TRUE AND c.user_id IS NOT NULL
       ORDER BY follower_count DESC, c.created_at DESC, c.id DESC`,
      [req.user.id, groupId]),
  ]);
  const memberCount = members.rows.length;
  const { rows: mine } = await pool.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2', [groupId, req.user.id]);
  const { created_by, ...groupPublic } = group;
  res.json({
    ...groupPublic,
    member_count: memberCount,
    is_member: !!mine[0],
    is_group_admin: isGroupAdmin(group, req.user.id),
    members: members.rows.map((m) => ({ username: m.username || null, joined_at: m.joined_at, is_admin: Number(m.user_id) === Number(group.created_by) })),
    shared_builds: groupBuildsJson(builds.rows),
  });
}));

app.post('/api/groups/:id/join', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rows } = await pool.query(
    'INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT (group_id, user_id) DO NOTHING RETURNING id',
    [groupId, req.user.id]);
  if (!rows[0]) return res.status(409).json({ error: 'You’re already a member of this group.' });
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM group_members WHERE group_id = $1', [groupId]);
  res.status(201).json({ group_id: groupId, is_member: true, member_count: countRows[0].n });
}));

app.post('/api/groups/:id/leave', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rowCount } = await pool.query(
    'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2', [groupId, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'You’re not a member of this group.' });
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM group_members WHERE group_id = $1', [groupId]);
  res.json({ group_id: groupId, is_member: false, member_count: countRows[0].n });
}));

app.delete('/api/groups/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can delete the group.' });
  // Delete in one transaction: the group, its memberships and its
  // meet and general announcements. group_members, group_meets and
  // group_announcements also have ON DELETE CASCADE on group_id,
  // so this is belt and braces — nothing else (cars, parts, plans,
  // photos, follows, users) is touched, and no orphaned group
  // rows can be left behind.
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM meet_rsvps WHERE meet_id IN (SELECT id FROM group_meets WHERE group_id = $1)', [groupId]);
    await client.query('DELETE FROM group_meets WHERE group_id = $1', [groupId]);
    await client.query('DELETE FROM group_announcements WHERE group_id = $1', [groupId]);
    await client.query('DELETE FROM group_members WHERE group_id = $1', [groupId]);
    const { rowCount } = await client.query('DELETE FROM groups WHERE id = $1', [groupId]);
    await client.query('COMMIT');
    if (!rowCount) return res.status(404).json({ error: 'Group not found.' });
    res.json({ deleted: true, id: groupId });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}));

app.get('/api/groups/:id/meets', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rows } = await pool.query(
    `SELECT gm.id, gm.group_id, gm.title, gm.meet_at, gm.location, gm.description,
            gm.created_at, gm.updated_at, u.username AS posted_by_username
     FROM group_meets gm LEFT JOIN users u ON u.id = gm.created_by
     WHERE gm.group_id = $1
     ORDER BY CASE WHEN gm.meet_at >= NOW() THEN 0 ELSE 1 END,
              CASE WHEN gm.meet_at >= NOW() THEN gm.meet_at END ASC,
              gm.meet_at DESC, gm.id DESC`,
    [groupId]);
  // Attach each meet's RSVP summary (headcounts, who's going,
  // and the viewing user's own answer).
  const meets = [];
  for (const row of rows) {
    meets.push(meetJson({ ...row, ...(await getMeetRsvpSummary(row.id, req.user.id)) }));
  }
  res.json(meets);
}));

app.post('/api/groups/:id/meets', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can post a meet.' });
  const body = req.body || {};
  const title = parseMeetTitle(body.title);
  if (title === undefined) return res.status(400).json({ error: 'Give the meet a title between 3 and 100 characters.' });
  const meetAt = parseMeetAt(body.meet_at);
  if (meetAt === undefined) return res.status(400).json({ error: 'Pick a date and time in the future for the meet.' });
  const location = parseMeetLocation(body.location);
  if (location === undefined) return res.status(400).json({ error: 'Add a location for the meet (up to 200 characters).' });
  const description = parseMeetDescription(body.description);
  if (description === undefined) return res.status(400).json({ error: 'Keep the meet details under 1000 characters.' });
  if (!meetCreateAllowed(req.user.id)) return res.status(429).json({ error: 'Too many meets posted — please wait a while and try again.' });
  const { rows } = await pool.query(
    `INSERT INTO group_meets (group_id, created_by, title, meet_at, location, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, group_id, title, meet_at, location, description, created_at, updated_at`,
    [groupId, req.user.id, title, meetAt, location, description]);
  res.status(201).json(meetJson({ ...rows[0], posted_by_username: req.user.username || null }));
}));

app.patch('/api/groups/:id/meets/:meetId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const meetId = Number(req.params.meetId);
  if (!groupId || !meetId) return res.status(404).json({ error: 'Meet not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can edit a meet.' });
  const { rows } = await pool.query(
    'SELECT * FROM group_meets WHERE id = $1 AND group_id = $2', [meetId, groupId]);
  if (!rows[0]) return res.status(404).json({ error: 'Meet not found.' });
  const existing = rows[0];
  const body = req.body || {};
  const title = body.title === undefined ? existing.title : parseMeetTitle(body.title);
  if (title === undefined) return res.status(400).json({ error: 'Give the meet a title between 3 and 100 characters.' });
  const meetAt = body.meet_at === undefined ? existing.meet_at : parseMeetAt(body.meet_at);
  if (meetAt === undefined) return res.status(400).json({ error: 'Pick a date and time in the future for the meet.' });
  const location = body.location === undefined ? existing.location : parseMeetLocation(body.location);
  if (location === undefined) return res.status(400).json({ error: 'Add a location for the meet (up to 200 characters).' });
  const description = body.description === undefined ? existing.description : parseMeetDescription(body.description);
  if (description === undefined) return res.status(400).json({ error: 'Keep the meet details under 1000 characters.' });
  const { rows: updated } = await pool.query(
    `UPDATE group_meets SET title = $1, meet_at = $2, location = $3, description = $4, updated_at = NOW()
     WHERE id = $5 AND group_id = $6
     RETURNING id, group_id, title, meet_at, location, description, created_at, updated_at`,
    [title, meetAt instanceof Date ? meetAt.toISOString() : meetAt, location, description, meetId, groupId]);
  res.json(meetJson({ ...updated[0], posted_by_username: req.user.username || null }));
}));

app.delete('/api/groups/:id/meets/:meetId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const meetId = Number(req.params.meetId);
  if (!groupId || !meetId) return res.status(404).json({ error: 'Meet not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can delete a meet.' });
  const { rowCount } = await pool.query(
    'DELETE FROM group_meets WHERE id = $1 AND group_id = $2', [meetId, groupId]);
  if (!rowCount) return res.status(404).json({ error: 'Meet not found.' });
  res.json({ deleted: true, id: meetId });
}));

// ---- Meet RSVPs (attendance answers, any signed-in user) ----
// Anyone signed in who can view the group (member or not, same
// as meet visibility) can answer Going / Maybe / Can't make it on
// a meet. One answer per user per meet — posting again switches
// it, and DELETE clears it. Past meets don't accept new RSVPs.
// RSVPs are removed automatically when their meet (or group) is
// deleted, via ON DELETE CASCADE on meet_id.
app.post('/api/groups/:id/meets/:meetId/rsvp', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const meetId = Number(req.params.meetId);
  if (!groupId || !meetId) return res.status(404).json({ error: 'Meet not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rows: meetRows } = await pool.query(
    'SELECT id, meet_at FROM group_meets WHERE id = $1 AND group_id = $2', [meetId, groupId]);
  if (!meetRows[0]) return res.status(404).json({ error: 'Meet not found.' });
  if (new Date(meetRows[0].meet_at).getTime() <= Date.now()) {
    return res.status(400).json({ error: 'This meet has already happened — RSVPs are closed.' });
  }
  const status = parseRsvpStatus((req.body || {}).status);
  if (status === undefined) return res.status(400).json({ error: 'Pick Going, Maybe or Can’t make it.' });
  await pool.query(
    `INSERT INTO meet_rsvps (meet_id, user_id, status) VALUES ($1, $2, $3)
     ON CONFLICT (meet_id, user_id) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()`,
    [meetId, req.user.id, status]);
  res.json({ meet_id: meetId, ...(await getMeetRsvpSummary(meetId, req.user.id)) });
}));

app.delete('/api/groups/:id/meets/:meetId/rsvp', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const meetId = Number(req.params.meetId);
  if (!groupId || !meetId) return res.status(404).json({ error: 'Meet not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rows: meetRows } = await pool.query(
    'SELECT id FROM group_meets WHERE id = $1 AND group_id = $2', [meetId, groupId]);
  if (!meetRows[0]) return res.status(404).json({ error: 'Meet not found.' });
  const { rowCount } = await pool.query(
    'DELETE FROM meet_rsvps WHERE meet_id = $1 AND user_id = $2', [meetId, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'You haven’t RSVP’d to this meet.' });
  res.json({ meet_id: meetId, ...(await getMeetRsvpSummary(meetId, req.user.id)) });
}));

// ---- Group announcements (general announcements, admin only) ----
// Same admin rule and access pattern as meets: only the group's
// creator can post, edit or delete one; every signed-in user who
// opens the group can see them, members and non-members alike,
// newest first. A general announcement is a title and a message —
// no date or location, just the time it was posted.
app.get('/api/groups/:id/announcements', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  if (!(await groupById(groupId))) return res.status(404).json({ error: 'Group not found.' });
  const { rows } = await pool.query(
    `SELECT ga.id, ga.group_id, ga.title, ga.body,
            ga.created_at, ga.updated_at, u.username AS posted_by_username
     FROM group_announcements ga LEFT JOIN users u ON u.id = ga.created_by
     WHERE ga.group_id = $1
     ORDER BY ga.created_at DESC, ga.id DESC`,
    [groupId]);
  res.json(rows.map(announcementJson));
}));

app.post('/api/groups/:id/announcements', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  if (!groupId) return res.status(404).json({ error: 'Group not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can post an announcement.' });
  const body = req.body || {};
  const title = parseAnnouncementTitle(body.title);
  if (title === undefined) return res.status(400).json({ error: 'Give the announcement a title between 3 and 100 characters.' });
  const announcementBody = parseAnnouncementBody(body.body);
  if (announcementBody === undefined) return res.status(400).json({ error: 'Write a message for the announcement (up to 2000 characters).' });
  if (!announcementCreateAllowed(req.user.id)) return res.status(429).json({ error: 'Too many announcements posted — please wait a while and try again.' });
  const { rows } = await pool.query(
    `INSERT INTO group_announcements (group_id, created_by, title, body)
     VALUES ($1, $2, $3, $4)
     RETURNING id, group_id, title, body, created_at, updated_at`,
    [groupId, req.user.id, title, announcementBody]);
  res.status(201).json(announcementJson({ ...rows[0], posted_by_username: req.user.username || null }));
}));

app.patch('/api/groups/:id/announcements/:announcementId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const announcementId = Number(req.params.announcementId);
  if (!groupId || !announcementId) return res.status(404).json({ error: 'Announcement not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can edit an announcement.' });
  const { rows } = await pool.query(
    'SELECT * FROM group_announcements WHERE id = $1 AND group_id = $2', [announcementId, groupId]);
  if (!rows[0]) return res.status(404).json({ error: 'Announcement not found.' });
  const existing = rows[0];
  const body = req.body || {};
  const title = body.title === undefined ? existing.title : parseAnnouncementTitle(body.title);
  if (title === undefined) return res.status(400).json({ error: 'Give the announcement a title between 3 and 100 characters.' });
  const announcementBody = body.body === undefined ? existing.body : parseAnnouncementBody(body.body);
  if (announcementBody === undefined) return res.status(400).json({ error: 'Write a message for the announcement (up to 2000 characters).' });
  const { rows: updated } = await pool.query(
    `UPDATE group_announcements SET title = $1, body = $2, updated_at = NOW()
     WHERE id = $3 AND group_id = $4
     RETURNING id, group_id, title, body, created_at, updated_at`,
    [title, announcementBody, announcementId, groupId]);
  res.json(announcementJson({ ...updated[0], posted_by_username: req.user.username || null }));
}));

app.delete('/api/groups/:id/announcements/:announcementId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const groupId = Number(req.params.id);
  const announcementId = Number(req.params.announcementId);
  if (!groupId || !announcementId) return res.status(404).json({ error: 'Announcement not found.' });
  const group = await groupById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (!isGroupAdmin(group, req.user.id)) return res.status(403).json({ error: 'Only the group admin (the person who created the group) can delete an announcement.' });
  const { rowCount } = await pool.query(
    'DELETE FROM group_announcements WHERE id = $1 AND group_id = $2', [announcementId, groupId]);
  if (!rowCount) return res.status(404).json({ error: 'Announcement not found.' });
  res.json({ deleted: true, id: announcementId });
}));

app.get('/api/follows/:carId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = Number(req.params.carId);
  const car = await ownCar(req.user.id, carId);
  if (!car) {
    const shared = await visibleSharedCar(carId);
    if (!shared) return res.status(404).json({ error: 'This build is not shared (any more).' });
  }
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM follows WHERE car_id = $1', [carId]);
  const { rows: mine } = await pool.query(
    'SELECT id FROM follows WHERE follower_user_id = $1 AND car_id = $2', [req.user.id, carId]);
  res.json({ car_id: carId, following: !!mine[0], follower_count: countRows[0].n });
}));

app.post('/api/follows/:carId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = Number(req.params.carId);
  const own = await ownCar(req.user.id, carId);
  if (own) return res.status(400).json({ error: 'That is your own build — you already see it in your garage.' });
  const shared = await visibleSharedCar(carId);
  if (!shared) return res.status(404).json({ error: 'This build is not shared (any more).' });
  await pool.query(
    'INSERT INTO follows (follower_user_id, car_id) VALUES ($1, $2) ON CONFLICT (follower_user_id, car_id) DO NOTHING',
    [req.user.id, carId]);
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM follows WHERE car_id = $1', [carId]);
  res.status(201).json({ car_id: carId, following: true, follower_count: countRows[0].n });
}));

app.delete('/api/follows/:carId', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = Number(req.params.carId);
  await pool.query(
    'DELETE FROM follows WHERE follower_user_id = $1 AND car_id = $2', [req.user.id, carId]);
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM follows WHERE car_id = $1', [carId]);
  res.json({ car_id: carId, following: false, follower_count: countRows[0].n });
}));

app.get('/api/cars/:id/followers', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCar(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  const { rows } = await pool.query(
    `SELECT u.username, f.created_at AS followed_at
     FROM follows f JOIN users u ON u.id = f.follower_user_id
     WHERE f.car_id = $1 ORDER BY f.created_at ASC, f.id ASC`, [req.params.id]);
  // Only @usernames (or null for users who have not picked one) —
  // the owner's own view is the one place follower emails are never
  // needed, so they are not returned at all.
  res.json({ car_id: car.id, follower_count: rows.length, followers: rows.map((r) => r.username || null) });
}));

// ---- User lookup: find a user by @username, view their public profile --
// Signed-in only. Lookup is by username only — never by email — and
// returns only public info: the @username, the social links they
// chose to add on their My Profile page, and their currently shared
// builds (with fitted / follower counts and a share link). Private /
// unshared cars, emails, user_ids, maintenance, costs and order
// details are never returned. Search needs at least 2 characters, is
// capped at 10 results, and is rate-limited (30 searches per user per
// minute) so it cannot be used to enumerate all users or harvest
// emails — there is no endpoint that lists users.
const userSearchRate = new Map(); // userId -> [timestamps]
function userSearchAllowed(userId) {
  const now = Date.now();
  const recent = (userSearchRate.get(userId) || []).filter((t) => now - t < 60000);
  if (recent.length >= 30) return false;
  recent.push(now);
  userSearchRate.set(userId, recent);
  return true;
}
function cleanLookupQuery(v) {
  if (v === '' || v === null || v === undefined) return null;
  return String(v).trim().replace(/^@/, '').toLowerCase();
}
function escapeLike(s) {
  return s.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

app.get('/api/users/search', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const q = cleanLookupQuery(req.query.q);
  if (!q || q.length < 2) return res.status(400).json({ error: 'Type at least 2 characters of a username.' });
  if (!userSearchAllowed(req.user.id)) return res.status(429).json({ error: 'Too many searches — please wait a minute and try again.' });
  const { rows } = await pool.query(
    `SELECT u.username,
            (SELECT COUNT(*)::int FROM cars c WHERE c.user_id = u.id AND c.shared = TRUE) AS shared_builds
     FROM users u
     WHERE u.username IS NOT NULL AND lower(u.username) LIKE $1 ESCAPE '\\'
     ORDER BY u.username ASC
     LIMIT 10`,
    ['%' + escapeLike(q) + '%']);
  // Only @username + shared-build count — no email, no user_id.
  res.json(rows.map((r) => ({ username: r.username, shared_builds: r.shared_builds })));
}));

app.get('/api/users/:username', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const username = cleanLookupQuery(req.params.username);
  if (!username || parseUsername(username) === undefined) return res.status(404).json({ error: 'No user found.' });
  const { rows } = await pool.query(
    'SELECT username, social_links FROM users WHERE lower(username) = $1', [username]);
  if (!rows[0]) return res.status(404).json({ error: 'No user found.' });
  const found = rows[0].username;
  const socials = cleanStoredSocials(rows[0].social_links);
  const { rows: builds } = await pool.query(
    `SELECT c.id, c.make, c.model, c.year, c.trim, c.engine_type, c.induction, c.power_ps,
            c.colour, c.share_token, c.created_at,
            ${COVER_PHOTO_SQL},
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id AND p.status = 'fitted') AS fitted_count,
            (SELECT COUNT(*)::int FROM parts p WHERE p.car_id = c.id) AS parts_count,
            (SELECT COUNT(*)::int FROM follows f WHERE f.car_id = c.id) AS follower_count,
            EXISTS (SELECT 1 FROM follows f WHERE f.car_id = c.id AND f.follower_user_id = $2) AS following
     FROM cars c
     WHERE c.user_id = (SELECT id FROM users WHERE lower(username) = $1) AND c.shared = TRUE
     ORDER BY c.created_at DESC, c.id DESC`,
    [username, req.user.id]);
  // Only shared builds, with a share link — never private cars, and
  // never the owner's email or user_id. Social links are the ones
  // the user chose to add on their My Profile page — only links
  // they set are included.
  res.json({
    username: found,
    socials,
    shared_builds: builds.map(({ share_token, ...b }) => ({
      ...b,
      share_path: share_token ? `/share/${share_token}` : null,
    })),
  });
}));

// ---- Admin: visitor stats (admin only) ---------------------------------
// Total visits = every logged page load, all time — logged page loads
// are signed-in users only, so signed-out / guest / share-link visits
// are never counted. Unique visitors = distinct signed-in accounts
// (distinct user_id), so repeat visits from the same account count
// once. "This month" means the current calendar month in the database
// server's timezone (UTC on Railway). Monthly breakdown covers the
// last 12 months, newest first. The visitor list is grouped by
// signed-in account — one row per visitor email, with how many times
// they have visited in total and when they last visited — sorted by
// visit count descending, then by last visit. It is not a row per
// page load: one visitor who loaded 30 pages appears once, with
// visits = 30. All four queries filter to user_id IS NOT NULL, so
// any pre-change guest rows (logged before visits became signed-in
// only) are excluded from the totals. No visitor hashes and no IPs
// are ever returned.
app.get('/api/admin/stats', dbRequired, requireAdmin, asyncHandler(async (req, res) => {
  const [total, thisMonth, monthly, visitors] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS visits, COUNT(DISTINCT user_id)::int AS uniques FROM visits WHERE user_id IS NOT NULL`),
    pool.query(`SELECT COUNT(*)::int AS visits, COUNT(DISTINCT user_id)::int AS uniques
                FROM visits WHERE user_id IS NOT NULL AND visited_at >= date_trunc('month', NOW())`),
    pool.query(`SELECT to_char(date_trunc('month', visited_at), 'YYYY-MM') AS month,
                       COUNT(*)::int AS visits,
                       COUNT(DISTINCT user_id)::int AS uniques
                FROM visits
                WHERE user_id IS NOT NULL
                GROUP BY date_trunc('month', visited_at)
                ORDER BY date_trunc('month', visited_at) DESC
                LIMIT 12`),
    pool.query(`SELECT u.email AS visitor_email, u.username AS visitor_username,
                       COUNT(*)::int AS visits,
                       MAX(v.visited_at) AS last_visit,
                       MIN(v.visited_at) AS first_visit
                FROM visits v JOIN users u ON u.id = v.user_id
                WHERE v.user_id IS NOT NULL
                GROUP BY u.id, u.email, u.username
                ORDER BY visits DESC, last_visit DESC
                LIMIT 50`),
  ]);
  res.json({
    total_visits: total.rows[0].visits,
    total_unique_visitors: total.rows[0].uniques,
    this_month_visits: thisMonth.rows[0].visits,
    this_month_unique_visitors: thisMonth.rows[0].uniques,
    monthly: monthly.rows,
    visitors: visitors.rows,
  });
}));

// ---- Feedback (signed-in users send; admin only lists) ------------------
// POST /api/feedback: type must be Bug / Idea / Other, message is
// required (max 2000 chars), contact is optional (max 200 chars —
// only if the user wants a reply). No IP address is stored with
// feedback. GET /api/admin/feedback returns the 100 most recent
// entries with type, message, contact, date and the sender's email —
// no IPs, no hashes.
const FEEDBACK_TYPES = ['Bug', 'Idea', 'Other'];
app.post('/api/feedback', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const type = String(b.type || '').trim();
  const message = String(b.message || '').trim();
  const contact = toStrOrNull(b.contact);
  if (!FEEDBACK_TYPES.includes(type)) return res.status(400).json({ error: 'Pick a feedback type: Bug, Idea or Other.' });
  if (!message) return res.status(400).json({ error: 'Write a message first.' });
  if (message.length > 2000) return res.status(400).json({ error: 'Message is too long — keep it under 2000 characters.' });
  if (contact && contact.length > 200) return res.status(400).json({ error: 'Contact is too long — keep it under 200 characters.' });
  const { rows } = await pool.query(
    `INSERT INTO feedback (user_id, type, message, contact)
     VALUES ($1, $2, $3, $4) RETURNING id, type, message, contact, created_at`,
    [req.user.id, type, message, contact]
  );
  res.status(201).json(rows[0]);
}));

app.get('/api/admin/feedback', dbRequired, requireAdmin, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT f.id, f.type, f.message, f.contact, f.created_at, u.email AS user_email, u.username AS user_username
     FROM feedback f JOIN users u ON u.id = f.user_id
     ORDER BY f.created_at DESC, f.id DESC LIMIT 100`
  );
  res.json(rows);
}));

// ---- Cars (owner only) ----------------------------------------------------
app.get('/api/cars', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  // cover_photo_id is the first photo of the car (its cover image);
  // the binary itself is never included in the list response.
  const { rows } = await pool.query(
    `SELECT c.*, ${COVER_PHOTO_SQL},
       (SELECT COUNT(*)::int FROM comments WHERE car_id = c.id) AS comment_count
     FROM cars c WHERE user_id = $1 ORDER BY created_at ASC, id ASC`, [req.user.id]);
  res.json(rows);
}));

app.post('/api/cars', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { make, model, year, trim, engine_type, induction, power_ps, registration, colour, notes } = req.body || {};
  if (!make || !model) return res.status(400).json({ error: 'Choose a make and model for the car.' });
  const powerPs = parsePowerPs(power_ps);
  if (powerPs === undefined) return res.status(400).json({ error: 'Power must be a whole number of PS between 1 and 2000.' });
  // MOT expiry / tax due dates from a DVLA lookup (sent by the
  // frontend when a lookup ran before saving). Dates are only ever
  // stored when DVLA returned them — never invented.
  const motExpiry = toStrOrNull(req.body.mot_expiry_date);
  const taxDue = toStrOrNull(req.body.tax_due_date);
  if ((motExpiry && !validDate(motExpiry)) || (taxDue && !validDate(taxDue))) {
    return res.status(400).json({ error: 'MOT expiry and tax due dates must be dates (YYYY-MM-DD).' });
  }
  const { rows } = await pool.query(
    `INSERT INTO cars (user_id, make, model, year, trim, engine_type, induction, power_ps, registration, colour, notes, mot_expiry_date, tax_due_date)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [req.user.id, String(make).trim(), String(model).trim(), toIntOrNull(year), toStrOrNull(trim), toStrOrNull(engine_type), toStrOrNull(induction), powerPs, toStrOrNull(registration), toStrOrNull(colour), toStrOrNull(notes), motExpiry, taxDue]
  );
  res.status(201).json(rows[0]);
}));

app.patch('/api/cars/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.id);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const b = req.body || {};
  const powerPs = b.power_ps !== undefined ? parsePowerPs(b.power_ps) : c.power_ps;
  if (powerPs === undefined) return res.status(400).json({ error: 'Power must be a whole number of PS between 1 and 2000.' });
  // MOT expiry / tax due dates from a DVLA lookup (or a refresh).
  // Only stored when DVLA returned them — never invented. Sending
  // null clears a stored date.
  const motExpiry = b.mot_expiry_date !== undefined ? toStrOrNull(b.mot_expiry_date) : (c.mot_expiry_date instanceof Date ? c.mot_expiry_date.toISOString().slice(0, 10) : c.mot_expiry_date);
  const taxDue = b.tax_due_date !== undefined ? toStrOrNull(b.tax_due_date) : (c.tax_due_date instanceof Date ? c.tax_due_date.toISOString().slice(0, 10) : c.tax_due_date);
  if ((motExpiry && !validDate(motExpiry)) || (taxDue && !validDate(taxDue))) {
    return res.status(400).json({ error: 'MOT expiry and tax due dates must be dates (YYYY-MM-DD).' });
  }
  const { rows } = await pool.query(
    `UPDATE cars SET make = $2, model = $3, year = $4, trim = $5,
       engine_type = $6, induction = $7, power_ps = $8, registration = $9, colour = $10, notes = $11,
       mot_expiry_date = $12, tax_due_date = $13 WHERE id = $1 RETURNING *`,
    [req.params.id,
     b.make !== undefined ? String(b.make).trim() : c.make,
     b.model !== undefined ? String(b.model).trim() : c.model,
     b.year !== undefined ? toIntOrNull(b.year) : c.year,
     b.trim !== undefined ? toStrOrNull(b.trim) : c.trim,
     b.engine_type !== undefined ? toStrOrNull(b.engine_type) : c.engine_type,
     b.induction !== undefined ? toStrOrNull(b.induction) : c.induction,
     powerPs,
     b.registration !== undefined ? toStrOrNull(b.registration) : c.registration,
     b.colour !== undefined ? toStrOrNull(b.colour) : c.colour,
     b.notes !== undefined ? toStrOrNull(b.notes) : c.notes,
     motExpiry, taxDue]
  );
  res.json(rows[0]);
}));

app.delete('/api/cars/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.id);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  await pool.query('DELETE FROM cars WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Sharing controls (owner only) ---------------------------------------
app.post('/api/cars/:id/share', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.id);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const token = crypto.randomBytes(24).toString('hex');
  const { rows } = await pool.query(
    'UPDATE cars SET shared = TRUE, share_token = $2 WHERE id = $1 RETURNING *',
    [req.params.id, token]
  );
  res.json({ shared: true, share_token: rows[0].share_token, share_path: `/share/${token}` });
}));

app.post('/api/cars/:id/unshare', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.id);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  await pool.query('UPDATE cars SET shared = FALSE, share_token = NULL WHERE id = $1', [req.params.id]);
  res.json({ shared: false });
}));

app.post('/api/cars/:id/regenerate-share', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.id);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  if (!c.shared) return res.status(400).json({ error: 'Sharing is off for this car. Turn sharing on first.' });
  const token = crypto.randomBytes(24).toString('hex');
  const { rows } = await pool.query(
    'UPDATE cars SET share_token = $2 WHERE id = $1 RETURNING *',
    [req.params.id, token]
  );
  res.json({ shared: true, share_token: rows[0].share_token, share_path: `/share/${token}` });
}));

// ---- Parts (owner only) ---------------------------------------------------
app.get('/api/cars/:carId/parts', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows } = await pool.query(
    'SELECT * FROM parts WHERE car_id = $1 ORDER BY created_at DESC, id DESC', [req.params.carId]);
  res.json(rows);
}));

app.post('/api/cars/:carId/parts', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Give the part a name.' });
  if (b.status && !PART_STATUSES.includes(b.status)) return res.status(400).json({ error: "That status isn't recognised." });
  const status = b.status || 'watching';
  // A part can only be linked to a plan on this same car.
  if (b.plan_id) {
    const plan = await pool.query('SELECT id FROM plans WHERE id = $1 AND car_id = $2', [b.plan_id, req.params.carId]);
    if (!plan.rows[0]) return res.status(400).json({ error: "That plan doesn't belong to this car." });
  }
  const { rows } = await pool.query(
    `INSERT INTO parts (car_id, name, category, price_pence, seller, order_ref, tracking_ref,
       status, date_ordered, date_delivered, date_fitted, notes, plan_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [req.params.carId, String(b.name).trim(), toStrOrNull(b.category), toIntOrNull(b.price_pence),
     toStrOrNull(b.seller), toStrOrNull(b.order_ref), toStrOrNull(b.tracking_ref), status,
     toStrOrNull(b.date_ordered), toStrOrNull(b.date_delivered), toStrOrNull(b.date_fitted),
     toStrOrNull(b.notes), toIntOrNull(b.plan_id)]
  );
  res.status(201).json(rows[0]);
}));

app.post('/api/cars/:carId/parts/bulk', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const list = (req.body || {}).parts;
  if (!Array.isArray(list) || !list.length) return res.status(400).json({ error: 'Send a list of parts to import.' });
  if (list.length > 100) return res.status(400).json({ error: 'Import at most 100 parts at a time.' });
  // Validate everything up front so a bad row never half-imports the list.
  const clean = [];
  for (const item of list) {
    const b = item || {};
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) return res.status(400).json({ error: 'Every part needs a name.' });
    const status = b.status || 'watching';
    if (!PART_STATUSES.includes(status)) return res.status(400).json({ error: "That status isn't recognised." });
    const price = toIntOrNull(b.price_pence);
    if (price !== null && (!Number.isFinite(price) || price < 0)) return res.status(400).json({ error: 'Prices must be £0 or more.' });
    clean.push({ name, category: toStrOrNull(b.category), price_pence: price, status });
  }
  const rows = [];
  for (const p of clean) {
    const { rows: inserted } = await pool.query(
      `INSERT INTO parts (car_id, name, category, price_pence, status)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.params.carId, p.name, p.category, p.price_pence, p.status]);
    rows.push(inserted[0]);
  }
  // Imported parts are never linked to a plan, and no seller, order ref,
  // tracking ref or dates are invented — only what was in the pasted list.
  res.status(201).json({ added: rows.length, parts: rows });
}));

app.patch('/api/parts/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const car = await ownCarForPart(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Part not found.' });
  const cur = await pool.query('SELECT * FROM parts WHERE id = $1', [req.params.id]);
  const p = cur.rows[0];
  const status = b.status || p.status;
  if (!PART_STATUSES.includes(status)) return res.status(400).json({ error: "That status isn't recognised." });
  if (b.plan_id !== undefined && b.plan_id !== null) {
    const plan = await pool.query('SELECT id FROM plans WHERE id = $1 AND car_id = $2', [b.plan_id, car.id]);
    if (!plan.rows[0]) return res.status(400).json({ error: "That plan doesn't belong to this car." });
  }
  // Stamp the matching date automatically when a status is reached.
  const dateOrdered = b.date_ordered !== undefined ? toStrOrNull(b.date_ordered)
    : (status === 'ordered' && !p.date_ordered ? today() : p.date_ordered);
  const dateDelivered = b.date_delivered !== undefined ? toStrOrNull(b.date_delivered)
    : (status === 'delivered' && !p.date_delivered ? today() : p.date_delivered);
  const dateFitted = b.date_fitted !== undefined ? toStrOrNull(b.date_fitted)
    : (status === 'fitted' && !p.date_fitted ? today() : p.date_fitted);
  const { rows } = await pool.query(
    `UPDATE parts SET
       name = $2, category = $3, price_pence = $4, seller = $5, order_ref = $6,
       tracking_ref = $7, status = $8, date_ordered = $9, date_delivered = $10,
       date_fitted = $11, notes = $12, plan_id = $13, updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [req.params.id, b.name !== undefined ? String(b.name).trim() : p.name,
     b.category !== undefined ? toStrOrNull(b.category) : p.category,
     b.price_pence !== undefined ? toIntOrNull(b.price_pence) : p.price_pence,
     b.seller !== undefined ? toStrOrNull(b.seller) : p.seller,
     b.order_ref !== undefined ? toStrOrNull(b.order_ref) : p.order_ref,
     b.tracking_ref !== undefined ? toStrOrNull(b.tracking_ref) : p.tracking_ref,
     status, dateOrdered, dateDelivered, dateFitted,
     b.notes !== undefined ? toStrOrNull(b.notes) : p.notes,
     b.plan_id !== undefined ? toIntOrNull(b.plan_id) : p.plan_id]
  );
  res.json(rows[0]);
}));

app.delete('/api/parts/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForPart(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Part not found.' });
  await pool.query('DELETE FROM parts WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Plans (owner only) ---------------------------------------------------
app.get('/api/cars/:carId/plans', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows } = await pool.query(
    'SELECT * FROM plans WHERE car_id = $1 ORDER BY created_at ASC, id ASC', [req.params.carId]);
  res.json(rows);
}));

app.post('/api/cars/:carId/plans', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Give the plan a title.' });
  if (b.status && !PLAN_STATUSES.includes(b.status)) return res.status(400).json({ error: "That status isn't recognised." });
  const { rows } = await pool.query(
    `INSERT INTO plans (car_id, title, category, priority, est_cost_pence, target_date, status, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.params.carId, String(b.title).trim(), toStrOrNull(b.category), b.priority || 'Medium',
     toIntOrNull(b.est_cost_pence), toStrOrNull(b.target_date), b.status || 'Idea', toStrOrNull(b.notes)]
  );
  res.status(201).json(rows[0]);
}));

app.patch('/api/plans/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const car = await ownCarForPlan(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Plan not found.' });
  const cur = await pool.query('SELECT * FROM plans WHERE id = $1', [req.params.id]);
  const p = cur.rows[0];
  if (b.status && !PLAN_STATUSES.includes(b.status)) return res.status(400).json({ error: "That status isn't recognised." });
  const { rows } = await pool.query(
    `UPDATE plans SET title = $2, category = $3, priority = $4, est_cost_pence = $5,
       target_date = $6, status = $7, notes = $8 WHERE id = $1 RETURNING *`,
    [req.params.id, b.title !== undefined ? String(b.title).trim() : p.title,
     b.category !== undefined ? toStrOrNull(b.category) : p.category,
     b.priority !== undefined ? b.priority : p.priority,
     b.est_cost_pence !== undefined ? toIntOrNull(b.est_cost_pence) : p.est_cost_pence,
     b.target_date !== undefined ? toStrOrNull(b.target_date) : p.target_date,
     b.status !== undefined ? b.status : p.status,
     b.notes !== undefined ? toStrOrNull(b.notes) : p.notes]
  );
  res.json(rows[0]);
}));

app.delete('/api/plans/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForPlan(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Plan not found.' });
  await pool.query('DELETE FROM plans WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Maintenance (owner only) -------------------------------------------
// Oil changes, services, MOTs and other upkeep, per car. Ownership is
// checked through the car on every call — a signed-in user can only
// list, add, edit or delete records on their own cars, and an
// unauthenticated request gets 401 from requireAuth. Records are
// never included in the public share view (see /api/share/:token,
// which does not query this table at all).
function validateMaintenanceBody(b) {
  const type = String(b.type || '').trim();
  if (!MAINTENANCE_TYPES.includes(type)) return { error: 'Pick a maintenance type: ' + MAINTENANCE_TYPES.join(', ') + '.' };
  if (!validDate(b.date)) return { error: 'Enter the date the work was done (YYYY-MM-DD).' };
  const mileage = parseMileage(b.mileage);
  if (mileage === undefined) return { error: 'Mileage must be a whole number of miles, 0–2,000,000.' };
  const costPence = parseCostPence(b.cost_pence);
  if (costPence === undefined) return { error: 'Cost must be a whole number of pence, 0 or more.' };
  if (b.next_due_date !== undefined && b.next_due_date !== null && b.next_due_date !== '' && !validDate(b.next_due_date)) {
    return { error: 'Next due date must be a date (YYYY-MM-DD).' };
  }
  const nextDueMileage = parseMileage(b.next_due_mileage);
  if (nextDueMileage === undefined) return { error: 'Next due mileage must be a whole number of miles, 0–2,000,000.' };
  const oilType = toStrOrNull(b.oil_type);
  if (oilType && oilType.length > 60) return { error: 'Oil grade is too long — keep it under 60 characters.' };
  return {
    values: {
      type,
      date: b.date,
      mileage,
      oil_type: oilType,
      oil_filter: toStrOrNull(b.oil_filter),
      parts_used: toStrOrNull(b.parts_used),
      cost_pence: costPence,
      garage: toStrOrNull(b.garage),
      notes: toStrOrNull(b.notes),
      next_due_date: toStrOrNull(b.next_due_date),
      next_due_mileage: nextDueMileage,
    },
  };
}

app.get('/api/cars/:carId/maintenance', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows } = await pool.query(
    'SELECT * FROM maintenance WHERE car_id = $1 ORDER BY date DESC, id DESC', [req.params.carId]);
  res.json(rows);
}));

app.post('/api/cars/:carId/maintenance', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { values, error } = validateMaintenanceBody(req.body || {});
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `INSERT INTO maintenance (car_id, type, date, mileage, oil_type, oil_filter,
       parts_used, cost_pence, garage, notes, next_due_date, next_due_mileage)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [req.params.carId, values.type, values.date, values.mileage, values.oil_type,
     values.oil_filter, values.parts_used, values.cost_pence, values.garage,
     values.notes, values.next_due_date, values.next_due_mileage]
  );
  res.status(201).json(rows[0]);
}));

app.patch('/api/maintenance/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForMaintenance(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Maintenance record not found.' });
  const cur = await pool.query('SELECT * FROM maintenance WHERE id = $1', [req.params.id]);
  const m = cur.rows[0];
  const b = req.body || {};
  // Validate the merged record, so a partial update cannot smuggle in
  // an invalid type, date or mileage.
  const merged = {
    type: b.type !== undefined ? b.type : m.type,
    date: b.date !== undefined ? b.date : m.date,
    mileage: b.mileage !== undefined ? b.mileage : m.mileage,
    oil_type: b.oil_type !== undefined ? b.oil_type : m.oil_type,
    oil_filter: b.oil_filter !== undefined ? b.oil_filter : m.oil_filter,
    parts_used: b.parts_used !== undefined ? b.parts_used : m.parts_used,
    cost_pence: b.cost_pence !== undefined ? b.cost_pence : m.cost_pence,
    garage: b.garage !== undefined ? b.garage : m.garage,
    notes: b.notes !== undefined ? b.notes : m.notes,
    next_due_date: b.next_due_date !== undefined ? b.next_due_date : m.next_due_date,
    next_due_mileage: b.next_due_mileage !== undefined ? b.next_due_mileage : m.next_due_mileage,
  };
  // Postgres returns DATE columns as ISO timestamps — normalise the
  // stored dates back to YYYY-MM-DD for validation.
  if (merged.date instanceof Date) merged.date = merged.date.toISOString().slice(0, 10);
  if (merged.next_due_date instanceof Date) merged.next_due_date = merged.next_due_date.toISOString().slice(0, 10);
  const { values, error } = validateMaintenanceBody(merged);
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `UPDATE maintenance SET type = $2, date = $3, mileage = $4, oil_type = $5,
       oil_filter = $6, parts_used = $7, cost_pence = $8, garage = $9,
       notes = $10, next_due_date = $11, next_due_mileage = $12
     WHERE id = $1 RETURNING *`,
    [req.params.id, values.type, values.date, values.mileage, values.oil_type,
     values.oil_filter, values.parts_used, values.cost_pence, values.garage,
     values.notes, values.next_due_date, values.next_due_mileage]
  );
  res.json(rows[0]);
}));

app.delete('/api/maintenance/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForMaintenance(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Maintenance record not found.' });
  await pool.query('DELETE FROM maintenance WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Reminders (owner only) -------------------------------------------
// MOT / tax / service reminders, per car. Manual reminders live in
// the reminders table; MOT and tax dates pulled in from a DVLA lookup
// are stored on the car itself (mot_expiry_date / tax_due_date) and
// the next service due date lives on the latest maintenance record —
// both are surfaced as reminders by GET below, so they can never be
// duplicated by a lookup. A derived reminder is hidden when the
// owner already has a manual reminder of the same type with the same
// due date. Derived reminders cannot be marked done or deleted (they
// disappear when the stored date changes or the maintenance record
// is edited/deleted); the owner can add a manual one instead.
// Reminders are never included in the public share view (see
// /api/share/:token, which does not query this table or the car's
// MOT/tax dates at all) or in the Feed.
const REMINDER_TYPES = ['MOT', 'Tax', 'Service', 'Other'];
function ownCarForReminder(userId, reminderId) {
  return pool.query(
    `SELECT c.* FROM reminders r JOIN cars c ON c.id = r.car_id
     WHERE r.id = $1 AND c.user_id = $2`, [reminderId, userId])
    .then(({ rows }) => rows[0] || null);
}
function validateReminderBody(b) {
  const type = String(b.type || '').trim();
  if (!REMINDER_TYPES.includes(type)) return { error: 'Pick a reminder type: ' + REMINDER_TYPES.join(', ') + '.' };
  if (!validDate(b.due_date)) return { error: 'Enter the due date (YYYY-MM-DD).' };
  const mileage = parseMileage(b.mileage);
  if (mileage === undefined) return { error: 'Mileage must be a whole number of miles, 0–2,000,000.' };
  const note = toStrOrNull(b.note);
  if (note && note.length > 200) return { error: 'Note is too long — keep it under 200 characters.' };
  const done = b.done === undefined ? undefined : b.done === true || b.done === 'true';
  return { values: { type, due_date: b.due_date, mileage, note, done } };
}
// Builds the reminder list for one car: manual rows plus derived
// ones (DVLA MOT/tax dates on the car, next service due from
// Maintenance). Derived rows are skipped when a manual reminder of
// the same type has the same due date. Dates come back from Postgres
// as ISO timestamps — normalised to YYYY-MM-DD here.
function buildReminderList(car, manualRows, latestMaint) {
  const dateStr = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : (d ? String(d).slice(0, 10) : null));
  const manual = manualRows.map((r) => ({
    id: r.id, type: r.type, due_date: dateStr(r.due_date), mileage: r.mileage,
    note: r.note, done: !!r.done, source: 'manual',
  }));
  const hasManual = (type, dueDate) => manual.some((r) => r.type === type && r.due_date === dueDate);
  const derived = [];
  const motDue = dateStr(car.mot_expiry_date);
  if (motDue && !hasManual('MOT', motDue)) {
    derived.push({ id: 'auto-mot', type: 'MOT', due_date: motDue, mileage: null, note: 'From DVLA lookup — MOT expiry', done: false, source: 'dvla' });
  }
  const taxDue = dateStr(car.tax_due_date);
  if (taxDue && !hasManual('Tax', taxDue)) {
    derived.push({ id: 'auto-tax', type: 'Tax', due_date: taxDue, mileage: null, note: 'From DVLA lookup — tax due', done: false, source: 'dvla' });
  }
  if (latestMaint && latestMaint.next_due_date) {
    const svcDue = dateStr(latestMaint.next_due_date);
    if (svcDue && !hasManual('Service', svcDue)) {
      derived.push({
        id: 'auto-service-' + latestMaint.id, type: 'Service', due_date: svcDue,
        mileage: latestMaint.next_due_mileage != null ? latestMaint.next_due_mileage : null,
        note: 'From Maintenance: ' + latestMaint.type + ' on ' + dateStr(latestMaint.date),
        done: false, source: 'maintenance', maintenance_id: latestMaint.id,
      });
    }
  }
  const all = [...manual, ...derived];
  const todayD = today();
  const rank = (r) => (r.done ? 2 : (r.due_date < todayD ? 0 : 1));
  // Overdue first, then upcoming soonest first, then done ones
  // (most recently due first).
  all.sort((a, b) => rank(a) - rank(b)
    || (rank(a) === 2 ? b.due_date.localeCompare(a.due_date) : a.due_date.localeCompare(b.due_date))
    || String(a.id).localeCompare(String(b.id)));
  return all;
}

app.get('/api/cars/:carId/reminders', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows: manual } = await pool.query(
    'SELECT * FROM reminders WHERE car_id = $1 ORDER BY due_date ASC, id ASC', [req.params.carId]);
  const { rows: maintRows } = await pool.query(
    `SELECT * FROM maintenance WHERE car_id = $1 AND next_due_date IS NOT NULL
     ORDER BY date DESC, id DESC LIMIT 1`, [req.params.carId]);
  res.json(buildReminderList(c, manual, maintRows[0] || null));
}));

app.post('/api/cars/:carId/reminders', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { values, error } = validateReminderBody(req.body || {});
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `INSERT INTO reminders (car_id, type, due_date, mileage, note, done)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.params.carId, values.type, values.due_date, values.mileage, values.note, values.done || false]
  );
  const r = rows[0];
  res.status(201).json({
    id: r.id, type: r.type, due_date: String(r.due_date).slice(0, 10), mileage: r.mileage,
    note: r.note, done: !!r.done, source: 'manual',
  });
}));

app.patch('/api/reminders/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(String(req.params.id))) {
    return res.status(404).json({ error: 'Reminder not found.' });
  }
  const car = await ownCarForReminder(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Reminder not found.' });
  const cur = await pool.query('SELECT * FROM reminders WHERE id = $1', [req.params.id]);
  const r = cur.rows[0];
  const b = req.body || {};
  const merged = {
    type: b.type !== undefined ? b.type : r.type,
    due_date: b.due_date !== undefined ? b.due_date : (r.due_date instanceof Date ? r.due_date.toISOString().slice(0, 10) : r.due_date),
    mileage: b.mileage !== undefined ? b.mileage : r.mileage,
    note: b.note !== undefined ? b.note : r.note,
    done: b.done !== undefined ? b.done : r.done,
  };
  const { values, error } = validateReminderBody(merged);
  if (error) return res.status(400).json({ error });
  const { rows } = await pool.query(
    `UPDATE reminders SET type = $2, due_date = $3, mileage = $4, note = $5, done = $6
     WHERE id = $1 RETURNING *`,
    [req.params.id, values.type, values.due_date, values.mileage, values.note, values.done || false]
  );
  const u = rows[0];
  res.json({
    id: u.id, type: u.type, due_date: String(u.due_date).slice(0, 10), mileage: u.mileage,
    note: u.note, done: !!u.done, source: 'manual',
  });
}));

app.delete('/api/reminders/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(String(req.params.id))) {
    return res.status(404).json({ error: 'Reminder not found.' });
  }
  const car = await ownCarForReminder(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Reminder not found.' });
  await pool.query('DELETE FROM reminders WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// Refreshes a car's MOT expiry and tax due dates from DVLA, for
// cars that already exist (a new car gets them from the lookup box
// in Add Car instead). Owner only; the car needs a registration,
// and DVLA needs its API key. Only dates DVLA actually returns are
// stored — if DVLA returns neither, the stored dates are left alone
// and the response says so.
app.post('/api/cars/:carId/refresh-dates', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  if (!c.registration) return res.status(400).json({ error: 'Add a registration to this car first, then refresh its dates.' });
  if (!DVLA_API_KEY) {
    return res.status(503).json({
      error: 'Registration lookup needs a DVLA API key. Get a free key from DVLA\u2019s developer portal (developer-portal.driver-vehicle-licensing.api.gov.uk), then set DVLA_API_KEY in Railway (service Variables) and redeploy — see README.md.',
      code: 'dvla_key_missing',
    });
  }
  const reg = String(c.registration).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const { dvla, error, status } = await fetchDvla(reg);
  if (error) return res.status(status).json({ error });
  const dvlaDate = (v) => (typeof v === 'string' && validDate(v.slice(0, 10)) ? v.slice(0, 10) : null);
  const motExpiry = dvlaDate(dvla.motExpiryDate || dvla.motExpiry);
  const taxDue = dvlaDate(dvla.taxDueDate);
  if (!motExpiry && !taxDue) {
    return res.json({ ...c, refreshed: false, message: 'DVLA returned no MOT expiry or tax due date for this car — nothing was stored.' });
  }
  const { rows } = await pool.query(
    `UPDATE cars SET mot_expiry_date = $2, tax_due_date = $3 WHERE id = $1 RETURNING *`,
    [req.params.carId,
     motExpiry || (c.mot_expiry_date instanceof Date ? c.mot_expiry_date.toISOString().slice(0, 10) : c.mot_expiry_date),
     taxDue || (c.tax_due_date instanceof Date ? c.tax_due_date.toISOString().slice(0, 10) : c.tax_due_date)]
  );
  res.json({ ...rows[0], refreshed: true });
}));

// ---- Car photos (owner upload/list/delete; public serve for shared) ----
// Photos are stored as bytea in Postgres so they survive Railway
// redeploys (Railway's disk does not). Uploads arrive as base64 JSON:
// { data: "data:image/jpeg;base64,..." | "<bare base64>", filename,
//   caption? } — the browser resizes images before sending, so most
// uploads are well under the 5 MB limit. The file type is checked
// from the magic bytes, never from the filename or a client header.
app.get('/api/cars/:carId/photos', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows } = await pool.query(
    `SELECT id, car_id, filename, content_type, caption, created_at
     FROM car_photos WHERE car_id = $1 ORDER BY created_at ASC, id ASC`, [req.params.carId]);
  res.json(rows.map(photoMeta));
}));

app.post('/api/cars/:carId/photos', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const c = await ownCar(req.user.id, req.params.carId);
  if (!c) return res.status(404).json({ error: 'Car not found.' });
  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM car_photos WHERE car_id = $1', [req.params.carId]);
  if (countRows[0].n >= MAX_PHOTOS_PER_CAR) {
    return res.status(400).json({ error: `This build already has ${MAX_PHOTOS_PER_CAR} photos — delete one before adding another.` });
  }
  const b = req.body || {};
  const raw = String(b.data || '').trim();
  if (!raw) return res.status(400).json({ error: 'Choose a photo to upload.' });
  const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
  if (!/^[A-Za-z0-9+/=]+$/.test(base64.replace(/\s+/g, ''))) {
    return res.status(400).json({ error: 'That photo could not be read — try uploading it again.' });
  }
  let buf;
  try { buf = Buffer.from(base64, 'base64'); } catch (e) {
    return res.status(400).json({ error: 'That photo could not be read — try uploading it again.' });
  }
  if (!buf.length) return res.status(400).json({ error: 'That photo is empty.' });
  if (buf.length > MAX_PHOTO_BYTES) return res.status(400).json({ error: 'That photo is over 5 MB — pick a smaller one.' });
  const contentType = detectImageType(buf);
  if (!contentType) return res.status(400).json({ error: 'Only JPEG, PNG or WebP photos are allowed.' });
  const caption = toStrOrNull(b.caption);
  if (caption && caption.length > 200) return res.status(400).json({ error: 'Caption is too long — keep it under 200 characters.' });
  const ext = contentType === 'image/png' ? '.png' : contentType === 'image/webp' ? '.webp' : '.jpg';
  const filename = (String(b.filename || 'photo').split(/[\\/]/).pop() || 'photo')
    .replace(/[^\w.\- ]+/g, '').trim().slice(0, 80) || 'photo';
  const safeName = filename.includes('.') ? filename : filename + ext;
  const { rows } = await pool.query(
    `INSERT INTO car_photos (car_id, filename, content_type, data, caption)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, car_id, filename, content_type, caption, created_at`,
    [req.params.carId, safeName, contentType, buf, caption]
  );
  res.status(201).json(photoMeta(rows[0]));
}));

// Serves one photo's binary. Access: the owner, or anyone when the
// car is shared. Anything else (including a private car viewed by
// another signed-in user) gets 404 — the same as if it did not
// exist — so photo ids cannot be used to probe for private builds.
app.get('/api/photos/:id', dbRequired, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.data, p.content_type, c.user_id, c.shared
     FROM car_photos p JOIN cars c ON c.id = p.car_id WHERE p.id = $1`, [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Photo not found.' });
  const isOwner = req.user && req.user.id === row.user_id;
  if (!isOwner && !row.shared) return res.status(404).json({ error: 'Photo not found.' });
  res.setHeader('Content-Type', row.content_type);
  res.setHeader('Content-Length', row.data.length);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.send(row.data);
}));

app.patch('/api/photos/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForPhoto(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Photo not found.' });
  const caption = toStrOrNull((req.body || {}).caption);
  if (caption && caption.length > 200) return res.status(400).json({ error: 'Caption is too long — keep it under 200 characters.' });
  const { rows } = await pool.query(
    `UPDATE car_photos SET caption = $2 WHERE id = $1
     RETURNING id, car_id, filename, content_type, caption, created_at`,
    [req.params.id, caption]
  );
  res.json(photoMeta(rows[0]));
}));

app.delete('/api/photos/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const car = await ownCarForPhoto(req.user.id, req.params.id);
  if (!car) return res.status(404).json({ error: 'Photo not found.' });
  await pool.query('DELETE FROM car_photos WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Photo map: photo spots pinned on a map (/map) ----------------------
// Signed-in only, for listing and for posting — there is no
// signed-out version, matching Suggested builds. A spot is a photo
// pinned where it was taken: the poster taps the map to drop the
// pin (the browser's location is never auto-detected), and posting
// it means sharing that photo and that exact pin with every
// signed-in user, like a shared build. A spot does NOT need to be
// linked to a car, and it does not need the car to be shared —
// but when a car is linked, it must be one of the poster's own.
// Only @usernames are ever returned, never emails or user_ids;
// `can_delete` tells the viewer whether they may delete the spot,
// so the frontend never needs an id to decide. Posting is
// rate-limited (20 per user per hour) so one account cannot flood
// the map. Photos are stored as bytea, same as car photos, and
// the type is checked from the magic bytes, never from the
// filename or a client-supplied type.
const photoSpotCreateRate = new Map(); // userId -> [timestamps]
function photoSpotCreateAllowed(userId) {
  const now = Date.now();
  const recent = (photoSpotCreateRate.get(userId) || []).filter((t) => now - t < 3600 * 1000);
  if (recent.length >= 20) return false;
  recent.push(now);
  photoSpotCreateRate.set(userId, recent);
  return true;
}
// Latitude -90..90, longitude -180..180. Returns the number, or
// undefined when the value is missing or out of range.
function parseLatitude(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < -90 || n > 90) return undefined;
  return n;
}
function parseLongitude(v) {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < -180 || n > 180) return undefined;
  return n;
}
function parseSpotCaption(v) {
  if (v === '' || v === null || v === undefined) return null;
  const caption = String(v).trim();
  if (caption.length > 200) return undefined;
  return caption || null;
}
function photoSpotJson(row, viewer) {
  const carLabel = [row.car_year, row.car_make, row.car_model, row.car_trim].filter(Boolean).join(' ');
  // The share link is only exposed when the linked car is actually
  // shared — an unshared car's token never leaves the server.
  const carSharePath = row.car_shared && row.car_share_token ? '/share/' + row.car_share_token : null;
  return {
    id: row.id,
    caption: row.caption || null,
    lat: row.lat,
    lng: row.lng,
    posted_by_username: row.posted_by_username || null,
    car_id: row.car_id || null,
    car_label: carLabel || null,
    car_shared: !!row.car_shared,
    car_share_path: carSharePath,
    created_at: row.created_at,
    photo_url: '/api/photo-spots/' + row.id + '/photo',
    can_delete: !!viewer && (Number(viewer.id) === Number(row.user_id) || isAdminUser(viewer)),
  };
}

app.get('/api/photo-spots', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ps.id, ps.user_id, ps.car_id, ps.caption, ps.lat, ps.lng, ps.created_at,
            u.username AS posted_by_username,
            c.make AS car_make, c.model AS car_model, c.year AS car_year, c.trim AS car_trim,
            c.shared AS car_shared, c.share_token AS car_share_token
     FROM photo_spots ps
     LEFT JOIN users u ON u.id = ps.user_id
     LEFT JOIN cars c ON c.id = ps.car_id
     ORDER BY ps.created_at DESC, ps.id DESC
     LIMIT 200`);
  res.json(rows.map((r) => photoSpotJson(r, req.user)));
}));

app.post('/api/photo-spots', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const raw = String(b.data || '').trim();
  if (!raw) return res.status(400).json({ error: 'Choose a photo to upload.' });
  const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
  if (!/^[A-Za-z0-9+/=]+$/.test(base64.replace(/\s+/g, ''))) {
    return res.status(400).json({ error: 'That photo could not be read — try uploading it again.' });
  }
  let buf;
  try { buf = Buffer.from(base64, 'base64'); } catch (e) {
    return res.status(400).json({ error: 'That photo could not be read — try uploading it again.' });
  }
  if (!buf.length) return res.status(400).json({ error: 'That photo is empty.' });
  if (buf.length > MAX_PHOTO_BYTES) return res.status(400).json({ error: 'That photo is over 5 MB — pick a smaller one.' });
  const contentType = detectImageType(buf);
  if (!contentType) return res.status(400).json({ error: 'Only JPEG, PNG or WebP photos are allowed.' });
  // A location is optional: the Photo map form always sends one (it
  // requires a pin), but the Gallery form lets the user post a photo
  // with no location — those spots show in the Gallery grid and have
  // no pin on the map. If either coordinate is supplied, both must
  // be valid; a half-supplied or out-of-range location is rejected.
  const latGiven = b.lat !== '' && b.lat !== null && b.lat !== undefined;
  const lngGiven = b.lng !== '' && b.lng !== null && b.lng !== undefined;
  const lat = latGiven ? parseLatitude(b.lat) : null;
  const lng = lngGiven ? parseLongitude(b.lng) : null;
  if (latGiven !== lngGiven || (latGiven && (lat === undefined || lng === undefined))) {
    return res.status(400).json({ error: 'That location is not valid — give both a latitude and a longitude, or leave both blank.' });
  }
  const caption = parseSpotCaption(b.caption);
  if (caption === undefined) return res.status(400).json({ error: 'Caption is too long — keep it under 200 characters.' });
  let carId = null;
  if (b.car_id !== '' && b.car_id !== null && b.car_id !== undefined) {
    const car = await ownCar(req.user.id, b.car_id);
    if (!car) return res.status(404).json({ error: 'That car is not in your garage.' });
    carId = car.id;
  }
  if (!photoSpotCreateAllowed(req.user.id)) return res.status(429).json({ error: 'Too many photo spots posted — please wait a while and try again.' });
  const ext = contentType === 'image/png' ? '.png' : contentType === 'image/webp' ? '.webp' : '.jpg';
  const filename = (String(b.filename || 'photo').split(/[\\/]/).pop() || 'photo')
    .replace(/[^\w.\- ]+/g, '').trim().slice(0, 80) || 'photo';
  const safeName = filename.includes('.') ? filename : filename + ext;
  const { rows } = await pool.query(
    `INSERT INTO photo_spots (user_id, car_id, filename, content_type, data, caption, lat, lng)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, user_id, car_id, caption, lat, lng, created_at`,
    [req.user.id, carId, safeName, contentType, buf, caption, lat, lng]
  );
  const row = { ...rows[0], posted_by_username: req.user.username || null, car_make: null, car_model: null, car_year: null, car_trim: null, car_shared: false, car_share_token: null };
  if (carId) {
    const carRows = await pool.query('SELECT make, model, year, trim, shared, share_token FROM cars WHERE id = $1', [carId]);
    if (carRows.rows[0]) {
      row.car_make = carRows.rows[0].make;
      row.car_model = carRows.rows[0].model;
      row.car_year = carRows.rows[0].year;
      row.car_trim = carRows.rows[0].trim;
      row.car_shared = carRows.rows[0].shared;
      row.car_share_token = carRows.rows[0].share_token;
    }
  }
  res.status(201).json(photoSpotJson(row, req.user));
}));

// Serves one photo spot's binary, signed-in users only. A spot is
// public to signed-in users by design, so there is no per-spot
// access check beyond sign-in — but the id still 404s when missing.
app.get('/api/photo-spots/:id/photo', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    'SELECT data, content_type FROM photo_spots WHERE id = $1', [req.params.id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Photo not found.' });
  res.setHeader('Content-Type', row.content_type);
  res.setHeader('Content-Length', row.data.length);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.send(row.data);
}));

app.delete('/api/photo-spots/:id', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const spotId = Number(req.params.id);
  if (!spotId) return res.status(404).json({ error: 'Photo spot not found.' });
  const { rows } = await pool.query('SELECT id, user_id FROM photo_spots WHERE id = $1', [spotId]);
  const spot = rows[0];
  if (!spot) return res.status(404).json({ error: 'Photo spot not found.' });
  if (Number(spot.user_id) !== Number(req.user.id) && !isAdminUser(req.user)) {
    return res.status(403).json({ error: 'Only the person who posted this photo spot, or a site admin, can delete it.' });
  }
  await pool.query('DELETE FROM photo_spots WHERE id = $1', [spotId]);
  res.json({ deleted: true, id: spotId });
}));

// ---- Service-kit finder (signed-in users only) --------------------------
// Finds service kits (oil + oil filter + air filter + fuel filter …)
// for one of the user's own cars. The search text is built from that
// car's own specs — year, make, model, trim, engine type and PS — so
// kits are for that exact car, not the model in general.
//
// Live listings: the endpoint tries to fetch eBay UK's search page
// for "<car> service kit" (then a shorter "<make> <model> service
// kit") and parses the result cards — title, seller-stated price and
// link — sorting cheapest first. Only listings eBay actually returns
// are shown, with the price only as eBay states it. eBay has no open
// public listings API, and its bot protection returns a 403 to
// automated requests from servers like this one (verified Dec 2026:
// plain curl and a browser user-agent both get 403 from eBay UK,
// Autodoc and GSF Car Parts, and Google Shopping redirects to a
// bot-check page) — so in practice the live fetch usually fails and
// the endpoint falls back to honest search links (eBay UK + Google
// Shopping) with a message saying so. The links work in a real
// browser, where the seller's own page has the price. Nothing is
// ever invented here: no listings, prices or sellers are made up.
// Results are cached in memory for 10 minutes per car.
const serviceKitCache = new Map(); // carId -> { at, result }

// Parses eBay UK search-result HTML for item cards. Tolerant of the
// page's exact layout: it looks for each result link, then the title
// and price in the few kilobytes after it. Returns [] when the page
// has no parseable items (including when eBay served a bot-check
// page instead of results).
function parseEbayListings(html) {
  const listings = [];
  const seen = new Set();
  const linkRe = /class="s-item__link"[^>]*href="(https:\/\/www\.ebay\.co\.uk\/itm\/\d+[^"]*)"/g;
  let m;
  while ((m = linkRe.exec(html)) !== null && listings.length < 12) {
    const url = m[1].split('?')[0];
    const idMatch = url.match(/\/itm\/(\d+)/);
    if (!idMatch || seen.has(idMatch[1])) continue;
    const chunk = html.slice(m.index, m.index + 4000);
    const titleMatch = chunk.match(/class="s-item__title"[^>]*>([^<]+)</);
    const priceMatch = chunk.match(/class="s-item__price"[^>]*>\s*£([\d,]+(?:\.\d{2})?)/);
    if (!titleMatch || !priceMatch) continue;
    const title = titleMatch[1].replace(/&amp;/g, '&').trim();
    if (!title || /^shop on ebay$/i.test(title) || /new listing/i.test(title)) continue;
    const price = Number(priceMatch[1].replace(/,/g, ''));
    if (!Number.isFinite(price) || price <= 0) continue;
    seen.add(idMatch[1]);
    listings.push({
      name: title,
      detail: '',
      price_pence: Math.round(price * 100),
      price_label: '£' + price.toFixed(2).replace(/\.00$/, ''),
      url,
      image_url: null,
      seller: 'eBay UK',
    });
  }
  return listings;
}

async function fetchEbayServiceKits(query) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      'https://www.ebay.co.uk/sch/i.html?_nkw=' + encodeURIComponent(query) + '&_sop=15',
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-GB,en;q=0.9',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: controller.signal,
      }
    );
    if (res.status === 403 || res.status === 429) return { listings: [], blocked: true };
    if (!res.ok) return { listings: [], blocked: false };
    const html = await res.text();
    if (/pardon our interruption|robot check|captcha/i.test(html)) return { listings: [], blocked: true };
    return { listings: parseEbayListings(html), blocked: false };
  } catch (e) {
    console.error('eBay service-kit fetch failed:', e.message);
    return { listings: [], blocked: false };
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/finder/service-kits', dbRequired, requireAuth, asyncHandler(async (req, res) => {
  const carId = Number(req.query.carId);
  if (!carId) return res.status(400).json({ error: 'Pick a car from your garage first.' });
  const car = await ownCar(req.user.id, carId);
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  const cached = serviceKitCache.get(carId);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    return res.json({ ...cached.result, cached: true });
  }
  const carLabel = [car.year, car.make, car.model, car.trim, fullEngineType(car.engine_type, car.induction), powerLabel(car.power_ps)].filter(Boolean).join(' ');
  const queries = [
    carLabel + ' service kit',
    [car.make, car.model, 'service kit'].filter(Boolean).join(' '),
  ];
  let listings = [];
  let blocked = false;
  const searched = [];
  for (const q of queries) {
    searched.push(q);
    const r = await fetchEbayServiceKits(q);
    if (r.blocked) blocked = true;
    if (r.listings.length) { listings = r.listings; break; }
  }
  // Cheapest first — only listings with a seller-stated price are
  // ever returned, so every item here has a price to sort on.
  listings.sort((a, b) => a.price_pence - b.price_pence);
  const primary = queries[0];
  const links = [
    {
      label: 'eBay UK',
      url: 'https://www.ebay.co.uk/sch/i.html?_nkw=' + encodeURIComponent(primary) + '&_sop=15',
      note: `eBay UK search for "${primary}", cheapest first. Prices are on the seller's page.`,
    },
    {
      label: 'Google Shopping',
      url: 'https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(primary),
      note: `Google Shopping search for "${primary}" — compare prices across UK sellers.`,
    },
  ];
  const result = {
    car: { id: car.id, make: car.make, model: car.model, year: car.year, trim: car.trim, engine_type: fullEngineType(car.engine_type, car.induction), power_ps: car.power_ps },
    queries: searched,
    listings,
    total: listings.length,
    links,
    message: listings.length ? null
      : (blocked
        ? 'No service-kit listings could be fetched live just now — eBay blocks automated searches from this server, so use the eBay UK / Google Shopping links below instead. Prices are on the seller\u2019s page.'
        : 'eBay returned no service-kit listings for this car just now — try the eBay UK / Google Shopping links below, or a shorter search (just make + model).'),
  };
  serviceKitCache.set(carId, { at: Date.now(), result });
  if (serviceKitCache.size > 50) serviceKitCache.delete(serviceKitCache.keys().next().value);
  res.json(result);
}));

// ---- Errors / SPA fallback ----------------------------------------------
app.use((err, req, res, next) => {
  console.error(err);
  // Body-parser errors (e.g. a photo upload over the size limit)
  // carry their own status — respect it instead of always 500.
  const status = err.status && Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  res.status(status).json({ error: status === 413 ? 'That upload is too large.' : 'Server error: ' + err.message });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---- Start ---------------------------------------------------------------
initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Car Mods listening on port ${PORT} (db: ${pool ? 'connected' : 'NOT CONFIGURED'})`));
  })
  .catch((err) => {
    console.error('Failed to initialise database:', err.message);
    // Still start so the frontend loads and shows the database error clearly.
    app.listen(PORT, () => console.log(`Car Mods listening on port ${PORT} (db FAILED: ${err.message})`));
  });

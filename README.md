# Car Mods — Railway-ready app (v2: sign-in + private garages)

A web app for tracking car modifications for **any car**. Garage, parts
tracker, mod plans, maintenance records and a parts finder — the same feature set as the private
Car Mods app, rebuilt as standalone deployable code.

## Sign-in and privacy — how it works

- **Private by default.** Every visitor must sign up / log in with an
  email and password (passwords are hashed with bcrypt; sessions are
  random tokens stored hashed in the database and sent as an httpOnly
  cookie). A signed-in user sees **only their own
  garage** — their cars, parts and plans. Unauthenticated visitors see
  nothing except the log-in / sign-up page: no cars, parts, plans,
  prices or example data from anyone else.
- **Keep me logged in.** The log-in form has a **Keep me logged in**
  checkbox, ticked by default. Ticked, you stay signed in for 30 days
  (the cookie and the server-side session both last 30 days). Unticked,
  the session ends when you close the browser — and the server-side
  session expires after 24 hours at most, so it never lingers. Log out
  always ends the session straight away, either way. Sessions created
  before this option existed keep working until their stored expiry.
  New accounts stay logged in for 30 days when they sign up; the
  checkbox only appears on log-in.
- **Forgot password?** The log-in page has a **Forgot password?** link.
  Enter the account email and, if an account exists for it, the app
  emails a reset link (`/reset-password?token=...`). The link works
  once and expires after 1 hour; using it sets a new password (at
  least 8 characters, same rule as sign-up) and signs the user out
  everywhere. The reply is the same whether the email exists or not,
  so the form never reveals which accounts exist, and the reset link
  is never shown in the app — only in the email. Reset requests are
  limited to 5 per hour per email / per IP. This needs email sending
  set up — see "Password reset" below. Until email sending is configured, the
  form says so plainly ("Password reset emails aren't set up yet")
  and the rest of the app works exactly as before.
- **Sharing one car.** On a car, use **Share car** to turn sharing on.
  That generates an unguessable link (`/share/<token>`) — anyone with
  the link can **view** that one car, its parts and plans, read-only,
  without signing in. They cannot edit anything, and they cannot see
  your other cars. **Stop sharing** (or **New link**) turns the old link
  off immediately. Builds are private by default, and the garage says
  so: while you have no shared builds, a notice at the top of the
  garage reads "Your builds are private by default. Share a build if
  you want other people to see it — shared builds show up in
  Suggested builds, in your groups, and for your followers." It goes
  away once you share at least one build, and an unshared car's Share
  panel says the same in short ("This build is private — share it if
  you want other people to see it."). Order and tracking refs are withheld from shared
  views. Maintenance records are never shown on shared views at all —
  no costs, garages or service history leak through a share link.
  Comments are the one thing a visitor can add to a shared build:
  anyone with the link can read them, signed-in users can post one
  (up to 1000 characters) from the Comments section at the bottom of
  the shared build, and a comment can be deleted by the person who
  wrote it or by the owner of the build (delete asks first). Comments
  show the commenter's @username only, newest first, with a comment
  count next to the Follow button. Signed-out visitors see the
  comments and a "Log in to comment" prompt instead of the box.
  If the owner stops sharing, the comments disappear with the build,
  and deleting a car deletes its comments. The owner can also see the
  comments on their own builds from the garage, without opening the
  share link: a car with comments shows "💬 N" on its button in the
  garage, and the Comments card on the car view lists them newest
  first (with an "Open shared build" link and a reply box while the
  car is shared). A car that isn't shared has no comments, so the
  card just says sharing needs to be on first.
  The owner's social links (only the ones they set on their My
  Profile page) are shown on the shared build next to the
  **Follow this build** button, as clickable links opening in a new
  tab; if they set none, the row is just the Follow button.
  There is no public (signed-out) list or browse of other users' cars —
  signed-in users can discover shared builds in the **Suggested builds**
  tab of the **Community** dropdown instead (see below).
- **Usernames — required at sign-up, permanent once set.** Pick a username when you create an account — 3–20
  characters, letters, numbers and underscores, stored lowercase, unique
  across the app (the sign-up form checks it as you go, and the server
  rejects a missing, invalid or already-taken username). It is shown publicly as **@username** on shared builds
  ("Built by @username"), in the top bar, and in the admin's visitor and
  feedback lists. Existing users who signed up before this was required
  and have no username keep working exactly as before and
  are never locked out — the app just prompts them to pick one. Once you
  save a username it is **permanent: it can never be changed or removed**,
  by you, by signing up again, or by an admin — the server rejects any
  attempt to change it, and the account menu then shows it as read-only
  text instead of an editable field. The app warns you of this before
  you confirm ("This is permanent — you can't change it later") and
  asks you to tap Save a second time to confirm. Your
  email is never shown to other users on share views or in Following
  lists — only your @username.
- **Follow builds.** A signed-in user who opens a shared build can tap
  **Follow this build** on it; followed builds appear in the
  **Following** tab of the **Community** dropdown in the top bar, with
  the car, the owner's @username, parts fitted, and a link to open
  the read-only shared build — and an Unfollow button there too. Following never
  makes an unshared car visible: it only works for cars that are
  shared, and if the owner stops sharing, the build disappears from
  followers' Following lists until it is shared again. Following your
  own car is not allowed (it is already in your garage). The owner
  can see who follows their car — a follower count and @usernames in
  the Share panel — while other users see only the count.
- **Suggested builds.** Signed-in users can discover other people's
  builds in the **Community** dropdown in the top bar (**Suggested
  builds** tab): shared builds from other users only — never your own
  cars, never unshared cars — most-followed first, then most recently
  updated, up to 20. Each card shows the cover photo (first photo, if
  any), make / model / year / trim, the owner's @username, parts fitted
  / parts tracked, follower count, and an Open build link plus a
  Follow / Unfollow button (the same follow endpoints as the share
  link). If an owner stops sharing, their build disappears from
  Suggested builds at once. If nobody else has shared a build yet,
  the tab says "No suggested builds yet — share a build to be
  discovered here." Signed-out visitors cannot see this list at all —
  there is no public browse page. The endpoint is
  `GET /api/suggested-builds` (signed in only, rate-limited like user
  search); it returns only the fields a card needs, never owner
  emails, user IDs, private cars, maintenance, or order / tracking
  refs.
- **Car groups.** Signed-in users can join car groups on a separate
  **Car groups** page — open it from the **Car groups** link row
  under the **Groups** heading in the **Community** dropdown in the top bar,
  or go to `/groups`. The page lists every group with its member count and
  how many shared builds its members have, and anyone can create a
  group (name 3–50 characters, description optional, up to 500
  characters — the creator joins automatically; creation is limited
  to 10 groups per user per hour). Join or leave any group with one
  tap; leaving never deletes the group, even if you created it.
  Only the group's admin (the person who created it) can delete
  the group, from the danger zone at the bottom of the group page —
  it needs a second tap to confirm, and it removes the group, its
  memberships and its announcements and meet announcements only; no member's cars,
  parts, plans, photos or accounts are touched.
  Opening a group shows its members as **@usernames only** (never
  emails) with when they joined, and the shared builds of its
  members — cover photo, car, @username, parts fitted / tracked,
  follower count, Open build link and Follow / Unfollow on each card,
  most-followed first. Only builds their owners currently share
  appear: a member's private / unshared cars never show up, and if
  an owner stops sharing, their build drops out of the group at once.
  No groups are seeded — if there are none yet, the page invites
  you to create the first one (e.g. "Fiesta ST Owners").
- **Group meets (meet announcements).** The person who created a
  group is its admin — shown with an **Admin** badge next to their
  name in the members list — and there is no way to promote anyone
  else to admin. Only the admin can post a meet announcement on the
  group page: a title (3–100 characters), a date and time in the
  future, a location, and optional details (up to 1000 characters).
  The admin can also edit or delete a meet (delete asks first).
  Everyone signed in who opens the group — members and non-members
  alike — can see the meets, upcoming first (soonest first), with
  past meets after them, greyed out and marked **Past**. Each meet
  shows its title, date and time, location, details, and who posted
  it (@username). Anyone signed in can RSVP to a meet — Going /
  Maybe / Can't make it, one answer per person (tap your answer
  again to clear it, tap another to switch). Each meet shows a
  headcount ("5 going · 2 maybe · 1 can't make it") and who's going
  (@usernames only); past meets don't accept new RSVPs, and RSVPs
  are removed when their meet or group is deleted. Endpoints:
  `GET /api/groups/:id/meets` (now includes each meet's RSVP
  headcounts, going @usernames and your own answer),
  `POST /api/groups/:id/meets`,
  `PATCH /api/groups/:id/meets/:meetId`,
  `DELETE /api/groups/:id/meets/:meetId` (all signed in only;
  posting, editing and deleting are admin-only, 403 otherwise, and
  posting is limited to 10 meets per user per hour). Endpoints for
  groups themselves:
- **Group announcements (general announcements).** Alongside meets,
  the group admin can post plain announcements on the group page —
  news, updates, rules or reminders, with no date or location: a
  title (3–100 characters) and a message (up to 2000 characters).
  The admin can also edit or delete an announcement (delete asks
  first). Everyone signed in who opens the group — members and
  non-members alike — can see the announcements, newest first, each
  showing its title, message, when it was posted, and who posted it
  (@username). Endpoints: `GET /api/groups/:id/announcements`,
  `POST /api/groups/:id/announcements`,
  `PATCH /api/groups/:id/announcements/:announcementId`,
  `DELETE /api/groups/:id/announcements/:announcementId` (all signed
  in only; posting, editing and deleting are admin-only, 403
  otherwise, and posting is limited to 10 announcements per user
  per hour). Deleting a group also removes its announcements.
  `GET /api/groups`, `POST /api/groups`,
  `GET /api/groups/:id`, `POST /api/groups/:id/join`,
  `POST /api/groups/:id/leave`,
  `DELETE /api/groups/:id` (signed in only — deleting is group
  admin, i.e. the creator, only, 403 otherwise) (all signed in only).
- **User lookup.** Signed-in users can look up another user in the
  **Community** dropdown in the top bar (**Find a user** tab): type a
  username, with or without the @, at least 2 characters. Search returns at most 10
  matches (username only, plus how many builds they have shared) and
  is rate-limited, so it cannot be used to list all users or harvest
  emails. Tapping a result shows that user's public profile —
  @username and a list of the builds they currently share, with
  parts fitted, follower count and a link to open each read-only
  build, plus a Follow / Unfollow button on each one. If they have
  shared nothing, the profile says so plainly; if no user matches,
  it says "No user found". Private / unshared cars, emails, user
  IDs, maintenance, costs and order details are never shown. Signed-out
  visitors cannot use lookup at all.
- **My Profile and social links.** Signed-in users have a **My profile**
  page — open it from the **My profile** link in the account menu
  (top bar), or go to `/profile`. It shows your @username, the builds
  you have shared, and your social links, with a live preview of how
  your public profile looks to other users. You can add, edit or
  remove links for Instagram, TikTok, YouTube, Facebook, X (Twitter)
  and a personal Website — type your @handle (e.g. `@yourname`), a
  bare address (`instagram.com/yourname`) or a full link; the server
  normalises it to a safe `https` URL for that platform and rejects
  anything else (`javascript:`, `data:` and other non-http(s)
  schemes, links to the wrong platform, or handles with invalid
  characters are all refused with a clear error). Leave a field blank
  to remove that link. Your social links appear on your public
  profile (in Find a user, and in the preview) as clickable links
  that open in a new tab — only links you set are shown, and your
  email is never shown. Only you can change your own links: the
  update endpoint (`PATCH /api/auth/profile`, signed-in only)
  updates the signed-in user's row only, and it never touches your
  username — a username stays permanent once set, even when you
  update your social links.
- **No personal data is seeded.** A new account starts with an empty
  garage — no cars, parts or plans — and adds their own car. No data,
  parts, prices or orders from any private app are included anywhere
  in this code.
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
  Each card shows a picture of the wheel: the picture comes from
  Wheelbase itself — the `ImageMedium` filename the API returns,
  served from `https://cdn4.wheelbasealloys.com/product-images/`
  (verified live: 12/12 pictures load for a "Bola wheels" search and
  12/12 for a Fiesta 17" fitment list), with the supplier photo URL
  in `wheelPhoto1` as a fallback. A wheel with no picture from
  Wheelbase shows a "No photo" placeholder instead of a broken
  image. The picker shows 12 wheels at a time, with a **Load more
  wheels** button that appends the next 12 (pictures, prices and
  + Add to parts included) until there are none left — "No more
  wheels — you've seen all N." — paging through the full list
  Wheelbase returned, without repeating a wheel already shown.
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
- **Wheelbase fitment by vehicle — PCD from your car's data.**
  In the Parts finder, pick a car from your garage and search for
  wheels (or tap the "wheels" category chip): the app first shows a
  **"Wheels that fit \<your car\>"** section, with the car's PCD
  (e.g. `PCD 4x108 · offset 30–43mm`) and only wheels Wheelbase has
  fitment-checked for that exact vehicle, each with a picture (from
  the same Wheelbase image source as above — the fitment API only
  gives an image filename, which is turned into a Wheelbase CDN
  URL), its price, and an **Add to parts** button (the PCD is saved
  in the part's notes). It also pages 12 at a time with a **Load more
  wheels** button, the same as the brand search. It works by
  resolving your car through Wheelbase's own fitment guide —
  make → model → variant (year range) → wheel size — using
  Wheelbase's JSON API
  (`POST https://www.wheelbasealloys.com/API/bz`,
  `WheelSelector getModelsForManufacturer / getVariantsForModel /
  getSizesForVariant`, then `SelectorSearch getProducts` with the
  variant + size), and reading the PCD from Wheelbase's own fitment
  data embedded in a returned wheel's product page
  (`"fitment":{"pcd":"4x108","minOffset":30,"maxOffset":43,...}`).
  Verified live: a 2014 Ford Fiesta (2008–2017 Mk7) gives PCD
  **4x108**, offset 30–43mm (307 wheels in 17"); a 2019 Volkswagen
  Golf GTI (2013–2020 Mk7) gives PCD **5x112**, offset 38–54mm
  (713 wheels in 17"). Size chips let you switch wheel size
  (17" by default when available). If the make, model or variant
  isn't listed by Wheelbase, the car has no year, or Wheelbase can't
  be reached, the finder says so instead of guessing a PCD — and
  the brand-keyword Wheelbase search below it still works as a
  fallback. The endpoint is `GET /api/finder/wheelbase-fitment?carId=<id>&size=<inch>&page=<n>`
  (signed in only, your own car only; results cached 10 minutes).
  The brand search is `GET /api/finder/wheelbase?q=<query>&page=<n>` —
  both return `page`, `page_size` (12), `has_more` and `total`, and
  the full list is cached once per query so paging never re-fetches
  from Wheelbase.
- **Similar cars for sale — eBay, Facebook Marketplace, AutoTrader.**
  On each car there is a **Similar cars** section (pick it from the Section dropdown). It builds a search on
  each site from that car's own specs — make + model + trim where
  known, year ± 2 years where the year is known — and shows them as
  labelled links, opening in a new tab. Prices, mileage, location and
  condition are on the seller's own page; nothing here is a quoted
  listing. eBay, Facebook Marketplace and AutoTrader have no open
  public listings API, so no listings are fetched or shown in the app
  — see "Similar cars for sale" below.
- **Registration lookup — find a car by its plate.** In Add Car,
  type a UK registration and tap **Look up**. The app asks the DVLA
  Vehicle Enquiry Service (the official source) and fills in the
  make, year and colour, plus the registration itself — and, when the
  free DVSA MOT History credentials are set (see "Registration
  lookup" below), it also fills in the **model** from MOT history.
  You then pick the trim from the dropdown and check everything
  before saving. **No source returns the trim** (and DVLA never
  returns owner details), so that is never filled in for you and
  nothing is invented: fuel type, engine size, tax status and
  MOT status from DVLA are shown alongside the result and added to
  the car's notes if the notes box is empty. Without a DVLA key the
  lookup button says a key is needed instead of guessing. See
  "Registration lookup" below for how to get a key.
- **Engine type, turbo options and power (PS) filter searches.** When a car has an engine type set,
  part-finder searches for that car include it (e.g. "2014 Ford Fiesta
  ST 1.6 Turbo Petrol 350 PS coilovers"), and the Similar cars section includes it in
  its eBay and Facebook Marketplace searches, so results are filtered
  to that exact engine instead of the model in general. The engine is
  recorded as size + fuel (e.g. "1.6 Petrol") plus a separate
  Turbo / induction choice — Naturally aspirated, Turbo, Twin-turbo,
  Supercharged or Twincharged — so "1.6 Petrol" + "Turbo" becomes
  "1.6 Turbo Petrol" in searches and on the car's spec plate. Power is
  a separate optional number field — type your engine's exact PS
  (e.g. 350), so two engines with the same size but different outputs
  are told apart; PS is only ever what you entered, never guessed, and
  cars with no PS set search exactly as before. Cars
  with no engine or induction set search exactly as before, and
  Naturally aspirated adds nothing to the label. AutoTrader's
  search URL has no engine filter, so its link does not include the
  engine — check it on the listing. Wheelbase fitment is by vehicle
  variant and year, so the engine type is shown with the fitment
  result but does not change the PCD. The DVLA registration lookup also suggests
  an engine type from the capacity and fuel it returns (e.g. 1596cc
  Petrol -> "1.6 Petrol"), which you can change before saving — DVLA
  does not say whether an engine is turbocharged, so pick the
  Turbo / induction option by hand after a lookup.
- **Feedback button.** Signed-in users see a **💬 Feedback** button in
  the top bar. It opens a small form — type (Bug / Idea / Other),
  message, and an optional contact if they want a reply — saved in a
  `feedback` table via `POST /api/feedback`. Only the admin can see
  submitted feedback, in the admin panel (`GET /api/admin/feedback`,
  admin only). No IP address is stored with feedback.
- **Admin panel — visitor tracking.** Only signed-in users' page
  loads are counted, server-side in a `visits` table: when it happened,
  which page path was loaded (`/`, `/admin`, …), and the signed-in
  user's account, so the admin's visitor list can show their email
  and how many times they have visited. Signed-out, guest and
  share-link visits are **not logged at all** — no visit row is
  created for them. **What is NOT tracked:**
  raw IP addresses are never stored (no IP or user-agent is used for
  tracking at all), there is no fingerprinting — visits are linked
  only to the signed-in account — and no third-party analytics
  (no Google Analytics or similar) are used — everything stays in
  your own Postgres. Repeat visits
  from the same signed-in account count once towards "unique
  visitors". API calls, CSS/JS files and in-app tab switches are not
  counted — only full page loads.

## Admin panel — how to use it

- **Open it:** sign in, then click **Admin** in the top bar, or go
  straight to `/admin`. It has two tabs: **Visitors** — total visits
  (all time), total unique visitors (all time), visits this month,
  unique visitors this month, a monthly breakdown (visits + unique
  visitors per month, newest first, last 12 months) and a visitor
  list grouped by signed-in account — one row per visitor email,
  with their total number of visits and their last visit, most
  visits first (up to 50 visitors). One visitor who loaded 30 pages
  appears once, with 30 visits, instead of 30 separate rows.
  Visitors are shown as @username when they have picked one, otherwise
  by email.
  Only signed-in visits are counted — signed-out, guest and
  share-link visits are not logged and never appear here.
  **Feedback** — the newest feedback sent from the app (type,
  message, sender's @username or email, optional contact, date — newest first,
  up to 100).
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
- **Months are calendar months in the database server's time zone**
  (UTC on Railway), so “this month” flips over at midnight UTC.

## Similar cars for sale

On a car's page, the **Similar cars** section finds cars like it for sale.
It uses the car's own specs — make, model, trim, engine type and year — and builds
a search on each of three sites (the engine type is included in the
eBay and Facebook Marketplace search text; AutoTrader's search URL has
no engine filter):

- **eBay UK** — `https://www.ebay.co.uk/sch/6001/i.html?_nkw=<make model trim>`
  (category 6001 = Cars). eBay's bot protection returns a 403 to plain
  curl requests, but the link works in a real browser.
- **Facebook Marketplace** —
  `https://www.facebook.com/marketplace/search/?query=<make model trim>`.
  You need to be signed in to Facebook to browse Marketplace.
- **AutoTrader** —
  `https://www.autotrader.co.uk/car-search?make=<Make>&model=<Model>&year-from=<year-2>&year-to=<year+2>`.
  The year range is ± 2 years around the car's year when the year is
  known; if the car has no year, no year range is sent. Use
  AutoTrader's own filters (price, mileage, postcode) to narrow it.

**What it is:** labelled link-outs to real searches, built from the
car's specs. **What it is not:** live listings in the app. eBay,
Facebook Marketplace and AutoTrader have no open public listings API,
so the app does not fetch, show, or quote any individual car, price,
mileage or location — those all live on the seller's own page. No
listings are ever invented. The endpoint is
`GET /api/similar-cars?carId=<id>` (signed in only, your own car only;
a car with no make/model returns a message saying to add those first).

## Maintenance — oil changes, services and MOTs

On a car's page, the **Maintenance** section (pick it from the Section dropdown) tracks upkeep for that car:
oil changes, interim / full services, MOTs, brake work, coolant and
anything else.

- **Record fields:** type (Oil change, Interim service, Full service,
  MOT, Brake service, Coolant, Other), date performed, mileage
  (optional), oil grade (dropdown of common grades — 0W-20, 0W-30,
  0W-40, 5W-20, 5W-30, 5W-40, 10W-30, 10W-40, 15W-40 — plus an
  "Other" box to type your own), oil filter (brand / part number),
  parts used, cost (optional), garage / supplier (optional), notes
  (optional), and next due date and next due mileage (both optional).
- **Highlight:** the section highlights the latest oil change (date,
  mileage, oil grade, filter) and the next due date / mileage from
  the newest record that has one set, so the next service is visible
  at a glance. Records are listed newest first, and can be edited or
  deleted.
- **Private:** maintenance is owner-only and is never included in a
  share view — the share endpoint does not query maintenance at all,
  so costs, garages and service history stay private even when a car
  is shared. The endpoints are `GET/POST
  /api/cars/:carId/maintenance` and `PATCH/DELETE /api/maintenance/:id`
  (signed in only, your own cars only — 401 when signed out, 404 for
  another user's car).

## Reminders — MOT, tax and service

On a car's page, the **Reminders** section (pick it from the Section dropdown) tracks MOT, tax and service reminders for that car:

- **Manual reminders:** add one with a type (MOT / Tax / Service / Other), a due date (required), an optional mileage and an optional note. Mark it done when it's handled, or delete it. Done reminders sit greyed out at the bottom.
- **Automatic reminders — nothing is invented:** when a DVLA reg lookup returns an MOT expiry and a tax due date, those dates are stored on the car and show up as MOT and Tax reminders automatically (labelled "From DVLA lookup"). For a car that already exists, the **↻ Pull MOT & tax dates from DVLA** button in the Reminders section asks DVLA for the same dates and stores them. The next service due date from the Maintenance tab (the newest record that has one set) also shows up as a Service reminder, labelled "From Maintenance". If you already have a manual reminder of the same type with the same date, the automatic one is hidden so nothing is listed twice; automatic reminders have no Mark done / Delete buttons — they change when the DVLA dates or the maintenance record change.
- **Order and highlighting:** overdue reminders sit at the top in red ("5 days overdue"), then upcoming ones soonest first ("in 23 days"; due within 30 days is amber), then done ones. The car's spec plate shows the nearest outstanding reminder at a glance — an overdue one first, e.g. "⚠️ MOT overdue by 5 days — 27 Nov 2026", otherwise "⏰ MOT due in 23 days — 25 Jan 2027".
- **In-app only:** reminders show here when you open the app — no emails or notifications are sent yet.
- **No dates, no guessing:** a car with no MOT/tax dates (no lookup run, or DVLA returned none) shows "No reminders yet — run a reg lookup to pull in MOT and tax dates, or add one below" instead of a guessed date.
- **Private:** reminders are owner-only and are never included in a share view — the share endpoint does not query reminders or the car's MOT/tax dates at all. Endpoints: `GET/POST /api/cars/:carId/reminders`, `PATCH/DELETE /api/reminders/:id`, `POST /api/cars/:carId/refresh-dates` (owner only — pulls MOT expiry and tax due from DVLA for a car with a registration; 401 when signed out, 404 for another user's car).

## Importing a parts list

On a car's page, the **Import parts** button (in the Parts tracker, next to "+ Add a part") opens a panel where you can paste a list from your notes app — one part per line — or upload a `.txt` or `.csv` file (read in your browser; the file itself is never uploaded). Pick a default status for the imported parts (Watching by default) and an optional default category, and the panel shows a live preview of what will be added, with a tick box per row so you can leave lines out. Tap **Import selected parts** to add the ticked rows.

The format is forgiving — any of these lines works:

```
Milltek cat-back system — £800 — fitted
HSD Dualtech Coilovers, 200, fitted
Fx-001 alloys £800
4D number plates
Stage 2 tune — TRS, £240, wanted
```

- **Price:** a £ amount anywhere in the line (`£800`, `£1,200.50`), a bare number after a comma / dash (`Coilovers, 200`), or a bare number at the end of a line (`Brake discs 320`). Numbers that are part of a name are never treated as prices — `Stage 1`, `205/45R17` and `1.6 Turbo` stay in the name.
- **Status:** a status word in the line (`fitted`, `ordered`, `delivered`, `wanted`, `watching`, or `installed` for fitted) sets that part's status, overriding the default; it is stripped from the name.
- **Category:** a category word as its own comma / dash field sets that part's category; otherwise the default category applies.
- **Skipped lines:** blank lines are ignored. A line with no part name left (e.g. just `£`, or `---`) is listed under the preview as skipped, with the reason, so you can fix it before importing.
- **Nothing is invented:** if the text has no price, seller or date, the part is added with those blank — no price, seller, order ref, tracking ref or date is ever guessed, and imported parts are not linked to a plan. At most 100 parts per import.

The endpoint is `POST /api/cars/:carId/parts/bulk` (signed in only, your own cars only — 401 when signed out, 404 for another user's car; every row is validated before anything is added, so a bad row never half-imports the list).

## Photos — add photos to a build

On a car's page, the **Photos** section (above the Section dropdown) lets the owner add photos of the build.

- **Limits:** up to 10 photos per car, 5 MB each, JPEG, PNG or WebP only. Photos are resized in the browser first (max 1600px on the long edge) so phone photos stay small.
- **Storage:** photos are stored as binary data in Postgres (`car_photos` table), not as files on disk — Railway's disk is wiped on every redeploy, so files there would disappear, but the database survives. Deleting a car deletes its photos with it (ON DELETE CASCADE).
- **Gallery:** thumbnails in the Photos section — tap one to view it larger. Each photo can have a caption (set when uploading, or edited later), and the owner can delete photos. The first photo is the car's cover image: it shows as a thumbnail on the garage list, in Following, and on user profiles.
- **Sharing:** photos of a shared build are visible to anyone with the share link, in the share view's Photos section. Photos of a private (unshared) car are never exposed — the photo endpoint returns 404 for anyone but the owner, and the share endpoint only includes photos for shared cars.
- **Safety:** the server checks each upload's file type from its magic bytes (never from the filename or a client-supplied type), so a renamed non-image file is rejected. Endpoints: `GET/POST /api/cars/:carId/photos`, `PATCH/DELETE /api/photos/:id`, `GET /api/photos/:id` (owner, or anyone when the car is shared — 401 when signed out for the owner endpoints, 404 for another user's car or a private car's photo).

## Photo map — photos pinned where they were taken

Open the **📍 Photo map** link in the **Community** dropdown in the top bar, or go to `/map`. It shows a map of the UK with a pin for every photo spot anyone has posted.

- **Posting a spot:** tap the map to drop a pin where the photo was taken, then tap **+ Post a photo spot** to open the form — choose a photo (JPEG, PNG or WebP, up to 5 MB — resized in the browser first, max 1600px on the long edge, like car photos), add an optional caption (up to 200 characters) and optionally link one of your own cars, then tap **Post photo spot**. You can also type the latitude and longitude instead of tapping. Your location is never detected automatically — there is no "use my location" button, and the pin is only ever where you tap or type.
- **Public by design:** posting a spot shares that photo and its exact pin with every signed-in user, like a shared build — the page says so, and warns not to pin a home address or anywhere private. A spot does not need to be linked to a car, and the car does not need to be shared. Signed-out visitors cannot see the map at all.
- **Pins:** tap a pin to see the photo, its caption, who posted it (@username only, never an email), the car it is linked to (if any) and when it was posted. The same spots are also listed below the map, newest first, with a **Show on map** button on each one — so the list still works if the map library fails to load.
- **Deleting:** only the person who posted a spot (or a site admin) can delete it, from the pin's popup or from the list below the map (delete asks first). Deleting a car does not delete its photo spots — a spot is its own post, not part of the build.
- **Map:** the map is Leaflet with OpenStreetMap tiles (no API key needed), centred on the UK. Endpoints: `GET /api/photo-spots` (signed in only, newest first, up to 200), `POST /api/photo-spots` (signed in only, 20 per user per hour), `GET /api/photo-spots/:id/photo` (signed in only), `DELETE /api/photo-spots/:id` (poster or site admin only). Latitude must be −90 to 90 and longitude −180 to 180 when given, and the photo type is checked from its magic bytes, never from the filename.

## Gallery — shared photos in a grid

Open the **🖼️ Gallery** link in the **Community** dropdown in the top bar, or go to `/gallery`. It shows the same photo spots as the Photo map, as a grid of photos, newest first — no second photo table, no second post flow.

- **Grid:** each tile shows the photo, its caption, who posted it (@username only, never an email), the car it is linked to (if any) and when it was posted. Tap a tile to see it larger, with the same details plus a link to the linked car when that car is shared (**Open shared build**), and a Delete button when you may delete it.
- **Posting from the Gallery:** tap **+ Share a photo** to open the same post form — photo (JPEG, PNG or WebP, up to 5 MB, resized in the browser first), optional caption (up to 200 characters) and optional link to one of your own cars. A location is optional here: add a latitude and longitude and the photo will also show as a pin on the Photo map; leave both blank and it shows in the Gallery only, with no pin. Posting here shares the photo with every signed-in user, like a shared build — the page says so, and warns not to post a photo of a home address or anywhere private.
- **Deleting:** only the person who posted a photo (or a site admin) can delete it, from the photo's larger view. Deleting a car does not delete its photo spots.
- **Endpoints:** the Gallery reuses the photo-spot endpoints — `GET /api/photo-spots`, `POST /api/photo-spots` (a location is optional: both coordinates blank means no pin; one without the other, or an out-of-range value, is rejected), `GET /api/photo-spots/:id/photo`, `DELETE /api/photo-spots/:id`. The list response also carries `car_shared` and `car_share_path` for a linked car, so the Gallery can link to the shared build — the share token is never exposed for an unshared car.

## Feed — news feed for followed builds

Open the **📰 Feed** link in the **Community** dropdown in the top bar, or go to `/feed`. It lists recent activity on the builds you follow, grouped by person and build, newest first — tap a build to see its updates. The newest group starts expanded and the rest start collapsed; which groups are expanded is remembered on your device.

- **What shows up:** a part added ("@username added a part — Milltek cat-back system (£800)"), a part fitted, a mod plan added, a photo added to a build, and a comment posted on a build (with a short excerpt of the comment). Each item links to that shared build (**Open build**).
- **Only followed, still-shared builds:** if an owner stops sharing their build, its updates disappear from the feed at once. Your own builds never appear in your own feed — you already see them in the garage.
- **Derived, not invented:** the feed is built from the records that already exist (parts, plans, car photos, comments) for the last 90 days, capped at 50 items — there is no separate activity log to go stale. Only real timestamps and real values are used: a part's name and price if set, a plan's title and estimated cost, a photo's caption, a comment's text. The one inference is "fitted": a part counts as fitted in the feed when its status is fitted, it has a fitted date, and it was updated after it was added — a part created already fitted shows only as "added a part".
- **Privacy:** only @usernames are shown, never emails; no maintenance, order/tracking refs or private cars ever appear.
- **Empty feed:** "Nothing here yet — follow a shared build and its updates will show up here." with a button to browse Suggested builds.
- **Endpoint:** `GET /api/feed` (signed in only — 401 when signed out).

## Service kit finder

At the bottom of the **Maintenance** section, **Find service kits**
searches for service kits (oil + oil filter + air filter + fuel
filter, etc.) for that exact car — the search text is built from the
car's own specs (year, make, model, trim, engine type and PS, e.g.
"2014 Ford Fiesta ST 1.6 Turbo Petrol 350 PS service kit"), with a
shorter "make + model + service kit" search as a second try.

- **Live listings when possible:** the server tries to fetch eBay
  UK's search page for those queries and parse the result cards
  (title, seller-stated price, link), showing them cheapest first —
  price low to high — as cards with a link to eBay. Only listings
  eBay actually returns are shown, with the price only as eBay
  states it. The endpoint is `GET /api/finder/service-kits?carId=<id>`
  (signed in only, your own car only; results cached 10 minutes).
- **Honest fallback:** eBay has no open public listings API, and its
  bot protection returns a 403 to automated requests from servers
  like this one (verified Dec 2026: eBay UK, Autodoc and GSF Car
  Parts all return 403, and Google Shopping redirects to a bot-check
  page). So in practice the live fetch usually fails, and the finder
  says so and shows honest search links instead — eBay UK (cheapest
  first) and Google Shopping — which work in a real browser, where
  the seller's own page has the price. Nothing is ever invented: no
  listings, prices or sellers are made up.
- **From a kit:** a live kit card has **+ Add to parts** (adds the kit
  to the car's tracker as Watching, with its eBay price, seller and
  link in the notes) and **Log as maintenance** (pre-fills the
  maintenance form with the kit name, cost, supplier and link, so it
  can be logged as a record once fitted — type and date are still
  picked before saving).

## Feedback

Signed-in users see a **💬 Feedback** button in the top bar (it is
inside the signed-in user bar, so signed-out visitors and people
opening a share link never see it). It opens a small form:

- **Type** — Bug, Idea or Other
- **Message** — required, up to 2000 characters
- **Contact** — optional, up to 200 characters, only if the user
  wants a reply

Submitting saves it in the `feedback` table (`POST /api/feedback`,
signed in only). The admin sees submitted feedback in the admin
panel, on its own **Feedback** tab — newest first, up to 100 entries,
each with its type, message, the sender's email, the optional contact
and the date (`GET /api/admin/feedback`, admin only — everyone else
gets 403).
No IP address is stored with feedback.

## Registration lookup

Add Car has a **Look up by registration** box at the top. Type a UK
registration (e.g. AB12CDE) and tap **Look up** — the server calls the
DVLA Vehicle Enquiry Service and fills in what DVLA returns, then
calls the DVSA MOT History API for the model.

**What DVLA returns:** make, year of manufacture, colour, fuel type,
engine size (cc), tax status / tax due date, MOT status / expiry, year
of first registration, CO2 emissions. The app fills in make, year,
colour and registration from that, suggests an engine type from the
engine size and fuel type (e.g. 1596cc Petrol -> "1.6 Petrol"), shows
the fuel / engine / tax / MOT details, and adds them to the car's notes
if the notes box is empty. The MOT expiry and tax due dates are also
stored on the car when it is saved, so they show up as MOT and Tax
reminders automatically (see "Reminders"). For a car that already
exists, the **↻ Pull MOT & tax dates from DVLA** button in the
Reminders section pulls the same dates in later.

**What DVLA does NOT return:** the model, the trim/spec, or any owner
details.

**The model — from the DVSA MOT History API (free):** DVLA has no
model field, so the lookup asks the DVSA MOT History API as a second
step: `GET https://history.mot.api.gov.uk/v1/trade/vehicles/registration/<VRN>`,
which returns make and model (e.g. "Fiesta") plus the MOT test
history. When it finds a model, the app fills in the model dropdown
for you — matching it case-insensitively against the models listed
for that make, or, if the model isn't in the list, putting it in the
"Other…" box so you can see and correct it. If the MOT credentials
aren't set, or DVSA has no MOT record for that registration (a car
with no MOT yet may have none), or the MOT call fails, the lookup
still returns the DVLA result and says so — it never breaks the form
or invents a model.

**What NO free source returns:** the trim/spec. Neither DVLA nor the
MOT History API has a trim field, so the trim is always left for you
to pick from the dropdown (falling back to "Other…" + typed value if
the trim isn't listed) and check before you save the car. Paid
aggregators do return a variant/derivative — e.g. DealerPricing's
vehicle decode, pay-as-you-go from £0.16 per lookup with no monthly
fee — but that is not wired in. Nothing is invented.

**Getting a DVLA key (free):**
1. Go to DVLA's developer portal:
   https://developer-portal.driver-vehicle-licensing.api.gov.uk/
   and apply for a Vehicle Enquiry Service API key (one key per
   company/account — DVLA sometimes pauses new registrations, so if
   applications are paused when you apply, try again later).
2. In Railway, in the car-mods service → Variables → New Variable:
   - Name: `DVLA_API_KEY`
   - Value: paste the key
   Then **Deploy** / redeploy the service.
3. The lookup calls `POST https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles`
   with header `x-api-key` and body `{"registrationNumber": "<VRN>"}`,
   via this server's `GET /api/lookup/reg?reg=<reg>` (signed-in users
   only; results are cached for 10 minutes per registration). The key
   is never sent to the browser.

**Getting MOT History credentials (free):**
1. Register for the MOT History API at:
   https://documentation.history.mot.api.gov.uk/mot-history-api/register
   You can register as an individual or on behalf of an organisation
   — you'll need your name, contact email and postal address. DVSA
   says it can take up to 5 working days to review the request and
   send the credentials (longer in busy periods).
2. DVSA emails you four values: an **API key**, a **client ID**, a
   **client secret** and a **tenant ID** (inside the access token URL).
   In Railway, in the car-mods service → Variables, add all four:
   - Name: `MOT_API_KEY` — Value: the API key
   - Name: `MOT_CLIENT_ID` — Value: the client ID
   - Name: `MOT_CLIENT_SECRET` — Value: the client secret
   - Name: `MOT_TENANT_ID` — Value: the tenant ID from the token URL
   Then **Deploy** / redeploy the service.
3. The server exchanges the client credentials for a short-lived
   access token (OAuth 2.0 client credentials flow, Microsoft Entra
   ID, scope `https://tapi.dvsa.gov.uk/.default`, token valid about
   60 minutes, cached in memory) and sends it as
   `Authorization: Bearer <token>` with `X-API-Key: <api key>` on
   each MOT request. The credentials are never sent to the browser.
   Quota is 500,000 requests a day. Two housekeeping notes from
   DVSA: a key that isn't used for 90 days is revoked, and client
   secrets expire after 2 years (DVSA emails a warning 30 and 14
   days before).

**Without a DVLA key:** the lookup returns a clear message saying a DVLA
API key is needed and where to get one — the app never guesses a
vehicle, and it never scrapes a reg-check website. **Without MOT
credentials:** the lookup still works from DVLA alone and just leaves
the model for you to pick, saying the MOT credentials aren't set.

## Password reset

"Forgot password?" on the log-in page emails a one-time reset link.
The link (`/reset-password?token=...`) works once and expires after
1 hour. Using it sets a new password (at least 8 characters) and
signs the user out everywhere — all of their sessions are deleted,
so any other device is logged out too. The request form never says
whether the email exists, the token is stored only as a hash, and
the reset link is never shown in the app — only in the email.
Reset requests are limited to 5 per hour per email / per IP.

**This needs email sending set up — and on Railway it must go
over HTTPS, not SMTP.** Railway blocks ALL outbound SMTP on Free,
Trial and Hobby plans ("SMTP is only available on the Pro plan and
above"), so no SMTP host or port works there — Gmail, Brevo SMTP,
port 465, none of them. That is why the form used to say "Could
not reach the email server" even with the right SMTP variables.
The app therefore sends reset emails through Brevo's **HTTPS API**
(`POST https://api.brevo.com/v3/smtp/email`, port 443, which
Railway allows), using the free Brevo plan (300 emails a day, no
credit card needed — verified Dec 2026). SMTP is kept only as a
fallback for local development and Railway Pro, and is only used
when no Brevo API key is set. No credentials are in the code —
everything is environment variables.

1. Create a free account at https://www.brevo.com/ (if you haven't
   already) and verify a sender address in Brevo: **Settings →
   Senders & IPs** — Brevo only sends from addresses you have
   verified. Your sender is `Projectsrlg5@gmail.com` — Brevo
   verifies a Gmail address by sending it a code, which is enough
   to send. Caveat: DKIM/DMARC authentication cannot be added for
   a gmail.com address (Google owns that domain), so Brevo shows a
   warning about Google/Yahoo/Microsoft sender requirements and
   some providers may be stricter with mail from it — if reset
   emails ever land in spam, that is the likely reason, and the
   fix is a sender on a domain you own (with DKIM/DMARC set up in
   Brevo). The address still works as the sender.
2. Get a Brevo API key: in Brevo, go to **Settings → SMTP & API →
   API Keys** and tap **Generate a new API key** (this is the API
   key, not the SMTP key — the SMTP key does not work for the API).
   Copy it — you only get to see it once. Never paste it in chat.
3. In Railway, in the car-mods service → Variables, add:
   - Name: `BREVO_API_KEY` — Value: the API key you just generated
   - Name: `BREVO_SENDER` — Value: your verified sender address,
     e.g. `Projectsrlg5@gmail.com` (if you already have `SMTP_FROM`
     set to that address, that is used as the sender instead, so
     `BREVO_SENDER` is optional — but setting it is clearer)
   Then **Deploy** / redeploy the service, and wait for the deploy
   to finish before trying the form — tapping it mid-redeploy
   gives a "Load failed" / could-not-reach error.
4. Test it: log out, tap **Forgot password?**, enter your email, and
   check your inbox (and spam) for "Reset your Car Mods password".

**You can remove or ignore the SMTP variables on Railway Trial:**
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS` are no longer
used when `BREVO_API_KEY` is set — they only matter for the local /
Railway Pro SMTP fallback. If you use that fallback instead, set
the same four plus `SMTP_FROM` to that provider's host, port,
username, password and from-address (`SMTP_SECURE=true` only for
port 465; port 587 uses STARTTLS by default). **Without any email
sending set up** the forgot-password form says which variables are
missing (e.g. "BREVO_API_KEY, BREVO_SENDER are missing in
Railway") and no token is created; everything else in the app
works as normal.

**If the form shows an error:** the request now fails fast with a
specific message instead of a bare "Load failed":
- "The Brevo API key was rejected" — `BREVO_API_KEY` is wrong or
  revoked; generate a new one in Brevo → Settings → SMTP & API →
  API Keys and replace it in Railway, then Deploy.
- "Brevo rejected the sender address" — `BREVO_SENDER` is not a
  sender verified in Brevo (Settings → Senders & IPs); verify it
  there, then Deploy.
- "Could not reach Brevo just now" — Brevo was unreachable at that
  moment; wait a minute and try again.
- With the SMTP fallback only: "The email login was rejected"
  means SMTP_USER / SMTP_PASS are wrong; "Could not reach the
  email server" means SMTP_HOST / SMTP_PORT are wrong — and on
  Railway Trial/Hobby that last one is expected, because SMTP is
  blocked there: switch to the Brevo API above instead.
The underlying error is also logged server-side, so it shows in
Railway → Deployments → Logs. **If the form shows "Load failed":**
that is the browser saying the request never got an answer at all
— usually Railway was redeploying when you tapped the button.
Wait a minute and try again, or check your connection.

The forgot-password request itself times out after 30 seconds in
the app, so a bad email setup can no longer leave it hanging until
the browser gives up.

## Features

- **Forgot password / password reset:** "Forgot password?" on the log-in page emails a one-time link (1 hour, single-use); using it sets a new password and signs the user out everywhere. Needs email sending set up — free via the Brevo HTTPS API (300 emails/day), because Railway blocks SMTP on Trial/Hobby — see "Password reset" above. Until then the form says so plainly and nothing else changes.
- **Usernames and following:** pick a public @username when you sign up (3–20 characters, letters/numbers/underscores, unique, **permanent once set — it can never be changed or removed**); follow shared builds from their share link and see them in the **Following** section, with the owner's @username and a link to the read-only build. Following only works while a car is shared, and emails are never shown to other users — see "Sign-in and privacy" above.
- **Photos:** add photos to a build (up to 10 per car, 5 MB each, JPEG/PNG/WebP, stored in Postgres so they survive redeploys), with captions, a gallery with a lightbox, and the first photo as the car's cover image. Photos of shared builds are visible on the share link; private cars' photos are never exposed — see "Photos" above.
- **Photo map:** photographers post photos pinned where they were taken on a separate **Photo map** page (`/map`, linked from the **Community** dropdown) — tap the map to drop a pin, with a photo, optional caption and optional link to one of your own cars. Pins are public to all signed-in users, show the photographer's @username only, and only the poster (or a site admin) can delete one — see "Photo map" above.
- **Gallery:** the same shared photos as the Photo map, in a grid on a separate **Gallery** page (`/gallery`, linked from the **Community** dropdown) — newest first, tap a photo to see it larger with a link to its shared build when the linked car is shared. Posting from the Gallery is the same photo-spot post, with a location optional (no pin without one) — see "Gallery" above.
- **Suggested builds:** discover other people's shared builds in the
  **Community** dropdown (**Suggested builds** tab) — cover photo,
  car, @username, parts fitted / tracked and follower count, with an
  Open build link and Follow / Unfollow on each card; most-followed
  first, up to 20, signed-in users only — see "Sign-in and privacy" above.
- **Feed:** a news feed for the builds you follow on a separate **Feed** page (`/feed`, linked from the **Community** dropdown) — parts added/fitted, plans added, photos added and comments posted on followed builds, newest first, last 90 days, up to 50 items; only builds that are still shared appear, and your own builds never do — see "Feed" above.
- **Car groups:** join a car group on a separate page (`/groups`,
  linked from the **Community** dropdown) and see the group's members
  as @usernames and the shared builds of its members — private cars
  never appear. The group's creator is its admin (shown with an
  Admin badge) and can post, edit and delete meet announcements and
  general announcements on the group page — see "Sign-in and privacy" above.
- **User lookup:** find a user by @username in the **Community** dropdown in the top bar (**Find a user** tab), view their public profile (shared builds only, plus the social links they added), and follow a build from there — see "User lookup" above.
- **My Profile and social links:** a **My profile** page (account menu, or `/profile`) showing your @username, your shared builds and a preview of your public profile, where you add, edit or remove social links for Instagram, TikTok, YouTube, Facebook, X (Twitter) and a personal Website — handles or full links, normalised server-side to safe https URLs — see "Sign-in and privacy" above. Those links also appear on your shared builds, next to the **Follow this build** button, and on your public profile in user lookup.
- **Banner:** the top of the site is a hero banner (`public/banner.webp` — a wide dark garage shot of a modified hatchback with an orange/pink glow, matching the site's theme, no text in the image) with the "Car Mods" title and tagline overlaid on it, readable via a dark gradient. It crops sensibly on mobile rather than stretching.
- **Feedback button:** signed-in users can send feedback (Bug / Idea /
  Other, message, optional contact) from the top bar; the admin reads
  it in the admin panel — see "Feedback" above.
- **Garage:** add multiple cars (make, model, year, trim/spec, engine type,
  turbo / induction, power (PS), registration, colour, notes), switch between them, edit and delete.
  Make, model, trim / spec, year, engine type and turbo / induction are dropdowns: pick one of 48 makes
  (392 models in total, covering the UK/European market from Abarth to Volvo),
  then a model for that make, then a trim / spec for that model — real trim levels
  where known (e.g. a Ford Fiesta offers Studio, Zetec, Titanium, ST-Line, ST-1/2/3
  and Vignale; a VW Golf offers S, Match, R-Line, GTI, GTD and R), 392 models
  covered with 1,543 trim entries in total, a generic list (S, SE, Sport, GT…)
  for anything else, and an "Other…" option to type your own trim. Trims vary by
  year and generation, so the list is a helpful shortlist, not an exact per-year
  list — and DVLA does not return trim, so it is always picked by hand after a
  registration lookup. Then pick a year (1990 to the current year),
  an engine type (size + fuel, e.g. "1.6 Petrol", or "Electric") and
  a turbo / induction option (Naturally aspirated, Turbo, Twin-turbo,
  Supercharged or Twincharged) — each choice with an "Other…"
  option that lets you type your own make, model, trim or
  engine instead (e.g. "1.6 EcoBoost Petrol"). Power is a number
  field — type the engine's PS (e.g. 350), 1–2000, so engines with
  the same size but different outputs are told apart. The parts finder's
  by-car picker is a dropdown of your garage cars too.
- **Car sections in one dropdown:** each car has six sections — Parts tracker, Mod plans, Maintenance, Reminders, Parts finder and Similar cars — picked from a single **Section** dropdown above them, instead of a tab bar. Picking a section shows it and hides the others; Parts is shown by default.
- **Collapsible car-page sections:** the Photos card, the Comments on this build card, and each of the five Section panes can be minimised to just their header row — tap the header (chevron + title) to collapse it, tap again to expand. Collapsing only hides the section's body, so search/filter text and forms are kept. Whether each section is collapsed is remembered per car in the browser (localStorage), and everything starts expanded. The spec plate is not collapsible — its header holds the Share / Edit / Delete buttons.
- **Spec plate per car:** live totals — spent so far, parts fitted, planned
  estimate, next mod up.
- **Similar cars for sale:** a section on each car, picked from the Section dropdown, that links out to
  eBay, Facebook Marketplace and AutoTrader searches for cars with
  similar specs (same make/model, similar year, similar trim) — see
  "Similar cars for sale" above. Link-outs only; no listings are
  fetched or invented.
- **Parts tracker per car:** name, category, price, seller, order ref,
  tracking ref, dates, notes. Status stepper
  Watching → Wanted → Ordered → Delivered → Fitted; moving to Ordered /
  Delivered / Fitted stamps that date automatically. Search and
  status/category filters. Edit price/notes, delete. **Import parts:**
  paste a list from a notes app (or upload a .txt / .csv file) with the
  **Import parts** button next to "+ Add a part" — see "Importing a parts
  list" below.
- **Mod plans per car:** title, category, priority, estimated cost, target
  date, status (Idea / Researching / Ready to buy / In progress / Done),
  notes. Parts can be linked to a plan; each plan shows fitted progress
  (fitted / linked) and spend on linked parts.
- **Maintenance per car:** oil changes, services, MOTs and other upkeep —
  type, date, mileage, oil grade, oil filter, parts used, cost, garage,
  notes, next due date / mileage. The latest oil change and the next
  service due are highlighted; records are newest first, editable and
  deletable, and never shown on share links. A **Find service kits**
  section searches eBay UK for service kits for that exact car,
  cheapest first, with honest search links when eBay blocks the live
  fetch — see "Service kit finder" above. Kits can be added to the
  parts tracker or pre-filled as a maintenance record.
- **Reminders per car:** MOT, tax and service reminders — manual ones
  you add (type, due date, optional mileage and note, mark done or
  delete), plus automatic ones from the DVLA MOT expiry / tax due
  dates stored on the car and the next service due date from
  Maintenance. Overdue first in red, then upcoming soonest first,
  then done; the nearest outstanding reminder also shows on the
  spec plate. In-app only — no emails or notifications — and never
  shown on share links — see "Reminders" above.
- **Parts finder:** search by part name (optionally for a specific car) and
  browse by car with category chips (coilovers, exhaust, brakes, wheels,
  induction kit, intercooler, remap, lowering springs, body kit).
  Wheel searches also link to Wheelbase Alloys (site search + fitment
  guide), and — when a garage car is picked — show wheels Wheelbase
  has fitment-checked for that car, with its PCD — see "Parts finder"
  under Sign-in and privacy above.

## Tech stack

- Node.js 18+ + Express — serves the single-page frontend (plain
  HTML/CSS/JS in `public/`, no build step) and a REST API.
- Postgres via `DATABASE_URL` — tables (`users`, `sessions`, `password_resets`, `cars`,
  `parts`, `plans`, `maintenance`, `reminders`, `visits`, `feedback`, `follows`, `car_photos`) are created on startup if they do not
  exist. Upgrading from v1: the startup migration adds `user_id`,
  `share_token` and `shared` to `cars`. Cars created under v1 have no
  owner, so they belong to nobody and are never listed for any user —
  they are invisible, not leaked. Upgrading from v2: the startup
  migration adds `is_admin` to `users` and creates the `visits` table;
  existing users keep `is_admin = false`, so set `ADMIN_EMAIL` to
  name an admin (see "Admin panel" above). The `maintenance` table is
  created on startup for all installs; deleting a car deletes its
  maintenance records with it (ON DELETE CASCADE). The startup
  migration also adds `username` to `users` (unique, case-insensitive,
  nullable — existing users keep working without one) and creates the
  `follows` table; deleting a user or a car deletes their follows
  (ON DELETE CASCADE). A username is permanent once set — the profile
  endpoint rejects any change or removal of an existing username, and
  there is no admin route that can change one.
- API: `POST /api/auth/signup`, `POST /api/auth/login`,
  `POST /api/auth/logout`, `GET /api/auth/me`,
  `POST /api/auth/forgot-password` (emails a one-time reset link;
  same reply whether the email exists or not),
  `GET /api/auth/reset-password?token=...` (checks a reset link is
  still usable, without consuming it),
  `POST /api/auth/reset-password` (sets the new password, consumes
  the token and deletes all of the user's sessions),
  `PATCH /api/auth/profile` (signed in only — set username once; permanent, cannot be changed or removed afterwards),
  `GET /api/users/search?q=<username>` (signed in only — find users by username, max 10 results),
  `GET /api/users/:username` (signed in only — that user's public profile: @username and shared builds only),
  `GET /api/following` (signed in only — builds you follow),
  `GET /api/suggested-builds` (signed in only — other users' shared builds, most-followed first, up to 20),
  `GET /api/groups` (signed in only — all groups, with member and shared-build counts),
  `POST /api/groups` (signed in only — create a group; creator joins automatically),
  `GET /api/groups/:id` (signed in only — group members as @usernames and its members' shared builds only),
  `POST /api/groups/:id/join` and `POST /api/groups/:id/leave` (signed in only),
  `DELETE /api/groups/:id` (signed in only — group admin, i.e. the creator, only),
  `GET /api/groups/:id/meets` (signed in only — that group's meet announcements, upcoming first then past, each with its RSVP headcounts, going @usernames and your own answer),
  `POST /api/groups/:id/meets`, `PATCH /api/groups/:id/meets/:meetId`, `DELETE /api/groups/:id/meets/:meetId` (signed in only — group admin, i.e. the creator, only),
  `POST /api/groups/:id/meets/:meetId/rsvp` and `DELETE /api/groups/:id/meets/:meetId/rsvp` (signed in only — set or clear your RSVP on a meet; past meets don't accept RSVPs),
  `GET /api/groups/:id/announcements` (signed in only — that group's general announcements, newest first),
  `POST /api/groups/:id/announcements`, `PATCH /api/groups/:id/announcements/:announcementId`, `DELETE /api/groups/:id/announcements/:announcementId` (signed in only — group admin, i.e. the creator, only),
  `GET/POST/DELETE /api/follows/:carId` (signed in only — follow status,
  follow, unfollow a shared build),
  `GET /api/feed` (signed in only — news feed for followed builds, newest first, last 90 days, up to 50 items),
  `GET /api/cars/:id/followers` (owner only — who follows your car),
  `GET/POST/PATCH/DELETE /api/cars` (owner only),
  `POST /api/cars/:id/share`, `POST /api/cars/:id/unshare`,
  `POST /api/cars/:id/regenerate-share`,
  `GET /api/share/:token` (public, read-only — returns the shared car, parts, plans, photos, owner @username, the owner's social links, follower count, comment count and the viewer's follow state),
  `GET /api/share/:token/comments` (public — anyone with the share link can read the comments, newest first; @usernames only, never emails),
  `GET /api/cars/:id/comments` (owner only — the comments on your own build, from the garage; an unshared car returns an empty list),
  `POST /api/share/:token/comments` (signed in only — post a comment on a shared build, up to 1000 characters, limited to 10 per user per hour),
  `DELETE /api/comments/:id` (signed in only — the comment's author, or the owner of the build, only),
  `GET /api/admin/stats` (admin only — 403 for everyone else),
  `POST /api/feedback` (signed in only — send feedback),
  `GET /api/admin/feedback` (admin only — list submitted feedback),
  `GET /api/finder/wheelbase?q=<query>` (signed in only — live
  Wheelbase Alloys listings for wheel searches, see above),
  `GET /api/finder/wheelbase-fitment?carId=<id>&size=<inch>`
  (signed in only — Wheelbase wheels fitment-checked for one of
  your cars, with its PCD from Wheelbase's fitment data, see above),
  `GET /api/lookup/reg?reg=<reg>` (signed in only — DVLA
  registration lookup, needs `DVLA_API_KEY`, plus the model from the
  DVSA MOT History API when `MOT_API_KEY`, `MOT_CLIENT_ID`,
  `MOT_CLIENT_SECRET` and `MOT_TENANT_ID` are set; see "Registration
  lookup" above),
  `GET /api/similar-cars?carId=<id>` (signed in only — builds eBay /
  Facebook Marketplace / AutoTrader searches for cars similar to
  one of your cars; link-outs only, see "Similar cars for sale"),
  `GET/POST /api/cars/:carId/parts`, `POST /api/cars/:carId/parts/bulk` (import a list, at most 100 parts), `PATCH/DELETE /api/parts/:id`,
  `GET/POST /api/cars/:carId/plans`, `PATCH/DELETE /api/plans/:id`,
  `GET/POST /api/cars/:carId/maintenance`, `PATCH/DELETE /api/maintenance/:id`,
  `GET/POST /api/cars/:carId/reminders`, `PATCH/DELETE /api/reminders/:id`,
  `POST /api/cars/:carId/refresh-dates` (owner only — pull MOT expiry
  and tax due dates from DVLA for a car with a registration; see
  "Reminders" above),
  `GET/POST /api/cars/:carId/photos`, `PATCH/DELETE /api/photos/:id`,
  `GET /api/photos/:id` (owner, or anyone when the car is shared),
  `GET /api/finder/service-kits?carId=<id>` (signed in only — service
  kits for one of your cars, cheapest first, with honest search links
  when eBay blocks the live fetch; see "Service kit finder"),
  `GET /api/health`. Every owner endpoint returns 401 when signed out.

## Run locally

```bash
npm install
# With a local Postgres (optional):
#   createdb car_mods
#   cp .env.example .env   # then set DATABASE_URL and SESSION_SECRET
npm start
# Open http://localhost:3000 — sign up, and your garage starts empty:
# add your first car.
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
   - (Optional) Name: `DVLA_API_KEY` — Value: your DVLA Vehicle
     Enquiry Service API key. Only needed for "Look up by
     registration" when adding a car; without it the lookup explains
     a key is needed instead of guessing. See "Registration lookup"
     above for how to get a free key.
   - (Optional) Name: `MOT_API_KEY`, `MOT_CLIENT_ID`,
     `MOT_CLIENT_SECRET`, `MOT_TENANT_ID` — Value: the four values
     DVSA emails you when you register for the MOT History API.
     Only needed for the model in "Look up by registration"; without
     them the lookup still works from DVLA alone and leaves the model
     for you to pick. See "Registration lookup" above.
   - (Optional) Name: `BREVO_API_KEY`, `BREVO_SENDER` — Value: your
     Brevo API key and your verified sender address. Only needed
     for "Forgot password?" emails; without them the form says
     email sending isn't set up yet and everything else works.
     Free via Brevo — see "Password reset" above. This is the
     path that works on Railway Trial/Hobby, where SMTP is blocked.
   - (Optional) Name: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
     `SMTP_PASS`, `SMTP_FROM` — Value: your SMTP provider's settings.
     Only used as the "Forgot password?" fallback when no Brevo API
     key is set (local development / Railway Pro — Railway blocks
     SMTP on Trial/Hobby). Free via Brevo — see "Password reset" above.
   
   `PORT` is set automatically by Railway; do not set it yourself.
5. **Open the app.** Railway gives the service a domain under
   **Settings → Networking → Generate Domain** (or add your own domain).
   Open that URL — you should see the log-in page. **Sign up first
   yourself: the first account created is the admin** (it gets the
   Admin panel — see "Admin panel" above). Your garage starts empty —
   add your own cars. Each account sees only its own garage; share a
   car with its link only when you want someone to see that one build.

## Costs (as of Dec 2026 — check Railway's pricing page)

- Railway Hobby plan is about **$5/month** after the trial credit runs out;
  the app service plus Postgres both draw from that usage. A small app like
  this normally stays well within Hobby usage, but check the usage meter in
  the Railway dashboard after the first week.

## Limitations

- **Email + password only.** No email verification, no social log-in,
  no two-factor auth. Passwords can be reset from the app (see
  "Password reset" below) once email sending is set up; until then,
  a forgotten password still needs the user row deleted in Postgres.
- **Anyone can sign up.** There is no invite list or admin approval —
  anyone with the URL can create an account and get their own private
  garage. That is fine for a small shared app, but it is not a closed
  community.
- **Shared links are unguessable, not password-protected.** Anyone who
  has a share link can view that car. If a link leaks, turn sharing off
  or regenerate it.
- **Registration lookup needs a DVLA key, and no free source gives
  trim.** Without `DVLA_API_KEY` the lookup says a key is
  needed. DVLA returns make, year, colour, fuel, engine size, tax
  and MOT details — not the model or trim. The model comes from the
  DVSA MOT History API when its four credentials are set
  (`MOT_API_KEY`, `MOT_CLIENT_ID`, `MOT_CLIENT_SECRET`,
  `MOT_TENANT_ID`); without them the model is left for you to pick.
  The trim is never returned by either source, so it always needs
  picking by hand. See "Registration lookup".
- **Similar cars are link-outs, not live listings.** eBay, Facebook
  Marketplace and AutoTrader have no open public listings API, so the
  Similar cars section shows search links built from the car's specs
  (make/model/trim, year ± 2 years) instead of listings in the app.
  Facebook Marketplace also needs a signed-in Facebook account to
  browse. If a car has no make/model, the section says to add those first.
- **Parts finder is mostly links, not live listings.** It links out to
  eBay UK / Google Shopping searches. The exception is Wheelbase
  Alloys for wheel searches, where real listings are fetched live
  from Wheelbase (see above) — if Wheelbase blocks the fetch or
  changes its API, those listings fall back to a link.
- **Photos are stored in Postgres, not object storage.** That keeps them safe across redeploys without a new service, but each photo counts against the database size — 10 photos per car at up to 5 MB each is the cap, and the browser resizes uploads first so most are far smaller.
- **Service-kit finder is usually links, not live listings.** It tries
  to fetch eBay UK search results live, cheapest first, but eBay's
  bot protection returns 403 to automated requests from this server
  (verified Dec 2026), so in practice it shows honest eBay UK /
  Google Shopping search links instead. The links work in a real
  browser; prices are always on the seller's page, never quoted by
  the app.
- **PCD fitment needs Wheelbase to list the car, and a year on it.**
  The fitment section only works when Wheelbase's fitment guide
  lists the car's make, model and a variant covering its year — an
  unlisted or very new car, or a car with no year, gets an honest
  "can't be determined" message instead of a PCD. The PCD is read
  from Wheelbase's own fitment data, so if Wheelbase changes its
  product pages the PCD line may be missing while the
  fitment-checked wheels still show. PCD is a fitment check, not a
  guarantee — always confirm offset, bore and tyre size on the
  Wheelbase product page before ordering.
- **No backups configured.** Railway Postgres can be backed up from the
  dashboard; set that up if the data matters to you.
- **Single database, single region.** Fine for a small app; not
  designed for high traffic.

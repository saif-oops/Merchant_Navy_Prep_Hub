# Merchant Navy Prep Hub — website

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4.

> **This is not the Next.js in most tutorials.** Next.js 16 changed APIs and conventions (`proxy.ts` instead of middleware, Cache Components, typed `PageProps`/`RouteContext`). Read `node_modules/next/dist/docs/` before changing framework code (see `AGENTS.md`).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in MONGO_URL, OTP_HASH_SECRET, ...
npm run dev                  # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server (Turbopack). |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint (run before every push). |
| `npm run typecheck` | TypeScript check without building. |

Every setting is listed and explained in `.env.example`. With `OTP_PROVIDER=console`, `SITE_MODE=preview` and `ALLOW_TEST_OTP=true`, the OTP is always `123456` (local and preview only). `SEED_TESTS=true` inserts the exams, planned tests and demo tests into an empty database.

## Design

- **Light theme; colour comes only from the logo:** navy `#021E4E`, steel `#164F88`, brand blue `#0172C3`, sky `#72A6CB`, ice `#EFF4F8` and white (plus `deep`, a darker shade of the logo navy, for inverse panels). Tokens live in `src/app/globals.css`.
- **3D and glossy styling:** glass cards (`.glass`), glossy blue and navy surfaces (`.gloss-brand`, `.gloss-navy`), a water-glass sphere (`.orb`), raised icon tiles (`.icon-3d`), hover shine (`.sheen`) and 3D hover lift (`.lift`). The homepage hero shows the logo badge as a tilted coin on the sphere with floating cards. All motion stops when the visitor prefers reduced motion.
- **Layout ideas from sheryians.com:** framed key word in the headline, floating pill navigation, bento grid, scrolling marquee, package cards that stack as you scroll, large outlined footer wordmark. No colours, text or images were taken from that site.
- **Icons:** Lucide only (`lucide-react`), see lucide.dev.
- **Exam and company logos** (IMU-CET, Anglo-Eastern, Synergy, Great Eastern, MSC, Fleet, TORM) are in `public/images/companies/`, supplied by the owner. They keep their own colours, sit on white `LogoPlate` tiles, and are set in `src/lib/catalogue.ts`. They are third-party trademarks: get permission before public launch.
- Type: Space Grotesk (headings) and Inter (body).

## Status

| Area | State |
|---|---|
| Phone + OTP login, registration, Google Sheet copy | Done |
| Mock test engine (timer, autosave, scoring, demo tests) | Done |
| Fair-test rules (watermark, full screen, warnings, auto-submit) | Done |
| Performance reports (free and full), PDF download | Done |
| Student dashboard | Done |
| About, Contact, policies, exam patterns on the site | Done |
| Admin panel + Excel question upload (Phase 5) | Not built |
| Payments with Razorpay (Phase 6) | Not built; checkout shows "opens at launch" |
| Book orders (Phase 7) | Not built |

## Before going live

1. Change the MongoDB Atlas password and remove the `0.0.0.0/0` IP access entry.
2. `SITE_MODE=live` and `NEXT_PUBLIC_SITE_MODE=live`.
3. `OTP_PROVIDER=messagecentral` (or `msg91`) with real keys; remove `ALLOW_TEST_OTP`.
4. `TRUSTED_IP_HEADER` set to the host's client-IP header (Vercel: `x-real-ip`). Live mode refuses OTP login without it.
5. `DEMO_TESTS` and `SEED_TESTS` removed; `ADMIN_PHONES` set to the owner's number.
6. Grievance Officer name and business address added in `src/lib/site.ts`; policies reviewed by a lawyer or CA.
7. Real articles replace the sample updates and blog posts.

## How the code is organised

| Path | Purpose |
|---|---|
| `src/lib/types.ts` | Data shapes shared with the future backend. |
| `src/lib/data.ts` | The only place pages get data from. |
| `src/lib/catalogue.ts` | Real catalogue: products and prices (owner's figures), companies, courses, exams, free tests, books. |
| `src/lib/placeholder-content.ts` | Sample updates, blog posts and videos, labelled "sample" on the site. |
| `src/lib/exam-patterns.ts` | The single source of every exam pattern, used by the test engine and the marketing pages. |
| `src/lib/policies.ts` | Full text of the policy pages (refund 7 days, access 12 months). |
| `src/lib/site.ts` | Site settings: preview/live mode, official email and phone, navigation. Empty values are hidden. |
| `src/lib/server/` | Server-only code: database, sessions, OTP, rate limits, Google Sheet, test engine, reports, dashboard. |
| `src/app/api/` | Route handlers (auth, tests, attempts, reports, dashboard, test media). |
| `src/components/test`, `report`, `dashboard` | Test screen, performance report, student dashboard. |
| `src/components/ui` | Buttons and shared building blocks. |
| `src/components/layout` | Header and footer. |
| `src/components/home` | Homepage sections. |
| `src/components/cards` | Cards for tests, packages, updates and posts. |

## Sections and cart

- **Study Material** (`/study-material`): overview linking to the three areas below.
- **Test Series** (`/test-series`, `/test-series/<slug>`): the 9 paid series and packages. Old `/study-material/<slug>` links redirect here.
- **Mock Tests** (`/mock-tests`): the 3 free tests.
- **Books** (`/books`): our one printed book, *Gateway to IMUCET Exam* (Edition 1), launching soon.

The cart (`src/components/cart/`) stores items in the visitor's browser. Adding a package removes any single series it already contains, and single series already inside a package in the cart show "Included in …". Checkout stays disabled ("Checkout opens at launch") until payments are built in the backend phase.

## Log in and register (`/login`)

- **Register:** Name, Phone (+91, 10 digits), Email, Course (DNS / B.Sc. in Nautical Science / B.Tech in Marine Engineering / GP Rating) → OTP → done.
- **Log in:** Phone → OTP → done. An unregistered number is sent to Register; an already-registered number is sent to Log in.
- Visitors must log in to **start a test** or **buy** (Add to cart, checkout). After logging in they return to the page they came from (`?next=`).
- The header shows the student's name with a menu (number, course, Log out).

Page design: light background with blurred logo-blue blobs, a glass card of fixed height (the same for Log in and Register), and six staggered capsule photos in three columns, the middle one raised (`src/components/auth/CapsuleCollage.tsx`, images in `public/images/login/`). The six photos (two officers, two cadets, two students) were supplied by the owner. Their backgrounds were removed in Canva and each person sits on a solid logo colour (navy, steel, brand blue, bright blue or sky). Replace any of them by dropping a new transparent PNG/WebP into that folder.

**Backend:** `src/lib/auth.ts` → `authService` calls the route handlers in `src/app/api/auth/` (`otp/request`, `otp/verify`, `me`, `logout`). The server re-validates every field, stores students, OTP requests (hashed, 5-minute TTL) and sessions (30 days) in MongoDB (`src/lib/server/db.ts`), and keeps the session in the http-only cookie `mnph_session`. Limits (atomic, `rate_limits` collection): 3 OTPs per number per 10 minutes, 10 per IP per hour (IP read only from `TRUSTED_IP_HEADER`; skipped when unknown), 5 wrong attempts per OTP. A failed SMS send is not counted. Each OTP can be used once and a resend invalidates the previous code. The SMS sender is chosen by `OTP_PROVIDER` (`console` needs `ALLOW_TEST_OTP=true` and is refused in live mode, `messagecentral`, `msg91`) in `src/lib/server/otp-provider.ts`. Numbers in `ADMIN_PHONES` get the `admin` role at login. `src/proxy.ts` sends visitors without a session cookie from `/dashboard`, `/test`, `/report` and `/admin` to `/login?next=…`.

**Google Sheet:** every new registration is posted as JSON `{secret, id, registeredAt, name, phone, email, course}` (`id` is unique per registration so the sheet can skip duplicates) to `GOOGLE_SHEET_WEBHOOK_URL` after the response is sent. Each row is saved to the `sheet_sync_queue` collection first and removed once the sheet replies with JSON `{"ok":true}`; failed rows are retried on the next registration or by `POST /api/internal/sheet-sync` (header `x-sheet-secret` or body `{secret}` = `GOOGLE_SHEET_SECRET`; returns `ok:false` with status 503 while sending still fails). All variables are listed in `.env.example`.

## Mock test engine

- **Data (MongoDB):** `exams`, `tests`, `questions`, `attempts`. Seeded by `src/lib/server/test-seed.ts` when the server connects with `SEED_TESTS=true` (patterns from `src/lib/exam-patterns.ts`). Seeding is insert-only and never overwrites edited documents. Seeded content: the six exam patterns (cutoffs labelled *unofficial*), Great Eastern as `draft`, and the 43 tests. Every test stays `draft` until it has questions and is set to `live`.
- **Demo tests:** `DEMO-SECTIONED` and `DEMO-MIXED` are shown only when `DEMO_TESTS=true`. Remove that variable (or set it to anything else) to hide them.
- **Screen:** `/test/<code>` (`src/components/test/`). Steps: instructions → CBT screen (palette, section tabs, KaTeX) → simple result.
- **API:**
  - `GET /api/tests/<code>` (overview + access) and `POST /api/tests/<code>/start`
  - `GET /api/attempts/<id>`, `POST …/save`, `POST …/submit`, `GET …/result`
  - `GET /api/test-media/<code>/<file>` serves files from `content/test-media/<code>/`, only to students with access. Solution images are served only after the student has submitted an attempt.
- **Server rules:**
  - Access is checked on every request: free tests for any logged-in student; paid tests need the product or a bundle containing it.
  - `attemptsAllowed` is enforced.
  - Timer: `deadlineAt = startedAt + duration`. Any request after the deadline submits the attempt as `time-up`.
  - Correct answers and solutions never leave the server before submission.
  - Scoring happens on submit; per-question, per-subject and overall values are stored exactly in `attempts.result`.

## Book (launching soon)

There is one printed book, *Gateway to IMUCET Exam* (Edition 1), based on the latest IMU-CET exam pattern. Its details live in `plannedBooks` in `src/lib/catalogue.ts` (no price yet). The cover photo was supplied by the owner; its white background was removed and it is saved as `public/images/books/gateway-to-imucet-v2.webp`. `src/components/books/BookCover.tsx` shows it on the homepage, the Books page and in the hero. When the book goes on sale, it will become a product with a price and an order button.

## Videos ("Watch and learn" on the homepage)

The five videos live in `videos` in `src/lib/placeholder-content.ts`. None are published yet, so each card says "Video coming soon".
To publish one, set `status: "published"`, `youtubeUrl` and `duration` on it; the card then links to YouTube.
To use your own thumbnail, put the image in `public/images/videos/` and point `thumbnail` at it (update `photoCredit` or remove the Unsplash credit line).
Current thumbnails are free-licence Unsplash photos; the headline text is drawn over them by the site, not baked into the image.

## Rules

- Pages read data only through `src/lib/data.ts`.
- No unverified dates, exam patterns, statistics or testimonials. Sample content is labelled.
- Bundle savings are calculated from the real prices of the included series.
- The site stays in preview mode (banner + `noindex`) until `NEXT_PUBLIC_SITE_MODE=live` is set.

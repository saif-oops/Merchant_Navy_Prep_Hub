# Merchant Navy Prep Hub — PRD

Mock tests, guidance and books for Merchant Navy aspirants (IMU-CET and sponsorship company exams).
Repo: github.com/saif-oops/Merchant_Navy_Prep_Hub (branch `main`). Last updated: 5 December 2026.

## Stack
- Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4
- MongoDB (official `mongodb` driver, no ORM). Backend = Route Handlers in `src/app/api`
- KaTeX + mhchem for formulas, ExcelJS for question uploads, Vitest for unit tests
- Single Next.js app at the repo root (not React + FastAPI)

## Running on Emergent (platform glue, NOT in git)
- `/app/frontend/package.json`: install from the repo root, `npm run build`, then `next start -p 3000` (never `next dev` in production)
- `/app/backend/server.py`: forward every `/api/*` request from port 8001 to `http://localhost:3000/api/*` (all methods, body, cookies, Set-Cookie, status); pass the client IP in `X-Real-IP`; allow bodies up to 10 MB
- Do not change files under `src/` to make the glue work
- Published apps use Emergent's managed MongoDB (`MONGO_URL`, `DB_NAME` are set by the platform). The live database starts empty: publish once with `SEED_TESTS=true`, then remove it and re-publish. Questions are uploaded again through `/admin`.

## Environment (see `.env.example` for every setting)
- `SITE_MODE` + `NEXT_PUBLIC_SITE_MODE` = `live`; `NEXT_PUBLIC_SITE_URL` = public address
- `OTP_PROVIDER` (`msg91` or `messagecentral`; `console` only with `SITE_MODE=preview` + `ALLOW_TEST_OTP=true`), provider keys, `OTP_HASH_SECRET`
- `TRUSTED_IP_HEADER` (live mode refuses OTP without it), `ADMIN_PHONES`
- `GOOGLE_SHEET_WEBHOOK_URL`, `GOOGLE_SHEET_SECRET`
- `SEED_TESTS`, `DEMO_TESTS`: local/preview only

## Done
- **Login:** phone + OTP. One OTP per phone + purpose, 5 min expiry, 5 tries. Limits: 3 sends per number per 10 min, 10 per IP per hour, 30 checks per IP per hour (MongoDB, TTL). Sessions stored by SHA-256 of the cookie.
- **Registrations** copied to Google Sheet through a retry queue (`/api/internal/sheet-sync`).
- **Mock test engine:**
  - collections: exams, tests, questions, attempts, media
  - server timer, autosave with local backup, resume, 1 attempt per test (demo tests: unlimited)
  - scoring on the server with negative marking
  - anti-cheat: full screen on desktop, tab/blur/PrintScreen/right-click warnings, auto-submit at the limit, watermark
- **Test screen UI:** progress track, timer ring, CBT palette colours (green answered, red not answered, violet marked), keyboard A–D and ←/→, submit summary.
- **Reports** (free and paid, print to PDF), **dashboard** (free tests and bought series in one "My test series" list), **admin panel** (`/admin`):
  - Excel template, upload with images, KaTeX check, preview, publish/unpublish
  - images stored in MongoDB
- **Exam patterns** in `src/lib/exam-patterns.ts`: IMU-CET, Anglo-Eastern, Synergy, Great Eastern (written test, sectioned), MSC, Fleet, TORM.
- **Content and site:**
  - IMU-CET Free Mock Test 1 (Sample Paper 01, 200 questions, KaTeX) uploaded locally
  - full policies, About, Contact (email only; phone number removed)
  - security headers, sitemap/robots/OG image, mobile layout checked at 320–375 px and on iPhone

## Next
1. Security fixes before launch:
   - admin access must re-check `ADMIN_PHONES` on every request
   - escape `= + - @` in Google Sheet rows
   - full CSP + HSTS
2. Login decision: keep phone OTP, or collect the phone and log in by Google/email (optionally verify the phone once). Add Turnstile captcha + a daily SMS cap.
3. SMS provider with DLT registration (entity ID, sender ID, OTP template).
4. Publish on Emergent, link the domain, upload IMUCET-FREE-01 through the live `/admin`.
5. Later: IMU-CET Free Mock Test 2, Anglo-Eastern free test, Razorpay payments, book orders, real articles and updates, Great Eastern cut-off, policies reviewed by a lawyer/CA.

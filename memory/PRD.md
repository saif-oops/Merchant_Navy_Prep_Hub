# Merchant Navy Prep Hub — PRD

Mock tests, guidance and books for Merchant Navy aspirants (IMU-CET and sponsorship company exams).
Repo: github.com/saif-oops/Merchant_Navy_Prep_Hub (branch `main`). Last updated: 30 December 2026.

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
- `EMAIL_PROVIDER` (`gmail` with `GMAIL_USER` + `GMAIL_APP_PASSWORD`, or `resend` with `RESEND_API_KEY` + `EMAIL_FROM`; `console` only with `SITE_MODE=preview` + `ALLOW_TEST_OTP=true`), `OTP_HASH_SECRET`
- Phone OTP (`OTP_PROVIDER`, provider keys) is not used by the login screen; kept for a later switch to SMS
- `TRUSTED_IP_HEADER=x-real-ip` on Emergent (the glue passes the client IP in `X-Real-IP`). Live mode refuses login, registration, password reset and emails without it. `ADMIN_PHONES`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`: required on live (the human check fails closed without the secret)
- Payments: `PAYMENT_PROVIDER` (`instamojo` default, or `razorpay`), `INSTAMOJO_MODE=live` + Instamojo keys (or `rzp_live_` keys). Test-mode payments never unlock anything on live. Instamojo also needs `NEXT_PUBLIC_SITE_URL` (https) on live, or checkout stays closed
- Never set on Emergent: `ALLOW_TEST_CODE_ON_PRODUCTION_BUILD`, `ALLOW_TEST_PAYMENTS` (local testing only)
- `.emergent/stripped_env_names`: Emergent removed `GOOGLE_SHEET_SECRET`; set it again in the deployment settings
- `GOOGLE_SHEET_WEBHOOK_URL`, `GOOGLE_SHEET_SECRET`
- `SEED_TESTS`, `DEMO_TESTS`: local/preview only

## Done
- **Login (Dec 2026):** register with name, phone, email, course and password; a 6-digit code emailed to the student confirms the account (email verified, phone not verified). Log in with phone or email + password. Forgot password: code by email, then a new password (logs out every device). Admin can give a one-time password from `/admin`.
  - scrypt password hashes; email codes as HMAC, 10 min, 5 tries, one per email + purpose (`email_codes`, TTL)
  - limits in MongoDB: wrong passwords per network (30/hour) and per network + account (10 per 15 min), per account only as a backstop (50/hour), so nobody can lock an owner out; 3 codes per email/phone per 10 min
  - login, forgot and reset give the same answer whether or not an account exists; registration needs the same browser to finish (ticket cookie)
  - test code 123456 only in preview, and on production builds only with `ALLOW_TEST_CODE_ON_PRODUCTION_BUILD=true`
  - scrypt N=2^17 for new hashes; old hashes upgraded at the next login
  - at most 2 devices logged in at once; sessions stored by SHA-256 of the cookie
  - phone-OTP routes answer 410; the provider code stays for a later switch to SMS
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
- **Corrections on live tests:** uploading a file with the same question numbers and subjects to a live test shows the answer-key and other changes, saves them in place and re-marks every attempt (answers kept); a different question set needs unpublishing first. A started test can be finished even if it is unpublished meanwhile.
- **Payments:** Instamojo by default (Razorpay switchable). Order saved before the gateway call, same cart within 30 min reuses the order, paid orders re-run the unlock. Razorpay full refunds (`refund.processed` webhook) remove access unless another paid order holds the item; Instamojo refunds: remove access by hand in `/admin`.
- **Admin:** results counted by aggregation, admin action log (`admin_log`, stored only, no tab yet), atomic give-access, orders paged (50), Excel upload size/row limits.
- **Turnstile** (Cloudflare) on Register and Forgot password when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` are set.
- **Exam patterns** in `src/lib/exam-patterns.ts`: IMU-CET, Anglo-Eastern, Synergy, Great Eastern (written test, sectioned), MSC, Fleet, TORM.
- **Content and site:**
  - IMU-CET Free Mock Test 1 (Sample Paper 01, 200 questions, KaTeX) uploaded locally
  - full policies, About, Contact: wireframe globe (d3-geo + bundled world-atlas map) and a form that sends through the website (saved in `contact_messages`, emailed to the site address, shown in the admin Messages tab); the same globe on the footer banner
  - security headers, sitemap/robots/OG image, mobile layout checked at 320–375 px and on iPhone

## Next
1. Test by hand (Turnstile blocks scripted checks): register, login, forgot password, an Instamojo test payment, a mock test and report, admin access/orders/Excel upload, the contact form.
2. Gmail App Password for `merchantnavyprephub@gmail.com` (EMAIL_PROVIDER=gmail); later move to Resend on the own domain.
3. Real Turnstile keys from the Cloudflare dashboard, with the live domain added.
4. Publish on Emergent with the live settings above, link the domain, add the Instamojo webhook for the live domain, upload IMUCET-FREE-01 through the live `/admin` (source files: `D:\IMUCET\Website Upload\IMUCET-FREE-01`).
5. Decide: green/red for right and wrong answers, and the meaning of the * on the hero price card.
6. Later: permission to use the company logos, IMU-CET Free Mock Test 2, Anglo-Eastern free test, admin log tab, an Instamojo "mark refunded" button, book orders, real articles and updates, Great Eastern cut-off, policies reviewed by a lawyer/CA.

# Merchant Navy Prep Hub — PRD
Stack: Next.js 16 (App Router, Cache Components), React 19, TS, Tailwind 4, MongoDB. Backend = Route Handlers in src/app/api.

## Phase 1 (done, Dec 2026): real OTP login + DB + Google Sheet copy
- Routes: /api/auth/otp/request, /api/auth/otp/verify, /api/auth/me, /api/auth/logout, /api/internal/sheet-sync
- Collections: students, otp_requests (one per phone+purpose, TTL), sessions (TTL), rate_limits (atomic, TTL), sheet_sync_queue
- OTP providers: console (needs ALLOW_TEST_OTP=true, never in live), messagecentral, msg91 (not tried with real keys)
- Atomic rate limits (3/number/10 min, 10/IP/hour via TRUSTED_IP_HEADER only), single-use OTP, resend invalidates
- Sheet rows carry unique id; queued first, retried; retry endpoint returns ok:false (503) while failing
- proxy.ts gates /dashboard,/test,/report,/admin
- Preview glue (not in git): /app/frontend/package.json builds+serves Next on 3000; /app/backend/server.py forwards /api from 8001 to Next

## Dec 2026: Google Sheet live
- GOOGLE_SHEET_WEBHOOK_URL in .env.local; GOOGLE_SHEET_SECRET saved as a platform secret
- Delivery requires an Apps Script reply of {ok:true}; the flush skips failed rows; .env.example un-ignored

## Phase 2A (done, Dec 2026): mock test engine
- exams/tests/questions/attempts collections, seed (6 patterns + Great Eastern draft, 43 tests draft, 2 demo tests behind DEMO_TESTS=true)
- /test/[code]: instructions, CBT screen (palette, sections, KaTeX, mobile drawer), server timer, autosave + local backup, resume, submit dialog, result
- Server-only scoring stored in attempts.result (per question/subject/overall); media route with access check
- Fixes: SITE_MODE runtime check for test OTP; provider failure on verify not counted; sheet queue insert retries + sheetPending fallback

## Backlog
- P0 Phase 2B: anti-screenshot measures, watermark, violations (maxViolations)
- P1: admin Excel question importer; reports page

- P0: real SMS keys; Apps Script dedupe by id
- P1: /dashboard, /admin pages (server-side session + role checks)
- P2: cross-tab logout sync, /register alias, ticker reduced-motion fix

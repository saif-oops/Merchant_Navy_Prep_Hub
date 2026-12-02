# Test credentials
- Login is phone + OTP. With OTP_PROVIDER=console and ALLOW_TEST_OTP=true (preview .env.local) the code is always 123456.
- Any 10-digit number starting 6-9 can register. Existing test student: 9822200001 (logged out).
- Sheet retry secret: real value is the platform secret GOOGLE_SHEET_SECRET (header x-sheet-secret). Test students 9833300001/9833300002 were sent to the real sheet.
- Mock tests: DEMO-SECTIONED / DEMO-MIXED (DEMO_TESTS=true). 1 attempt each; reset with db.attempts.deleteMany({studentId: <id>}).
- Existing test students for login (OTP 123456): 9811100001, 9811100002, 9822200001, 9833300001, 9833300002. Do not register new ones (each writes a row to the real Google Sheet).

# Test credentials
- Login is phone + OTP. With OTP_PROVIDER=console and ALLOW_TEST_OTP=true (preview .env.local) the code is always 123456.
- Any 10-digit number starting 6-9 can register. Existing test student: 9822200001 (logged out).
- Sheet retry secret: real value is the platform secret GOOGLE_SHEET_SECRET (header x-sheet-secret). Test students 9833300001/9833300002 were sent to the real sheet.

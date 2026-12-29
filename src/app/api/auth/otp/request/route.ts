import { fail } from "@/lib/server/request";

/**
 * The old phone-OTP sign-up and login. Replaced by email-code registration and password login
 * (/api/auth/register/*, /api/auth/login); kept only so old pages get a clear answer.
 */
export function POST() {
  return fail("This sign-in method is no longer available. Please reload the page and log in with your password.", 410, "gone");
}

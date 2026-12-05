import { site } from "./site";

/**
 * Full text of the policy pages. Business rules decided by the owner:
 * - Refund: within 7 days of purchase if no test of that product has been started.
 * - Access: 12 months from the date of purchase.
 * The Grievance Officer's name and a business address are not published yet;
 * add them to `site` and they appear on these pages.
 */

export type PolicyBlock = string | { list: string[] };

export interface PolicySection {
  heading: string;
  body: PolicyBlock[];
}

export interface Policy {
  slug: PolicySlug;
  title: string;
  /** Shown to search engines and under the page title. */
  description: string;
  sections: PolicySection[];
}

export type PolicySlug = "privacy" | "terms" | "refund-policy" | "shipping-policy" | "disclaimer" | "grievance";

/** Date the policy text was last changed. Update it whenever a policy changes. */
export const POLICIES_UPDATED = "4 December 2026";

export const REFUND_DAYS = 7;
export const ACCESS_MONTHS = 12;
export const ACK_HOURS = 48;
export const RESOLVE_DAYS = 15;

const email = site.contact.email ?? "";
const phone = site.contact.phone;
/** "email@x" or "email@x or +91 ..." when a phone number is listed. */
const emailOrPhone = (verb: string) => (phone ? `${verb} ${email} or call ${phone}` : `${verb} ${email}`);

export const policies: Record<PolicySlug, Policy> = {
  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    description:
      "What personal data Merchant Navy Prep Hub collects, why, who it is shared with, how long it is kept and how to access or delete it.",
    sections: [
      {
        heading: "Who we are",
        body: [
          `${site.name} ("we", "us") runs this website, which offers mock tests, study material, admission updates and guidance for Merchant Navy aspirants in India. This policy explains how we handle your personal data under the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.`,
        ],
      },
      {
        heading: "What we collect",
        body: [
          {
            list: [
              "At registration: your full name, mobile number, email address and the course you are preparing for.",
              "When you take a test: your answers, time spent on each question, marked-for-review flags and any fair-test warnings (for example leaving the test window).",
              "When you buy: the product, amount, date and payment reference. We never see or store your card, UPI PIN or bank login; these are handled by the payment gateway.",
              "For book orders (when books go on sale): your delivery name, address, pin code and phone number.",
              "For security: the IP address and browser of login requests, used to stop password guessing and misuse of email codes.",
            ],
          },
        ],
      },
      {
        heading: "Why we use it",
        body: [
          {
            list: [
              "To create your account, confirm your email with a one-time code, and log you in with your password.",
              "To run your tests, save your answers and build your performance reports.",
              "To give you access to what you bought and to deliver books.",
              "To answer your questions and complaints.",
              "To send you exam updates and offers by SMS, WhatsApp or email, only if you agree. You can stop these at any time by writing to us.",
              "To keep the site safe and to prevent cheating and account sharing.",
            ],
          },
          "We do not sell your personal data, and we do not use advertising trackers on this site.",
        ],
      },
      {
        heading: "Cookies",
        body: [
          "We use one essential cookie that keeps you logged in for up to 30 days. The site does not work without it. We do not use advertising or analytics cookies.",
        ],
      },
      {
        heading: "Who we share it with",
        body: [
          "We share only what each service needs to do its job for us:",
          {
            list: [
              "Email providers (such as Google), to send your registration and password reset codes.",
              "Our cloud database and hosting providers, which store the site's data on secure servers.",
              "Google Workspace, where a copy of each registration (name, phone, email, course) is kept for our team.",
              "Payment gateways, to process payments.",
              "Courier partners, to deliver books.",
              "Government authorities, only when the law requires it.",
            ],
          },
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "We keep your account data while your account is active. If you ask us to delete your account, we delete your personal data within 30 days, except payment records, which tax laws require us to keep for a fixed period.",
        ],
      },
      {
        heading: "Your rights",
        body: [
          "You can ask us to show you the data we hold about you, correct it, delete it, or stop sending you updates. You can also name someone to exercise these rights for you if you are unable to. Write to us from your registered email or mention your registered mobile number so we can confirm it is you.",
        ],
      },
      {
        heading: "Students under 18",
        body: [
          "If you are under 18, a parent or guardian must agree to your registration and to this policy. We never use a student's data for advertising.",
        ],
      },
      {
        heading: "Keeping data safe",
        body: [
          "Data travels over encrypted connections. Passwords and one-time codes are stored only as secure fingerprints (codes also expire within minutes), and access to the database is limited to the people who run the site. No system is perfectly secure; if a breach affects your data, we will tell you and the authorities as the law requires.",
        ],
      },
      {
        heading: "Changes to this policy",
        body: [
          "If we change this policy, we will update the date at the top of this page.",
        ],
      },
    ],
  },

  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    description:
      "Rules for using Merchant Navy Prep Hub: accounts, mock tests, study material, prices, access validity and limits of liability.",
    sections: [
      {
        heading: "Agreement",
        body: [
          `By registering on or buying from ${site.name}, you agree to these terms, our Privacy Policy and our Refund & Cancellation Policy. If you are under 18, a parent or guardian must agree on your behalf.`,
        ],
      },
      {
        heading: "Your account",
        body: [
          {
            list: [
              "One account per person, linked to one mobile number and one email. You log in with your phone number or email and your password, and can be logged in on at most two devices at a time.",
              "Your account is for your own use only. Sharing it, or letting someone else take tests for you, is not allowed; we may suspend accounts that are shared.",
              "Keep your password to yourself and the information in your account correct. You can change your name in your dashboard; to change your phone number or email, write to us.",
            ],
          },
        ],
      },
      {
        heading: "Mock tests and fair-test rules",
        body: [
          "Our mock tests follow the latest known pattern of each exam (number of questions, time and marking), so you can practise under exam conditions. They are practice papers written by us, not the official question papers.",
          {
            list: [
              "The timer runs on our server. When time is up, the test is submitted automatically.",
              "Leaving the test window, switching tabs, exiting full screen, taking screenshots or right-clicking counts as a fair-test warning. After the number of warnings shown before the test starts, the test is submitted automatically.",
              "Each test page carries a watermark with your name and part of your phone number.",
            ],
          },
        ],
      },
      {
        heading: "Our content",
        body: [
          "All questions, solutions, reports, videos, books and text on this site belong to us or are used with permission. You may use them for your own preparation only. Copying, recording, photographing, selling or sharing them in any form, including in groups and channels, is not allowed and may lead to your account being closed and legal action.",
        ],
      },
      {
        heading: "Prices, payment and access",
        body: [
          {
            list: [
              "Prices are in Indian rupees and include applicable taxes unless stated otherwise.",
              "Payments are made through a secure payment gateway. Access starts once the payment is confirmed.",
              `Access to a test series or package lasts ${ACCESS_MONTHS} months from the date of purchase.`,
              "We may change prices at any time; this does not affect what you have already bought.",
            ],
          },
        ],
      },
      {
        heading: "Updates and guidance",
        body: [
          "We check admission news and exam information carefully, but exam bodies and companies can change dates, patterns and eligibility at any time. Always confirm on the official website before you act.",
        ],
      },
      {
        heading: "No guarantee of results",
        body: [
          "Our tests, reports and guidance help you prepare, but we do not guarantee admission, sponsorship, selection, a job or any particular score.",
        ],
      },
      {
        heading: "Availability",
        body: [
          "We try to keep the site running at all times, but it may be unavailable for maintenance or because of problems outside our control. If a problem on our side interrupts a test, contact us and we will look into it.",
        ],
      },
      {
        heading: "Limit of liability",
        body: [
          "To the extent the law allows, our total liability for any claim about a product is limited to the amount you paid for that product.",
        ],
      },
      {
        heading: "Ending your access",
        body: [
          "You can stop using the site at any time and ask us to delete your account. We may suspend or close an account that breaks these terms.",
        ],
      },
      {
        heading: "Law and changes",
        body: [
          "These terms are governed by the laws of India. We may update these terms; the date at the top of this page shows the latest version, and continuing to use the site means you accept it.",
        ],
      },
    ],
  },

  "refund-policy": {
    slug: "refund-policy",
    title: "Refund & Cancellation Policy",
    description: `When test series, packages and book orders can be refunded or cancelled, how to ask, and how long refunds take.`,
    sections: [
      {
        heading: "Test series and packages",
        body: [
          `You can cancel a test series or package and get a full refund within ${REFUND_DAYS} days of purchase, as long as you have not started any test in it.`,
          {
            list: [
              "Once any test in a series or package has been started, that purchase cannot be refunded, because the paper has been opened.",
              "A package is one purchase: starting a test from any series inside it counts as starting the package.",
              `After ${REFUND_DAYS} days, purchases cannot be refunded.`,
            ],
          },
        ],
      },
      {
        heading: "Failed or double payments",
        body: [
          "If money left your account but the purchase did not go through, or you were charged twice for the same product, the extra amount is always refunded in full, whatever the time since payment.",
        ],
      },
      {
        heading: "How to ask for a refund",
        body: [
          `${phone ? `Email ${email} from your registered email, or call ${phone}` : `Email ${email} from your registered email`}. Tell us your registered mobile number, the product name and the payment date or reference.`,
        ],
      },
      {
        heading: "How long it takes",
        body: [
          `We reply within ${ACK_HOURS} hours. Approved refunds are sent to the original payment method within 7 working days; your bank or UPI app may take a few more days to show it.`,
        ],
      },
      {
        heading: "Books (when they go on sale)",
        body: [
          {
            list: [
              "You can cancel a book order for a full refund until it is dispatched.",
              "If a book arrives damaged, misprinted or wrong, tell us within 48 hours of delivery with a photo and we will replace it at no cost.",
              "Books in good condition cannot be returned after delivery.",
            ],
          },
        ],
      },
    ],
  },

  "shipping-policy": {
    slug: "shipping-policy",
    title: "Shipping & Delivery Policy",
    description: "How you get digital products after payment, and how printed books will be delivered.",
    sections: [
      {
        heading: "Digital products",
        body: [
          "Test series and packages are delivered online. Nothing is shipped.",
          {
            list: [
              "Access appears in your dashboard as soon as the payment is confirmed, usually within a few minutes.",
              `Log in with your registered mobile number to start your tests. Access lasts ${ACCESS_MONTHS} months from the date of purchase.`,
              `If you have paid but cannot see your purchase after 2 hours, ${emailOrPhone("email")} with your payment reference.`,
            ],
          },
        ],
      },
      {
        heading: "Printed books",
        body: [
          "Our IMU-CET book is not on sale yet. When it is, books will be sent by courier to addresses in India. The delivery charge (if any), dispatch time and expected delivery time will be shown before you pay, and you will get a tracking number once the book is dispatched.",
        ],
      },
      {
        heading: "Wrong address or failed delivery",
        body: [
          "Please check your address and pin code before you pay. If the courier cannot deliver because the address is wrong or nobody accepts the parcel, we will help you arrange a second delivery; the extra courier charge may be payable.",
        ],
      },
    ],
  },

  disclaimer: {
    slug: "disclaimer",
    title: "Disclaimer",
    description:
      "Merchant Navy Prep Hub is independent of IMU, DG Shipping and the shipping companies named on the site, and does not guarantee admission or selection.",
    sections: [
      {
        heading: "Independent platform",
        body: [site.disclaimer],
      },
      {
        heading: "Practice tests, not official papers",
        body: [
          "Our mock tests are written by us to match the latest known pattern of each exam. They are not the official question papers of any university or company, and the real exam may differ.",
        ],
      },
      {
        heading: "No guarantee",
        body: [
          "Using our tests, reports, books or guidance does not guarantee admission, sponsorship, selection, a job or any particular score.",
        ],
      },
      {
        heading: "Accuracy of information",
        body: [
          "We check admission updates and exam details carefully, but exam bodies and companies change dates, fees, patterns and eligibility without notice. Always confirm on the official website before you apply or pay any fee.",
        ],
      },
      {
        heading: "Links to other websites",
        body: [
          "Links to official and other websites are given for your convenience. We are not responsible for their content or for any change to it.",
        ],
      },
    ],
  },

  grievance: {
    slug: "grievance",
    title: "Grievance Redressal",
    description: `How to raise a complaint with Merchant Navy Prep Hub, and our timelines: a reply within ${ACK_HOURS} hours and a resolution within ${RESOLVE_DAYS} days.`,
    sections: [
      {
        heading: "Raise a complaint",
        body: [
          `If you have a problem with a purchase, a test, your account, your data or anything on this site, contact our Grievance Officer at ${phone ? `${email} or ${phone}` : email}.`,
          "To help us resolve it quickly, include:",
          {
            list: [
              "your name and registered mobile number;",
              "what went wrong and when;",
              "the product name and payment reference, if it is about a purchase;",
              "a screenshot, if it is about something shown on the site.",
            ],
          },
        ],
      },
      {
        heading: "Our timelines",
        body: [
          {
            list: [
              `We acknowledge every complaint within ${ACK_HOURS} hours and give you a reference.`,
              `We resolve it within ${RESOLVE_DAYS} days. If it needs longer, we tell you why and when to expect an answer.`,
            ],
          },
        ],
      },
      {
        heading: "If you are not satisfied",
        body: [
          "If you are not happy with our answer, you can contact the National Consumer Helpline on 1915 or at consumerhelpline.gov.in.",
        ],
      },
    ],
  },
};

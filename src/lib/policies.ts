import { site } from "./site";

/**
 * Full text of the policy pages. Business rules decided by the owner:
 * - Refund: within 7 days of purchase if no test of that product has been started.
 * - Access: 12 months from the date of purchase.
 * Details not decided yet (owner name, Udyam number, address, phone, Grievance
 * Officer, court city) live in `site`; the text below uses them once they are filled in.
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
export const POLICIES_UPDATED = "21 December 2026";

export const REFUND_DAYS = 7;
export const ACCESS_MONTHS = 12;
export const ACK_HOURS = 48;
export const RESOLVE_DAYS = 15;
/** Days within which we answer a request about your personal data. */
export const DATA_REQUEST_DAYS = 30;

const email = site.contact.email ?? "";
const phone = site.contact.phone;
const address = site.contact.address;
const { ownerName, businessType, udyam, city } = site.legal;
const officer = site.grievanceOfficer;
/** "email@x" or "email@x or +91 ..." when a phone number is listed. */
const emailOrPhone = (verb: string) => (phone ? `${verb} ${email} or call ${phone}` : `${verb} ${email}`);
const contactLine = phone ? `${email} or ${phone}` : email;
const officerLine = officer
  ? `${officer.name}, Grievance Officer, at ${officer.email}${phone ? ` or ${phone}` : ""}`
  : `our Grievance Officer at ${contactLine}`;

/** "Merchant Navy Prep Hub, a sole proprietorship of A B (Udyam UDYAM-..), address ..." with whatever is known. */
const whoWeAre = [
  `${site.name} is ${ownerName ? `a ${businessType} owned by ${ownerName}` : `run as a ${businessType}`}`,
  udyam ? `, registered as an MSME under Udyam Registration Number ${udyam}` : "",
  address ? `, with its place of business at ${address}` : "",
  ".",
].join("");

const courts = city ? `the courts at ${city}` : "the courts that have jurisdiction where we carry on business";

export const policies: Record<PolicySlug, Policy> = {
  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    description:
      "What personal data Merchant Navy Prep Hub collects, why, who it is shared with, how long it is kept, and how to see, correct or delete it.",
    sections: [
      {
        heading: "Who we are",
        body: [
          `${whoWeAre} We decide how and why your personal data is used, so under the Digital Personal Data Protection Act, 2023 we are the "Data Fiduciary" for it. This policy also follows the Information Technology Act, 2000 and the rules made under it.`,
          `This policy covers this website and every service on it: registration, free and paid mock tests, reports, study material, admission updates, guidance, and book orders when books go on sale.`,
        ],
      },
      {
        heading: "The short version",
        body: [
          {
            list: [
              "We collect only what we need to run your tests, give you what you bought and keep the site safe.",
              "We never see your card, UPI PIN or bank login. The payment gateway handles them.",
              "We do not sell your data, and we do not use advertising or tracking cookies.",
              `You can ask us to show, correct or delete your data at any time by writing to ${email}.`,
            ],
          },
        ],
      },
      {
        heading: "What we collect",
        body: [
          {
            list: [
              "When you register: your full name, mobile number, email address, the course you are preparing for, and your password (stored only as a secure fingerprint, never as text).",
              "When you take a test: your answers, time spent on each question, marked-for-review flags, your scores and reports, and any fair-test warnings (for example leaving the test window).",
              "When you buy: the product, amount, date, order number and payment reference. The payment gateway confirms whether the payment succeeded; it does not share your card or bank details with us.",
              "When you order a book (once books are on sale): the delivery name, address, pin code and phone number.",
              "When you contact us: your message and our reply.",
              "For security: the IP address, browser and time of logins and other sensitive requests, and the result of an automatic bot check on the login and registration forms.",
            ],
          },
          "We do not ask for your Aadhaar, PAN, bank details, medical records or any ID document.",
        ],
      },
      {
        heading: "Why we use it",
        body: [
          {
            list: [
              "To create your account, confirm your email with a one-time code and let you log in.",
              "To run your tests, save your answers and build your score reports and progress charts.",
              "To give you access to what you bought, send receipts and deliver books.",
              "To answer your questions, complaints and refund requests.",
              "To send messages you need about your account and purchases, such as login codes and payment receipts.",
              "To send exam updates and offers by email, SMS or WhatsApp, only if you have agreed. You can stop these at any time.",
              "To keep the site safe and stop cheating, account sharing, password guessing and misuse.",
              "To keep records that tax and other laws require.",
            ],
          },
          "We use your data only for these purposes. If we ever want to use it for something new, we will ask you first.",
        ],
      },
      {
        heading: "Your consent",
        body: [
          "By registering, you agree to us using your data as this policy describes. You can withdraw this consent at any time by writing to us or by asking us to delete your account. Withdrawing does not affect what we did before, but we will no longer be able to run your account, so any access you bought ends with it. Records the law requires us to keep, such as payment records, stay for the time the law sets.",
        ],
      },
      {
        heading: "Cookies",
        body: [
          "We use one essential cookie that keeps you logged in for up to 30 days. The site cannot log you in without it.",
          "The payment gateway's checkout window and the bot check on our login form may set their own cookies, which they need to work securely. We do not use advertising, analytics or social media tracking cookies.",
        ],
      },
      {
        heading: "Who we share it with",
        body: [
          "We share only what each service needs to do its job for us. Each of them is bound to keep your data safe and use it only for that job.",
          {
            list: [
              "Our payment gateway (Instamojo, or Razorpay if we change gateway), to process payments and refunds.",
              "Our hosting and cloud database providers, which store the site and its data on secure servers.",
              "Our email provider (Google), to send login codes and receipts.",
              "Google Workspace, where our team keeps a copy of each registration (name, phone, email, course) to answer queries.",
              "Cloudflare, which runs the bot check on our login and registration forms.",
              "Courier partners, to deliver books.",
              "Government, police or courts, only when the law requires us to.",
            ],
          },
          "Some of these providers may store data on servers outside India. We use only providers that protect it to the standard Indian law requires, and we never send it to a country the Government of India has restricted.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          {
            list: [
              "Account, test and report data: while your account is active. If you ask us to delete your account, we delete this within 30 days.",
              "Payment and invoice records: for the period tax laws require, even after the account is deleted.",
              "Security logs: for at least 1 year, as the law requires, and then deleted.",
            ],
          },
        ],
      },
      {
        heading: "Your rights",
        body: [
          "Under the Digital Personal Data Protection Act, 2023 you can:",
          {
            list: [
              "ask for a summary of the personal data we hold about you and who we have shared it with;",
              "ask us to correct, complete or update it (you can change your name in your dashboard yourself);",
              "ask us to delete it, or withdraw your consent;",
              "stop promotional messages at any time;",
              "name another person to use these rights for you if you die or cannot act yourself;",
              "complain to our Grievance Officer, and if you are not satisfied, to the Data Protection Board of India.",
            ],
          },
          `Write to ${email} from your registered email, or mention your registered mobile number, so we can confirm it is you. We reply within ${DATA_REQUEST_DAYS} days.`,
        ],
      },
      {
        heading: "Students under 18",
        body: [
          "If you are under 18, a parent or guardian must give consent before you register and must agree to this policy. We may ask the parent or guardian to confirm this. We never track students' behaviour for advertising or show them targeted ads.",
        ],
      },
      {
        heading: "Keeping data safe",
        body: [
          "All data travels over encrypted (HTTPS) connections. Passwords and one-time codes are stored only as secure fingerprints, and codes expire within minutes. Logins are protected against password guessing, and only the people who run the site can access the database.",
          "No system is perfectly secure. If a breach affects your data, we will tell you without delay, explain what happened and what you can do, and report it to the Data Protection Board of India as the law requires.",
        ],
      },
      {
        heading: "Contact for data questions",
        body: [
          `For any question, request or complaint about your personal data, contact ${officerLine}. We acknowledge every request within ${ACK_HOURS} hours.`,
          "You can also ask for this policy in Hindi.",
        ],
      },
      {
        heading: "Changes to this policy",
        body: [
          "If we change this policy, we will update the date at the top of this page. If a change affects how we use your data in an important way, we will also tell you by email before it takes effect.",
        ],
      },
    ],
  },

  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    description:
      "Rules for using Merchant Navy Prep Hub: accounts, mock tests, fair use, prices, access validity, liability and how disputes are handled.",
    sections: [
      {
        heading: "Who we are",
        body: [
          `${whoWeAre} In these terms, "we", "us" and "our" mean ${site.name}, and "you" means anyone who visits, registers on or buys from this website.`,
        ],
      },
      {
        heading: "Agreement",
        body: [
          `By registering on or buying from ${site.name}, you agree to these terms, our Privacy Policy, our Refund & Cancellation Policy and our Disclaimer. If you do not agree, please do not use the site.`,
          "If you are under 18, a parent or guardian must agree to these terms for you and is responsible for your use of the site.",
        ],
      },
      {
        heading: "Your account",
        body: [
          {
            list: [
              "Give correct details when you register. One account per person, linked to one mobile number and one email.",
              "You log in with your phone number or email and your password, and can be logged in on at most two devices at a time.",
              "Your account is for your own use only. Sharing it, selling it, or letting someone else take tests for you is not allowed, and we may suspend shared accounts.",
              "Keep your password secret. Tell us at once if you think someone else has used your account. You are responsible for what is done from your account until you tell us.",
              "You can change your name in your dashboard. To change your phone number or email, write to us.",
            ],
          },
        ],
      },
      {
        heading: "Messages we send you",
        body: [
          "We send messages you need, such as login codes, payment receipts and replies to your requests, to your registered email and phone. Exam updates and offers are sent only if you agree, and you can stop them at any time.",
        ],
      },
      {
        heading: "Mock tests and fair-test rules",
        body: [
          "Our mock tests follow the latest known pattern of each exam (number of questions, time and marking), so you can practise under exam conditions. They are practice papers written by us, not official question papers.",
          {
            list: [
              "The timer runs on our server. When time is up, the test is submitted automatically.",
              "Leaving the test window, switching tabs, exiting full screen, taking screenshots or right-clicking counts as a fair-test warning. After the number of warnings shown before the test starts, the test is submitted automatically.",
              "Each test page carries a watermark with your name and part of your phone number.",
              "Your score and rank are for practice only and do not predict your result in the real exam.",
              "If you think a question or answer is wrong, write to us with the test name and question number. If we agree, we correct it and update the scores.",
            ],
          },
        ],
      },
      {
        heading: "Fair use of the site",
        body: [
          "You agree not to:",
          {
            list: [
              "copy, record, photograph, download, sell or share our questions, solutions or reports, including in WhatsApp or Telegram groups and channels;",
              "use bots, scripts or other automatic tools to read, copy or take tests;",
              "try to break into, overload or get around the security of the site, or access another person's account;",
              "give false details, pretend to be someone else, or use someone else's payment method without permission;",
              "post or send anything unlawful, abusive or harmful to other users or to our team.",
            ],
          },
          "If you break these rules, we may suspend or close your account. Where a purchase is closed for this reason, no refund is due for it.",
        ],
      },
      {
        heading: "Our content",
        body: [
          `All questions, solutions, reports, videos, books, designs and text on this site belong to ${site.name} or are used with permission, and are protected by copyright law. Buying a product gives you a personal, non-transferable right to use it for your own preparation during its access period; it does not transfer ownership of any content. Copying or sharing it in any form may lead to your account being closed and to legal action.`,
          "Names and logos of universities, regulators and shipping companies belong to their owners and are used only to say which exam a test prepares for.",
        ],
      },
      {
        heading: "Prices, payment and access",
        body: [
          {
            list: [
              "Prices are in Indian rupees and include applicable taxes unless the page says otherwise.",
              "Payments are made through a secure, RBI-authorised payment gateway (currently Instamojo). We never see or store your card or bank details. Access starts once the payment is confirmed, usually within minutes.",
              `Access to a test series or package lasts ${ACCESS_MONTHS} months from the date of purchase. Tests marked "coming soon" are added as they are ready.`,
              "We may change prices or offers at any time. This does not affect anything you have already bought.",
              "If a price was shown wrongly because of an obvious error, we may cancel that order and refund you in full.",
              "Refunds and cancellations follow our Refund & Cancellation Policy.",
            ],
          },
        ],
      },
      {
        heading: "Free tests",
        body: [
          "Free mock tests are available to registered users at no charge. We may change, limit or remove free tests at any time.",
        ],
      },
      {
        heading: "Updates and guidance",
        body: [
          "We check admission news, company drives and exam information carefully, but exam bodies and companies can change dates, fees, patterns and eligibility at any time. Always confirm on the official website before you apply or pay any fee.",
        ],
      },
      {
        heading: "No guarantee of results",
        body: [
          `${site.name} is independent and is not part of, or approved by, the Indian Maritime University, the Directorate General of Shipping or any shipping company. Our tests, reports and guidance help you prepare, but we do not guarantee admission, sponsorship, selection, a job or any particular score.`,
        ],
      },
      {
        heading: "Other services we use",
        body: [
          "Payments, emails, hosting and bot checks are provided by other companies (listed in our Privacy Policy). Their own terms also apply when you use them, for example on the payment screen.",
        ],
      },
      {
        heading: "Availability",
        body: [
          "We try to keep the site running at all times, but it may be unavailable for maintenance or because of problems outside our control. If a problem on our side interrupts a test, contact us and we will look into it and put it right.",
        ],
      },
      {
        heading: "Limit of liability",
        body: [
          "We provide the site with reasonable care and skill. To the extent the law allows, we are not responsible for indirect losses (such as a missed exam or opportunity), and our total liability for any claim about a product is limited to the amount you paid for that product. Nothing in these terms takes away your rights under the Consumer Protection Act, 2019.",
        ],
      },
      {
        heading: "Your responsibility",
        body: [
          "If you break these terms or the law while using the site (for example by sharing our paid content), you agree to cover the loss and legal costs this causes us.",
        ],
      },
      {
        heading: "Events outside our control",
        body: [
          "We are not responsible for delays or failures caused by events we cannot reasonably control, such as internet or power failures, outages at our service providers, natural disasters or government orders. We will restore the service as soon as we can.",
        ],
      },
      {
        heading: "Ending your access",
        body: [
          "You can stop using the site at any time and ask us to delete your account. We may suspend or close an account that breaks these terms; where possible we will tell you why first and let you reply.",
        ],
      },
      {
        heading: "Disputes",
        body: [
          `If you have a complaint, please contact ${officerLine} first; most problems are solved this way within ${RESOLVE_DAYS} days. These terms are governed by the laws of India, and any dispute is subject to ${courts}. This does not stop you from approaching a consumer commission under the Consumer Protection Act, 2019.`,
        ],
      },
      {
        heading: "General",
        body: [
          {
            list: [
              "These terms, with the policies named above, are the whole agreement between you and us about using the site.",
              "If a court finds any part of these terms invalid, the rest still applies.",
              "If we do not enforce a term straight away, we can still enforce it later.",
            ],
          },
        ],
      },
      {
        heading: "Changes to these terms",
        body: [
          "We may update these terms. The date at the top of this page shows the latest version. Important changes will also be emailed to registered users before they take effect. Continuing to use the site after that means you accept them; changes never take away access you have already bought.",
        ],
      },
      {
        heading: "Contact",
        body: [`Questions about these terms: ${contactLine}.${address ? ` Address: ${address}.` : ""}`],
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
              "Free tests have no charge, so there is nothing to refund.",
            ],
          },
        ],
      },
      {
        heading: "Failed or double payments",
        body: [
          "If money left your account but the purchase did not go through, or you were charged twice for the same product, the extra amount is always refunded in full, whatever the time since payment. Most failed payments are reversed automatically by your bank within 5 to 7 working days.",
        ],
      },
      {
        heading: "If we cannot provide what you bought",
        body: [
          "If we withdraw a product before its access period ends, or a fault on our side stops you from using it and we cannot fix it, we will give you a matching replacement or refund the unused part of the price.",
        ],
      },
      {
        heading: "When refunds do not apply",
        body: [
          {
            list: [
              "Changing your mind after starting a test.",
              "Not being able to use the product because of your own device or internet problems (our minimum needs are a recent browser and a stable connection).",
              "Accounts closed for breaking our Terms & Conditions, such as sharing paid content.",
            ],
          },
        ],
      },
      {
        heading: "How to ask for a refund",
        body: [
          `${phone ? `Email ${email} from your registered email, or call ${phone}` : `Email ${email} from your registered email`}. Tell us your registered mobile number, the product name and the payment date or order number (it is on your receipt in your dashboard under Orders).`,
        ],
      },
      {
        heading: "How long it takes",
        body: [
          `We reply within ${ACK_HOURS} hours. Approved refunds are sent to the original payment method within 7 working days; your bank or UPI app may take a few more days to show it. Refunds are never paid in cash or to a different account.`,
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
              "Access appears in your dashboard under My tests as soon as the payment is confirmed, usually within a few minutes. You also get a receipt in Orders.",
              `Log in with your registered mobile number or email to start your tests. Access lasts ${ACCESS_MONTHS} months from the date of purchase.`,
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
        heading: "Beware of fraud",
        body: [
          "We never ask for money to get you a sponsorship, a seat or a job, and we never collect payment outside this website's checkout. If anyone asks you for money in our name, do not pay and report it to us.",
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
        heading: "Grievance Officer",
        body: [
          officer
            ? `Our Grievance Officer is ${officer.name}. Email ${officer.email}${phone ? ` or call ${phone}` : ""}.`
            : `Our Grievance Officer can be reached at ${contactLine}.`,
          ...(address ? [`Postal address: ${address}.`] : []),
          "The Grievance Officer also handles questions and requests about your personal data.",
        ],
      },
      {
        heading: "Raise a complaint",
        body: [
          "If you have a problem with a purchase, a test, your account, your data or anything on this site, write to the Grievance Officer. To help us resolve it quickly, include:",
          {
            list: [
              "your name and registered mobile number;",
              "what went wrong and when;",
              "the product name and order number or payment reference, if it is about a purchase;",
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
          {
            list: [
              "For purchases and services: the National Consumer Helpline on 1915 or at consumerhelpline.gov.in, or your district consumer commission.",
              "For personal data: the Data Protection Board of India.",
            ],
          },
        ],
      },
    ],
  },
};

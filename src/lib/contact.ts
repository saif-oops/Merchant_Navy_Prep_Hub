/** Contact us form: shared by the form (browser) and the API (server). */

export const CONTACT_TOPICS = [
  "Login and password",
  "Problem during a test",
  "Payments and refunds",
  "Mock tests and packages",
  "Complaint",
  "Something else",
] as const;

export const CONTACT_LIMITS = { name: 80, email: 200, messageMin: 10, messageMax: 3000 } as const;

/** One message as the admin panel shows it. */
export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  topic: string;
  message: string;
  status: "new" | "done";
  emailed: boolean;
  createdAt: string;
}

export interface AdminMessagesData {
  rows: ContactMessageRow[];
  total: number;
  newCount: number;
  page: number;
  pageSize: number;
}

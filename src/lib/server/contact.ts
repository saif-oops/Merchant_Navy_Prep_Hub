import "server-only";
import { ObjectId } from "mongodb";
import type { AdminMessagesData, ContactMessageRow } from "@/lib/contact";
import { site } from "@/lib/site";
import { getDb, type ContactMessageDoc } from "./db";
import { getEmailSender } from "./email";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Save a Contact us message. The copy to the site inbox is sent separately (see emailContactMessage). */
export async function saveContactMessage(msg: Omit<ContactMessageDoc, "_id" | "status" | "emailed" | "createdAt">): Promise<ObjectId> {
  const { contactMessages } = await getDb();
  const { insertedId } = await contactMessages.insertOne({ ...msg, status: "new", emailed: false, createdAt: new Date() });
  return insertedId;
}

/** Email the message to the site inbox, with Reply going to the visitor. Never throws: the message is already saved. */
export async function emailContactMessage(id: ObjectId, msg: Pick<ContactMessageDoc, "name" | "email" | "mobile" | "topic" | "message">) {
  const to = site.contact.email;
  if (!to) return;
  try {
    const lines = [`Name: ${msg.name}`, `Email: ${msg.email}`, msg.mobile && `Mobile: ${msg.mobile}`, `Topic: ${msg.topic}`];
    const text = [...lines.filter(Boolean), "", msg.message, "", `Reply to this email to answer ${msg.name}.`].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#021e4e;line-height:1.5">
<p style="margin:0 0 12px;color:#46648a">New message from the Contact us page</p>
<table style="border-collapse:collapse;margin-bottom:14px">${lines
      .filter((l): l is string => Boolean(l))
      .map((l) => {
        const [k, ...v] = l.split(": ");
        return `<tr><td style="padding:2px 12px 2px 0;color:#46648a">${escape(k)}</td><td style="padding:2px 0;font-weight:bold">${escape(v.join(": "))}</td></tr>`;
      })
      .join("")}</table>
<div style="white-space:pre-wrap;border-left:3px solid #0172c3;padding:8px 12px;background:#eff4f8">${escape(msg.message)}</div>
<p style="color:#46648a;margin-top:14px">Reply to this email to answer ${escape(msg.name)}.</p></div>`;
    await getEmailSender().deliver({ to, subject: `[Contact] ${msg.topic} — ${msg.name}`, text, html, replyTo: msg.email });
    const { contactMessages } = await getDb();
    await contactMessages.updateOne({ _id: id }, { $set: { emailed: true } });
  } catch (err) {
    console.error("[contact] email to the site inbox failed (message is saved):", err instanceof Error ? err.message : err);
  }
}

const PAGE_SIZE = 30;

export async function adminMessages(filter: "new" | "all", page: number): Promise<AdminMessagesData> {
  const { contactMessages } = await getDb();
  const p = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const query = filter === "new" ? { status: "new" as const } : {};
  const [docs, total, newCount] = await Promise.all([
    contactMessages.find(query).sort({ createdAt: -1 }).skip((p - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray(),
    contactMessages.countDocuments(query),
    contactMessages.countDocuments({ status: "new" }),
  ]);
  const rows: ContactMessageRow[] = docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    email: d.email,
    mobile: d.mobile,
    topic: d.topic,
    message: d.message,
    status: d.status,
    emailed: d.emailed,
    createdAt: d.createdAt.toISOString(),
  }));
  return { rows, total, newCount, page: p, pageSize: PAGE_SIZE };
}

/** Mark a message done (or new again). Returns false when the id is unknown. */
export async function setMessageStatus(id: string, status: "new" | "done"): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const { contactMessages } = await getDb();
  const r = await contactMessages.updateOne({ _id: new ObjectId(id) }, { $set: { status } });
  return r.matchedCount === 1;
}

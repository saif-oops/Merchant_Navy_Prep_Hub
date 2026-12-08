"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, Download, Gift, Search } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/Button";
import type { AdminStudentsPage } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api, PasswordReset } from "./AdminApp";
import { chip, field, glass, indiaDate, indiaDateTime, Notice, tableWrap, td, th } from "./admin-ui";

/** Students tab: everyone who registered (the leads), a CSV download, and giving or removing a test series. */
export function StudentsPanel({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);
  const [filter, setFilter] = useState<"all" | "buyers">("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminStudentsPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadNo, setLoadNo] = useState(0);

  // Search 300 ms after typing stops.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ q: search, page: String(page), filter });
    void api<AdminStudentsPage>(`/api/admin/students?${qs}`).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setData(r.value);
        setError(null);
      } else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [search, page, filter, loadNo]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const exportHref = `/api/admin/students/export?${new URLSearchParams({ q: search, filter })}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Students</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {data ? `${data.total} ${filter === "buyers" ? "buyers" : "students"}${search ? ` matching "${search}"` : ""}.` : "Loading…"} Newest first.
          </p>
        </div>
        <a href={exportHref} className="gloss-brand inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white" data-testid="admin-students-export">
          <Download className="size-4" aria-hidden /> Download Excel (CSV)
        </a>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search students</span>
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone or email" className={cn(field, "w-full pl-9")} />
        </label>
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value === "buyers" ? "buyers" : "all");
            setPage(1);
          }}
          className={field}
          aria-label="Which students"
        >
          <option value="all">All students</option>
          <option value="buyers">Bought a series</option>
        </select>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div className={tableWrap}>
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-ink-muted">
            <tr className="border-b border-line">
              <th scope="col" className={th}>Student</th>
              <th scope="col" className={th}>Contact</th>
              <th scope="col" className={th}>Course</th>
              <th scope="col" className={th}>Bought</th>
              <th scope="col" className={th}>Tests</th>
              <th scope="col" className={th}>Joined</th>
            </tr>
          </thead>
          <tbody>
            {data?.rows.map((s) => (
              <tr key={s.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <p className="font-semibold text-ink">
                    {s.name}
                    {s.role === "admin" && <span className={cn(chip, "ml-2 bg-violet-50 text-violet-800 ring-violet-200")}>Admin</span>}
                  </p>
                  <p className="text-xs text-ink-muted">Last login {indiaDateTime(s.lastLoginAt)}</p>
                </td>
                <td className={td}>
                  <p className="text-ink">+91 {s.phone}</p>
                  <p className="flex items-center gap-1 text-xs text-ink-muted">
                    {s.email}
                    {s.emailVerified && <BadgeCheck className="size-3.5 text-emerald-600" aria-label="Email verified" />}
                  </p>
                </td>
                <td className={cn(td, "text-ink-muted")}>{s.course}</td>
                <td className={td}>
                  {s.purchases.length ? (
                    <div className="flex flex-wrap gap-1">
                      {s.purchases.map((p) => (
                        <span key={p.slug} className={cn(chip, "bg-emerald-50 text-emerald-800 ring-emerald-200")}>
                          {p.title.replace(" Mock Test Series", "")}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </td>
                <td className={cn(td, "tabular-nums")}>{s.testsTaken}</td>
                <td className={cn(td, "text-ink-muted")}>{indiaDate(s.createdAt)}</td>
              </tr>
            ))}
            {data && !data.rows.length && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  No students match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="size-4" aria-hidden /> Newer
          </Button>
          <span className="text-ink-muted">
            Page {page} of {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Older <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      <AccessForm onDone={() => setLoadNo((n) => n + 1)} />
      <PasswordReset />
    </div>
  );
}

/** Give a series (offline payment or free) or take one away. */
function AccessForm({ onDone }: { onDone: () => void }) {
  const { catalogue } = useCart();
  const [phone, setPhone] = useState("");
  const [slug, setSlug] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const send = async (action: "give" | "remove") => {
    const product = catalogue.find((p) => p.slug === slug);
    if (!product) return setNotice({ tone: "error", text: "Choose a test series." });
    const question =
      action === "give"
        ? `Give ${product.title} to +91 ${phone}${amount ? ` (₹${amount} received)` : " for free"}?`
        : `Remove ${product.title} from +91 ${phone}? Their past attempts stay, but they cannot start new tests of it.`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setNotice(null);
    const r = await api<{ name: string; title: string; action: "give" | "remove" }>("/api/admin/students/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, slug, action, amountInr: Number(amount || 0), note }),
    });
    setBusy(false);
    if (!r.ok) return setNotice({ tone: "error", text: r.error });
    setNotice({ tone: "ok", text: r.value.action === "give" ? `${r.value.title} given to ${r.value.name}.` : `${r.value.title} removed from ${r.value.name}.` });
    setAmount("");
    setNote("");
    onDone();
  };

  return (
    <section className={cn(glass, "rounded-[28px] p-6")} aria-labelledby="access-title">
      <h2 id="access-title" className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
        <Gift className="size-5 text-brand" aria-hidden /> Give or remove a test series
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-muted">
        For a student who paid outside the website (UPI, cash) or gets free access. A given series is saved as an order with the amount you enter, so it counts in
        earnings.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
          inputMode="numeric"
          placeholder="Student phone (10 digits)"
          className={field}
          aria-label="Student phone"
        />
        <select value={slug} onChange={(e) => setSlug(e.target.value)} className={field} aria-label="Test series">
          <option value="">Choose a test series</option>
          {catalogue.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title} (₹{p.priceInr})
            </option>
          ))}
        </select>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="Amount received ₹ (0 = free)"
          className={field}
          aria-label="Amount received"
        />
        <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Note (e.g. UPI ref)" className={field} aria-label="Note" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={busy || phone.length !== 10 || !slug} onClick={() => void send("give")}>
          Give series
        </Button>
        <Button variant="outline" size="sm" disabled={busy || phone.length !== 10 || !slug} onClick={() => void send("remove")}>
          Remove series
        </Button>
      </div>
      {notice && (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </section>
  );
}

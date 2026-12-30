"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Mail, MailWarning, RotateCcw, Smartphone } from "lucide-react";
import type { AdminMessagesData, ContactMessageRow } from "@/lib/contact";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import { api } from "./AdminApp";
import { chip, field, glass, indiaDateTime, Notice } from "./admin-ui";

type Filter = "new" | "all";

/** Messages tab: what visitors sent from the Contact us page. Mark each one done after replying. */
export function MessagesPanel() {
  const [filter, setFilter] = useState<Filter>("new");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminMessagesData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ filter, page: String(page) });
    void api<AdminMessagesData>(`/api/admin/messages?${qs}`).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setData(r.value);
        setError(null);
      } else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [filter, page, reload]);

  async function mark(m: ContactMessageRow, status: "new" | "done") {
    setBusy(m.id);
    const r = await api<{ id: string }>("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, status }),
    });
    setBusy(null);
    if (r.ok) setReload((n) => n + 1);
    else setError(r.error);
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Messages</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Sent from the Contact us page. A copy also goes to the site email; reply from there, then mark the message done here.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value as Filter);
            setPage(1);
          }}
          className={field}
          aria-label="Which messages"
        >
          <option value="new">New{data ? ` (${data.newCount})` : ""}</option>
          <option value="all">All messages</option>
        </select>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {data && data.rows.length === 0 && (
        <p className={cn(glass, "rounded-[26px] px-6 py-10 text-center text-sm text-ink-muted")}>
          {filter === "new" ? "No new messages. Everything is answered." : "No messages yet."}
        </p>
      )}

      <ul className="space-y-3">
        {data?.rows.map((m) => (
          <li key={m.id} className={cn(glass, "rounded-[26px] p-5", m.status === "done" && "opacity-70")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {m.name}{" "}
                  <span className={cn(chip, "ml-1 bg-[#eff4f8] text-[#164f88] ring-[#cfdeec]")}>{m.topic}</span>
                  {m.status === "new" && <span className={cn(chip, "ml-1 bg-[#0172c3]/10 text-[#0172c3] ring-[#0172c3]/25")}>New</span>}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic}`)}`} className="inline-flex items-center gap-1 hover:text-brand">
                    <Mail className="size-3.5" aria-hidden /> {m.email}
                  </a>
                  {m.mobile && (
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="size-3.5" aria-hidden /> {m.mobile}
                    </span>
                  )}
                  <span>{indiaDateTime(m.createdAt)}</span>
                  {!m.emailed && (
                    <span className="inline-flex items-center gap-1 text-danger" title="The copy to the site email did not go out. The message is safe here.">
                      <MailWarning className="size-3.5" aria-hidden /> Not emailed
                    </span>
                  )}
                </p>
              </div>
              {m.status === "new" ? (
                <Button size="sm" variant="primary" disabled={busy === m.id} onClick={() => void mark(m, "done")}>
                  <Check className="size-4" aria-hidden /> Mark done
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled={busy === m.id} onClick={() => void mark(m, "new")}>
                  <RotateCcw className="size-4" aria-hidden /> Mark new
                </Button>
              )}
            </div>
            <p className="mt-3 rounded-2xl bg-white/70 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-ink">{m.message}</p>
          </li>
        ))}
      </ul>

      {data && pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="size-4" aria-hidden /> Newer
          </Button>
          <span className="text-sm text-ink-muted">
            Page {page} of {pages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Older <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { panel } from "@/components/ui/primitives";
import { UPDATE_CATEGORIES, type AdminArticle, type ArticleKind } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api, Modal } from "./AdminApp";
import { box, chip, field, indiaDateTime, Notice } from "./admin-ui";

const KIND_LABEL: Record<ArticleKind, { one: string; many: string; page: string }> = {
  update: { one: "update", many: "Admission updates", page: "/updates" },
  post: { one: "article", many: "Blog articles", page: "/blog" },
};

const blank = (kind: ArticleKind): AdminArticle => ({
  id: "",
  kind,
  slug: "",
  title: "",
  summary: "",
  body: "",
  published: false,
  category: kind === "update" ? "IMU-CET" : null,
  sourceUrl: "",
  sourceLabel: "",
  verifiedOn: "",
  validUntil: "",
  author: "Merchant Navy Prep Hub",
  publishedOn: "",
  updatedAt: "",
});

/** Updates & blog tab: write, publish and remove admission updates and blog articles. */
export function ArticlesPanel() {
  const [kind, setKind] = useState<ArticleKind>("update");
  const [list, setList] = useState<AdminArticle[] | null>(null);
  const [editing, setEditing] = useState<AdminArticle | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [loadNo, setLoadNo] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void api<AdminArticle[]>("/api/admin/articles").then((r) => {
      if (cancelled) return;
      if (r.ok) setList(r.value);
      else setNotice({ tone: "error", text: r.error });
    });
    return () => {
      cancelled = true;
    };
  }, [loadNo]);

  const shown = (list ?? []).filter((a) => a.kind === kind);
  const anyPublished = shown.some((a) => a.published);
  const label = KIND_LABEL[kind];

  const remove = async (a: AdminArticle) => {
    if (!window.confirm(`Delete "${a.title}"? It disappears from the website and cannot be brought back.`)) return;
    const r = await api<{ id: string }>("/api/admin/articles", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: a.id }) });
    setNotice(r.ok ? { tone: "ok", text: `"${a.title}" deleted.` } : { tone: "error", text: r.error });
    setLoadNo((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Updates &amp; blog</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            {anyPublished
              ? `The ${label.page} page shows your published ${label.one}s.`
              : `The ${label.page} page still shows the sample ${label.one}s. They are replaced as soon as you publish your first ${label.one}.`}
          </p>
        </div>
        <Button size="sm" onClick={() => setEditing(blank(kind))}>
          <Plus className="size-4" aria-hidden /> New {label.one}
        </Button>
      </div>

      <div className="flex gap-2">
        {(["update", "post"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={cn("rounded-full px-4 py-2 text-sm font-semibold ring-1", kind === k ? "bg-navy text-white ring-navy" : "bg-white text-ink-muted ring-line hover:text-ink")}
          >
            {KIND_LABEL[k].many} ({(list ?? []).filter((a) => a.kind === k).length})
          </button>
        ))}
      </div>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <ul className="space-y-3">
        {shown.map((a) => (
          <li key={a.id} className={cn(panel, "flex flex-wrap items-start justify-between gap-4 p-4")}>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {a.title}
                <span className={cn(chip, a.published ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200")}>
                  {a.published ? "Published" : "Draft"}
                </span>
                {a.category && <span className={cn(chip, "bg-brand/10 text-brand ring-brand/20")}>{a.category}</span>}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{a.summary}</p>
              <p className="mt-1 text-xs text-ink-muted">Saved {indiaDateTime(a.updatedAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {a.published && (
                <a
                  href={`${label.page}/${a.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:bg-ice"
                >
                  <ExternalLink className="size-3.5" aria-hidden /> View
                </a>
              )}
              <button type="button" onClick={() => setEditing(a)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-line hover:bg-ice">
                <Pencil className="size-3.5" aria-hidden /> Edit
              </button>
              <button type="button" onClick={() => void remove(a)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-danger ring-1 ring-line hover:bg-red-50">
                <Trash2 className="size-3.5" aria-hidden /> Delete
              </button>
            </div>
          </li>
        ))}
        {list && !shown.length && <li className={cn(panel, "p-8 text-center text-ink-muted")}>No {label.one}s written yet.</li>}
      </ul>

      {editing && (
        <Editor
          article={editing}
          onClose={() => setEditing(null)}
          onSaved={(a) => {
            setEditing(null);
            setNotice({ tone: "ok", text: a.published ? `"${a.title}" is published on the website.` : `"${a.title}" saved as a draft.` });
            setLoadNo((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

function Editor({ article, onClose, onSaved }: { article: AdminArticle; onClose: () => void; onSaved: (a: AdminArticle) => void }) {
  const [a, setA] = useState(article);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isUpdate = a.kind === "update";
  const set = <K extends keyof AdminArticle>(k: K, v: AdminArticle[K]) => setA((x) => ({ ...x, [k]: v }));

  const save = async (published: boolean) => {
    setBusy(true);
    setError(null);
    const r = await api<AdminArticle>("/api/admin/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...a, published }),
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onSaved(r.value);
  };

  const lbl = "block text-sm font-medium text-ink";
  return (
    <Modal title={`${article.id ? "Edit" : "New"} ${isUpdate ? "update" : "article"}`} onClose={onClose} wide>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className={cn(lbl, "sm:col-span-2")}>
          Title
          <input value={a.title} onChange={(e) => set("title", e.target.value)} maxLength={160} className={cn(box, "mt-1")} />
        </label>
        {isUpdate ? (
          <label className={lbl}>
            Category
            <select value={a.category ?? "News"} onChange={(e) => set("category", e.target.value as AdminArticle["category"])} className={cn(field, "mt-1 block w-full")}>
              {UPDATE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className={lbl}>
            Author
            <input value={a.author} onChange={(e) => set("author", e.target.value)} maxLength={80} className={cn(box, "mt-1")} />
          </label>
        )}
        <label className={lbl}>
          Link name <span className="font-normal text-ink-muted">(optional, made from the title)</span>
          <input value={a.slug} onChange={(e) => set("slug", e.target.value)} maxLength={80} placeholder="imu-cet-2027-dates" className={cn(box, "mt-1")} />
        </label>
        <label className={cn(lbl, "sm:col-span-2")}>
          {isUpdate ? "Summary" : "Excerpt"} <span className="font-normal text-ink-muted">(one or two lines, shown on the card)</span>
          <textarea value={a.summary} onChange={(e) => set("summary", e.target.value)} maxLength={400} rows={2} className={cn(box, "mt-1")} />
        </label>
        <label className={cn(lbl, "sm:col-span-2")}>
          Full text <span className="font-normal text-ink-muted">(leave an empty line between paragraphs)</span>
          <textarea value={a.body} onChange={(e) => set("body", e.target.value)} rows={12} className={cn(box, "mt-1 leading-relaxed")} />
        </label>
        {isUpdate && (
          <>
            <label className={lbl}>
              Official source link
              <input value={a.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://www.imu.edu.in/…" className={cn(box, "mt-1")} />
            </label>
            <label className={lbl}>
              Source name
              <input value={a.sourceLabel} onChange={(e) => set("sourceLabel", e.target.value)} placeholder="Indian Maritime University" className={cn(box, "mt-1")} />
            </label>
            <label className={lbl}>
              Checked on
              <input type="date" value={a.verifiedOn} onChange={(e) => set("verifiedOn", e.target.value)} className={cn(box, "mt-1")} />
            </label>
            <label className={lbl}>
              Valid until <span className="font-normal text-ink-muted">(optional)</span>
              <input type="date" value={a.validUntil} onChange={(e) => set("validUntil", e.target.value)} className={cn(box, "mt-1")} />
            </label>
            <p className="text-xs text-ink-muted sm:col-span-2">An update with a source link and a checked date shows the &quot;Verified&quot; tag.</p>
          </>
        )}
        {!isUpdate && (
          <label className={lbl}>
            Date <span className="font-normal text-ink-muted">(empty = the day you publish)</span>
            <input type="date" value={a.publishedOn} onChange={(e) => set("publishedOn", e.target.value)} className={cn(box, "mt-1")} />
          </label>
        )}
      </div>
      {error && (
        <div className="mt-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => void save(false)} disabled={busy}>
          {a.published ? "Unpublish and save as draft" : "Save draft"}
        </Button>
        <Button onClick={() => void save(true)} disabled={busy}>
          {busy ? "Saving…" : a.published ? "Save changes" : "Publish"}
        </Button>
      </div>
    </Modal>
  );
}

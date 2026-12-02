"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { courseLabel } from "@/lib/auth";
import { cn } from "@/lib/format";
import { useAuth } from "./AuthProvider";
import { useLoginHref } from "./useLoginHref";

/** Header account control: "Log in" when signed out, name and menu when signed in. */
export function AccountMenu({ className }: { className?: string }) {
  const { user, signOut } = useAuth();
  const loginHref = useLoginHref();
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const menuId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link href={loginHref} className={buttonClasses("outline", "md", cn("min-h-11 border-line bg-white/70 px-5", className))}>
        <User className="size-4" aria-hidden />
        Log in
      </Link>
    );
  }

  const first = user.name.trim().split(/\s+/)[0];
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-white/70 py-1 pr-3 pl-1 text-[15px] font-semibold text-ink hover:bg-white"
      >
        <span className="icon-3d flex size-9 items-center justify-center rounded-full text-sm font-bold">{initials}</span>
        <span className="max-w-[8rem] truncate">{first}</span>
        <ChevronDown className="size-4 text-ink-muted" aria-hidden />
        <span className="sr-only">account menu</span>
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-white p-2 shadow-[0_24px_48px_-20px_rgb(2_30_78/0.45)]"
      >
        <div className="px-3 py-2.5">
          <p className="font-semibold text-ink">{user.name}</p>
          <p className="text-sm text-ink-muted">+91 {user.phone}</p>
          <p className="text-sm text-ink-muted">{courseLabel(user.course)}</p>
        </div>
        <Link
          href="/dashboard"
          onClick={() => setOpen(false)}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 font-medium text-ink hover:bg-ice"
          data-testid="account-dashboard-link"
        >
          <LayoutDashboard className="size-4" aria-hidden />
          My dashboard
        </Link>
        <button
          type="button"
          onClick={async () => {
            setLogoutError(false);
            if (await signOut()) setOpen(false);
            else setLogoutError(true);
          }}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left font-medium text-ink hover:bg-ice"
        >
          <LogOut className="size-4" aria-hidden />
          Log out
        </button>
        {logoutError && (
          <p role="alert" className="px-3 pt-1 pb-2 text-sm font-medium text-red-600">
            Could not log out, please try again.
          </p>
        )}
      </div>
    </div>
  );
}

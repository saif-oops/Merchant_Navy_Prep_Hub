"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { LogOut, Menu, User, X } from "lucide-react";
import { AccountMenu } from "@/components/auth/AccountMenu";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLoginHref } from "@/components/auth/useLoginHref";
import { CartButton } from "@/components/cart/CartButton";
import { courseLabel } from "@/lib/auth";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import type { NavItem } from "@/lib/site";

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNavStatic({ items }: { items: NavItem[] }) {
  return <HeaderNavView items={items} pathname={null} />;
}

export function HeaderNav({ items }: { items: NavItem[] }) {
  return <HeaderNavView items={items} pathname={usePathname()} />;
}

function HeaderNavView({ items, pathname }: { items: NavItem[]; pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Desktop links */}
      <nav aria-label="Main" className="hidden xl:block">
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "bg-navy text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
                      : "text-ink/80 hover:bg-ice hover:text-ink",
                  )}
                >
                  {item.label}
                  {item.note && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-px text-[10px] font-bold",
                        active ? "bg-white/15 text-sky" : "bg-brand/10 text-brand",
                      )}
                    >
                      {item.note}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <AccountMenu className="hidden sm:flex" />
        <CartButton />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={menuId}
          className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-ice xl:hidden"
        >
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      {/* Mobile and tablet menu */}
      <div
        id={menuId}
        hidden={!open}
        className="absolute inset-x-0 top-full mt-3 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border border-line bg-white p-3 shadow-[0_30px_60px_-20px_rgb(2_30_78/0.4)] xl:hidden"
      >
        <nav aria-label="Main (mobile)">
          <ul className="grid gap-1">
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-13 items-center justify-between rounded-2xl px-4 font-display text-lg font-semibold",
                      active ? "bg-navy text-white" : "text-ink hover:bg-ice",
                    )}
                  >
                    {item.label}
                    {item.note && (
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", active ? "bg-white/15 text-sky" : "bg-brand/10 text-brand")}>
                        {item.note}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <MobileAccount onNavigate={() => setOpen(false)} />
        </nav>
      </div>
    </>
  );
}

/** Account block at the bottom of the phone menu. */
function MobileAccount({ onNavigate }: { onNavigate: () => void }) {
  const { user, signOut } = useAuth();
  const loginHref = useLoginHref();
  if (!user) {
    return (
      <Link href={loginHref} onClick={onNavigate} className={buttonClasses("primary", "lg", "mt-3 w-full sm:hidden")}>
        <User className="size-4" aria-hidden />
        Log in or register
      </Link>
    );
  }
  return (
    <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-ice p-4 sm:hidden">
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{user.name}</p>
        <p className="text-sm text-ink-muted">{courseLabel(user.course)}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          signOut();
          onNavigate();
        }}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink"
      >
        <LogOut className="size-4" aria-hidden />
        Log out
      </button>
    </div>
  );
}

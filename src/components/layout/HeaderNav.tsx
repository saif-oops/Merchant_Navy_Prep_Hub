"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ClipboardCheck, LayoutDashboard, Layers, LogOut, Menu, User, X } from "lucide-react";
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

/** A parent item is active on its own page or on any page grouped under it. */
function isItemActive(pathname: string | null, item: NavItem) {
  return isActive(pathname, item.href) || (item.children ?? []).some((c) => isActive(pathname, c.href));
}

const childIcons: Record<string, typeof Layers> = { "/test-series": Layers, "/mock-tests": ClipboardCheck };

const desktopLinkClass = (active: boolean) =>
  cn(
    "flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors",
    active ? "bg-navy text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]" : "text-ink/80 hover:bg-ice hover:text-ink",
  );

/** Desktop item with a dropdown: opens on hover, keyboard focus or a click on the arrow. */
function DesktopDropdown({ item, pathname }: { item: NavItem; pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  // While the mouse is over the item it is already open, so a click on the arrow keeps it open.
  const hovering = useRef(false);
  const panelId = useId();
  const active = isItemActive(pathname, item);

  // Close on Escape and on a click outside (links close it themselves).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <li
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        hovering.current = true;
        setOpen(true);
      }}
      onMouseLeave={() => {
        hovering.current = false;
        setOpen(false);
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}
    >
      <div className={cn(desktopLinkClass(active), "gap-0 pr-1.5")}>
        <Link
          href={item.href}
          aria-current={pathname === item.href ? "page" : undefined}
          className="flex min-h-11 items-center"
        >
          {item.label}
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => hovering.current || !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="ml-0.5 flex size-8 items-center justify-center rounded-full hover:bg-black/5"
        >
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden />
          <span className="sr-only">{`Show pages in ${item.label}`}</span>
        </button>
      </div>

      {/* Panel; the pt bridges the gap so hover is not lost on the way down */}
      <div
        id={panelId}
        hidden={!open}
        className="absolute top-full left-1/2 z-50 w-80 -translate-x-1/2 pt-3"
      >
        <ul className="rounded-3xl border border-line bg-white p-2 shadow-[0_30px_60px_-20px_rgb(2_30_78/0.4)]">
          {(item.children ?? []).map((child) => {
            const Icon = childIcons[child.href] ?? Layers;
            const childActive = isActive(pathname, child.href);
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  onClick={() => setOpen(false)}
                  aria-current={childActive ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl p-3 transition-colors",
                    childActive ? "bg-ice" : "hover:bg-ice",
                  )}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold text-ink">{child.label}</span>
                    {child.description && <span className="block text-sm text-ink-muted">{child.description}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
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
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // Escape closes the menu and puts focus back on the menu button.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Desktop links */}
      <nav aria-label="Main" className="hidden xl:block">
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            if (item.children?.length) return <DesktopDropdown key={item.href} item={item} pathname={pathname} />;
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={desktopLinkClass(active)}>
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
          ref={toggleRef}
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
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", active ? "bg-white/15 text-sky" : "bg-brand/10 text-[#015c9e]")}>
                        {item.note}
                      </span>
                    )}
                  </Link>
                  {item.children?.length ? (
                    <ul className="mt-1 ml-5 grid gap-1 border-l-2 border-line pl-3">
                      {item.children.map((child) => {
                        const Icon = childIcons[child.href] ?? Layers;
                        const childActive = isActive(pathname, child.href);
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              onClick={() => setOpen(false)}
                              aria-current={childActive ? "page" : undefined}
                              className={cn(
                                "flex min-h-12 items-center gap-3 rounded-2xl px-3 font-semibold",
                                childActive ? "bg-navy text-white" : "text-ink/85 hover:bg-ice",
                              )}
                            >
                              <Icon className={cn("size-5", childActive ? "text-sky" : "text-brand")} aria-hidden />
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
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
  const [logoutError, setLogoutError] = useState(false);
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
        <Link href="/dashboard" onClick={onNavigate} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <LayoutDashboard className="size-4" aria-hidden />
          My dashboard
        </Link>
        {logoutError && (
          <p role="alert" className="mt-1 text-sm font-medium text-danger">
            Could not log out, please try again.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={async () => {
          setLogoutError(false);
          if (await signOut()) onNavigate();
          else setLogoutError(true);
        }}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink"
      >
        <LogOut className="size-4" aria-hidden />
        Log out
      </button>
    </div>
  );
}

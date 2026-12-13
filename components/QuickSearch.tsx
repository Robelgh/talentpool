"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Users, Briefcase, BarChart2, MapPin, Columns3, BadgeCheck } from "lucide-react";
import { TALENTS, VACANCIES } from "@/lib/data";
import { STATUS_COLOR } from "@/lib/ui";

// ── Static nav items ──────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { label: "Dashboard",  href: "/",          icon: "dashboard" },
  { label: "Talents",    href: "/talents",   icon: "talents"   },
  { label: "Pipeline",   href: "/pipeline",  icon: "pipeline"  },
  { label: "Vacancies",  href: "/vacancies", icon: "vacancies" },
  { label: "Skills",     href: "/skills",    icon: "skills"    },
  { label: "Locations",  href: "/locations", icon: "locations" },
  { label: "Analytics",  href: "/analytics", icon: "analytics" },
];

type ResultItem = {
  id:       string;
  label:    string;
  sub:      string;
  href:     string;
  kind:     "talent" | "vacancy" | "page";
  badge?:   string;
  badgeColor?: string;
};

function NavIcon({ icon }: { icon: string }) {
  const cls = "shrink-0 text-muted";
  switch (icon) {
    case "talents":   return <Users      size={15} className={cls} />;
    case "pipeline":  return <Columns3   size={15} className={cls} />;
    case "vacancies": return <Briefcase  size={15} className={cls} />;
    case "skills":    return <BadgeCheck size={15} className={cls} />;
    case "locations": return <MapPin     size={15} className={cls} />;
    case "analytics": return <BarChart2  size={15} className={cls} />;
    default:          return <Search     size={15} className={cls} />;
  }
}

export default function QuickSearch() {
  const [open,    setOpen]    = useState(false);
  const [q,       setQ]       = useState("");
  const [cursor,  setCursor]  = useState(0);
  const inputRef              = useRef<HTMLInputElement>(null);
  const router                = useRouter();

  // Open on Ctrl+K / Cmd+K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setQ("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  // Build results
  const results: ResultItem[] = useCallback(() => {
    const needle = q.trim().toLowerCase();

    // Always show nav pages
    const pages: ResultItem[] = NAV_ITEMS
      .filter((n) => n.label.toLowerCase().includes(needle) || needle === "")
      .map((n) => ({
        id:   `page-${n.href}`,
        label: n.label,
        sub:  "Page",
        href: n.href,
        kind: "page" as const,
        icon: n.icon,
      }));

    if (!needle) return pages;

    // Talents
    const talents: ResultItem[] = TALENTS
      .filter((t) => {
        const hay = [t.name, t.id, t.title, t.city, t.campaignFit, ...t.skills.map((s) => s.name)]
          .join(" ").toLowerCase();
        return hay.includes(needle);
      })
      .slice(0, 6)
      .map((t) => ({
        id:         t.id,
        label:      t.name,
        sub:        `${t.title} · ${t.city}`,
        href:       `/talents/${t.id}`,
        kind:       "talent" as const,
        badge:      t.status,
        badgeColor: STATUS_COLOR[t.status].bar,
      }));

    // Vacancies
    const vacancies: ResultItem[] = VACANCIES
      .filter((v) => {
        const hay = [v.position, v.id, v.department, v.campaignType ?? ""].join(" ").toLowerCase();
        return hay.includes(needle);
      })
      .slice(0, 4)
      .map((v) => ({
        id:    v.id,
        label: v.position,
        sub:   `${v.department} · ${v.id}`,
        href:  `/vacancies/${v.id}`,
        kind:  "vacancy" as const,
        badge: v.status,
      }));

    return [...talents, ...vacancies, ...pages.slice(0, 3)];
  }, [q])();

  // Keyboard navigation inside palette
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    if (e.key === "Enter" && results[cursor]) {
      router.push(results[cursor].href);
      setOpen(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="quick-search-trigger fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm text-muted shadow-lg hover:border-brand hover:text-brand lg:bottom-auto lg:right-auto lg:top-4 lg:left-[14.5rem]"
        aria-label="Open quick search (Ctrl+K)"
      >
        <Search size={14} />
        <span className="hidden sm:inline">Search…</span>
        <kbd className="hidden rounded border border-line bg-paper px-1.5 py-0.5 text-xs font-mono sm:inline">
          Ctrl K
        </kbd>
      </button>
    );
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden
      />

      {/* Palette */}
      <div
        role="dialog"
        aria-modal
        aria-label="Quick search"
        className="fixed left-1/2 top-24 z-50 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
      >
        {/* Input */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search size={16} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted/60 focus:outline-none"
            placeholder="Search talents, vacancies, pages…"
            value={q}
            onChange={(e) => { setQ(e.target.value); setCursor(0); }}
            onKeyDown={onKeyDown}
            autoComplete="off"
          />
          <button onClick={() => setOpen(false)} className="text-muted hover:text-ink">
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <ul className="max-h-80 overflow-y-auto py-1" role="listbox">
          {results.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-muted">No results for "{q}"</li>
          )}
          {results.map((r, i) => (
            <li key={r.id} role="option" aria-selected={i === cursor}>
              <button
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                  i === cursor ? "bg-brand-soft text-brand-dark" : "hover:bg-paper"
                }`}
                onClick={() => { router.push(r.href); setOpen(false); }}
                onMouseEnter={() => setCursor(i)}
              >
                {/* Icon */}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-paper">
                  {r.kind === "talent"  && <Users      size={14} className="text-muted" />}
                  {r.kind === "vacancy" && <Briefcase  size={14} className="text-muted" />}
                  {r.kind === "page"    && <NavIcon icon={(r as ResultItem & { icon?: string }).icon ?? ""} />}
                </span>

                {/* Text */}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-tight">{r.label}</span>
                  <span className="block truncate text-xs text-muted">{r.sub}</span>
                </span>

                {/* Badge */}
                {r.badge && (
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium"
                    style={r.badgeColor
                      ? { background: r.badgeColor + "22", color: r.badgeColor }
                      : { background: "#E8ECEA", color: "#42524D" }}
                  >
                    {r.badge}
                  </span>
                )}

                {/* Arrow hint when active */}
                {i === cursor && (
                  <kbd className="shrink-0 rounded border border-line bg-surface px-1 text-xs text-muted">↵</kbd>
                )}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex gap-4 border-t border-line px-4 py-2 text-xs text-muted">
          <span><kbd className="font-mono">↑↓</kbd> navigate</span>
          <span><kbd className="font-mono">↵</kbd> open</span>
          <span><kbd className="font-mono">Esc</kbd> close</span>
        </div>
      </div>
    </>
  );
}

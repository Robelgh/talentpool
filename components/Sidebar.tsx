"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, BarChart2, Briefcase, CalendarClock, Columns3, HandCoins, LayoutDashboard, LogOut, MapPin, PanelLeftClose, PanelLeftOpen, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

const NAV = [
  { href: "/",           label: "Dashboard",  icon: LayoutDashboard },
  { href: "/talents",    label: "Talents",    icon: Users           },
  { href: "/pipeline",   label: "Pipeline",   icon: Columns3        },
  { href: "/vacancies",  label: "Vacancies",  icon: Briefcase       },
  { href: "/interviews", label: "Interviews", icon: CalendarClock   },
  { href: "/offers",     label: "Offers",     icon: HandCoins       },
  { href: "/skills",     label: "Skills",     icon: BadgeCheck      },
  { href: "/locations",  label: "Locations",  icon: MapPin          },
  { href: "/analytics",  label: "Analytics",  icon: BarChart2       },
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const syncViewport = () => setIsDesktop(desktop.matches);
    syncViewport();
    desktop.addEventListener("change", syncViewport);
    const saved = window.localStorage.getItem("bpo-sidebar");
    const next = saved === "collapsed";
    setCollapsed(next);
    document.documentElement.dataset.sidebar = next ? "collapsed" : "expanded";
    document.documentElement.style.setProperty("--sidebar-width", next ? "5rem" : "14rem");
    return () => desktop.removeEventListener("change", syncViewport);
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.documentElement.dataset.sidebar = next ? "collapsed" : "expanded";
    document.documentElement.style.setProperty("--sidebar-width", next ? "5rem" : "14rem");
    window.localStorage.setItem("bpo-sidebar", next ? "collapsed" : "expanded");
  };
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href) && path !== "/talents/new");

  return (
    <aside
      className="app-sidebar border-b border-line bg-surface transition-[width] duration-200 lg:fixed lg:inset-y-0 lg:left-0 lg:border-b-0 lg:border-r"
      style={isDesktop ? { width: collapsed ? "5rem" : "14rem" } : undefined}
    >
      <div className={`flex items-center justify-between gap-2 px-3 py-3 lg:px-3 lg:py-4 ${collapsed ? "lg:block" : "lg:block"}`}>
        <div className="flex min-w-0 items-center gap-2">
          <img src="/africomLogo.jpeg" alt="Africom Technologies" className="h-10 w-10 rounded-md object-cover" />
          <div className="min-w-0 lg:block">
            <p className={`truncate text-sm font-semibold leading-tight tracking-tight text-brand sm:text-base ${collapsed ? "lg:hidden" : ""}`}>BPO Workforce</p>
            <p className={`hidden text-xs text-muted lg:block ${collapsed ? "lg:hidden" : ""}`}>Talent operations</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="lg:hidden"><ThemeToggle /></div>
          <div className="hidden lg:flex lg:flex-col lg:items-center lg:gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-muted transition-colors hover:text-brand"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
          <Link
            href="/talents/new"
            className="flex h-9 items-center justify-center rounded-md bg-brand px-2.5 text-white sm:px-3 lg:mt-4 lg:w-full"
            aria-label="Add talent"
          >
            <UserPlus size={16} />
            <span className={`ml-2 hidden lg:inline ${collapsed ? "lg:hidden" : ""}`}>Add talent</span>
          </Link>
        </div>
      </div>
      <nav aria-label="Main" className={`flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-2 lg:pb-0 ${collapsed ? "lg:items-center" : ""}`}>
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm ${collapsed ? "lg:h-10 lg:w-10 lg:justify-center lg:px-0" : "lg:w-full"} ${
              active(href) ? "bg-brand-soft font-medium text-brand-dark" : "text-muted hover:bg-paper hover:text-ink"
            }`}
          >
            <Icon size={16} className="shrink-0" />
            <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-3 px-3 pb-3 lg:absolute lg:bottom-4 lg:left-0 lg:w-full lg:px-2">
        <button
          type="button"
          onClick={() => {
            window.localStorage.removeItem("bpo-authenticated");
            router.replace("/login");
          }}
          className={`flex h-10 items-center rounded-md px-3 text-sm text-muted hover:bg-paper hover:text-ink ${collapsed ? "lg:w-10 lg:justify-center lg:px-0" : "lg:w-full lg:gap-2.5"}`}
          title="Sign out"
        >
          <LogOut size={16} className="shrink-0" />
          <span className={collapsed ? "ml-2 lg:hidden" : "ml-2"}>Sign out</span>
        </button>
      </div>
    </aside>
  );
}

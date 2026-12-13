"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import QuickSearch from "./QuickSearch";

const PUBLIC_ROUTES = ["/landing", "/login"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const publicRoute = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    const authenticated = window.localStorage.getItem("bpo-authenticated") === "true";

    if (!authenticated && !publicRoute) {
      router.replace("/login");
      return;
    }

    if (authenticated && (pathname === "/login" || pathname === "/landing")) {
      router.replace("/");
      return;
    }

    setReady(true);
  }, [pathname, publicRoute, router]);

  if (!ready) {
    if (publicRoute) return <>{children}</>;
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
      </div>
    );
  }

  if (publicRoute) return <>{children}</>;

  return (
    <>
      <Sidebar />
      <QuickSearch />
      <main className="min-w-0 overflow-x-hidden px-4 py-5 sm:px-5 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </>
  );
}

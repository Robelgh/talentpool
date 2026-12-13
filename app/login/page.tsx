"use client";

import Link from "next/link";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react";

const DEMO = { email: "admin@africom.com", password: "demo2026" };

const ROWS = [
  { campaign: "Telecom support", language: "English and Amharic", staffed: 46, needed: 50 },
  { campaign: "Healthcare scheduling", language: "English", staffed: 31, needed: 40 },
  { campaign: "Retail chat", language: "French", staffed: 18, needed: 25 },
  { campaign: "Travel bookings", language: "Arabic", staffed: 22, needed: 22 },
  { campaign: "Utilities collections", language: "Afaan Oromo", staffed: 9, needed: 20 },
];

function state(staffed: number, needed: number) {
  const gap = needed - staffed;
  if (gap <= 0) return { text: "Fully staffed", bar: "#0E8F76", fg: "#0A5646" };
  if (staffed / needed >= 0.75) return { text: `${gap} seats open`, bar: "#E0A82E", fg: "#7A5008" };
  return { text: `${gap} seats open`, bar: "#CF6B6B", fg: "#8A2A2A" };
}

// Campaign coverage view. Replace ROWS with live campaign capacity from the API.
function CoverageBoard({ title = "Campaign coverage" }: { title?: string }) {
  const staffed = ROWS.reduce((s, r) => s + r.staffed, 0);
  const needed = ROWS.reduce((s, r) => s + r.needed, 0);

  return (
    <section aria-label={title} className="rounded-lg border border-line bg-surface p-5 text-ink shadow-xl shadow-black/10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-muted">{title}</h2>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums">
            {staffed} <span className="text-base font-normal text-muted">of {needed} seats filled</span>
          </p>
        </div>
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-dark">Live overview</span>
      </div>
      <ul className="space-y-3.5">
        {ROWS.map((r) => {
          const s = state(r.staffed, r.needed);
          return (
            <li key={r.campaign}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{r.campaign}</span>
                <span className="text-xs" style={{ color: s.fg }}>
                  {s.text}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3">
                <div
                  className="h-2 flex-1 overflow-hidden rounded-sm bg-line"
                  role="img"
                  aria-label={`${r.staffed} of ${r.needed} seats filled`}
                >
                  <div className="h-full rounded-sm" style={{ width: `${(r.staffed / r.needed) * 100}%`, background: s.bar }} />
                </div>
                <span className="w-12 text-right text-xs tabular-nums text-muted">
                  {r.staffed}/{r.needed}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted">{r.language}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO.email);
  const [password, setPassword] = useState(DEMO.password);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("bpo-authenticated") === "true") router.replace("/");
    } catch {
      /* storage blocked: stay on the sign-in screen */
    }
  }, [router]);

  function checkCaps(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  function useDemo() {
    setEmail(DEMO.email);
    setPassword(DEMO.password);
    setErrors({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const next: typeof errors = {};
    if (!email.trim()) next.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter an email address like name@company.com.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();

    setLoading(true);
    // Replace this pause with your real sign-in request.
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      window.localStorage.setItem("bpo-authenticated", "true");
      window.localStorage.setItem("bpo-user-email", email.trim());
    } catch {
      setLoading(false);
      setErrors({ form: "Your browser blocked local storage, so the session could not start. Allow site data and try again." });
      return;
    }
    router.replace("/");
  }

  return (
    <main className="login-shell grid min-h-[100dvh] bg-surface lg:grid-cols-[minmax(0,1.08fr)_minmax(420px,0.92fr)]">
      {loading && <div className="fixed left-0 top-0 z-50 h-1 w-full origin-left animate-pulse bg-brand" />}

      <aside className="relative hidden min-h-screen overflow-hidden bg-[#12366F] px-10 py-8 text-white lg:flex lg:flex-col xl:px-14">
        <Link href="/landing" className="flex w-fit items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-white">
            <img src="/africomLogo.jpeg" alt="Africom" className="h-9 w-9 rounded object-contain" />
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight">AfriERP</span>
            <span className="block text-xs text-blue-100">HR &amp; Payroll</span>
          </span>
        </Link>

        <div className="m-auto max-w-xl py-10">
          <p className="mb-5 text-sm font-medium uppercase tracking-wide text-blue-200">Workforce Intelligence</p>
          <h1 className="text-5xl font-bold leading-[1.04] text-white xl:text-6xl">
            Your People.
            <span className="mt-2 block text-blue-200">One Powerful Platform.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-blue-100">
            Sign in to manage your employees, payroll, attendance and recruitment from one place.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white">
            <li className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">✓</span> Centralized employee database</li>
            <li className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">✓</span> Automated payroll processing</li>
            <li className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/10">✓</span> Employee self-service portal</li>
          </ul>
        </div>

        <p className="text-xs text-blue-200">© 2026 Africom Technologies. All rights reserved.</p>
      </aside>

      <section className="flex min-h-[100dvh] items-center justify-center px-5 py-8 sm:px-10">
        <div className="w-full max-w-[430px]">
          <Link href="/landing" className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-lg border border-line bg-white">
              <img src="/africomLogo.jpeg" alt="Africom" className="h-9 w-9 rounded object-contain" />
            </span>
            <span>
              <span className="block text-lg font-bold leading-tight text-brand-dark">AfriERP</span>
              <span className="block text-xs text-muted">HR &amp; Payroll</span>
            </span>
          </Link>

          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-[34px]">Welcome back</h1>
            <p className="mt-2 text-sm text-muted">Sign in to continue to your account.</p>
          </div>

          {errors.form && (
            <div role="alert" className="mb-5 flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div><strong className="block">Sign-in unavailable</strong><span>{errors.form}</span></div>
            </div>
          )}

          <form onSubmit={submit} noValidate autoComplete="on" className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink">Username</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  ref={emailRef}
                  type="email"
                  inputMode="email"
                  placeholder="Enter your username"
                  className={`h-12 w-full rounded-md border bg-white pl-11 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:ring-2 focus:ring-brand/20 ${errors.email ? "border-red-400" : "border-line focus:border-brand"}`}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((x) => ({ ...x, email: undefined })); }}
                  autoComplete="username"
                  disabled={loading}
                  aria-invalid={!!errors.email}
                />
              </div>
              {errors.email && <p className="mt-1.5 text-xs text-red-700">ⓘ {errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-ink">Password</label>
              <div className="relative">
                <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className={`h-12 w-full rounded-md border bg-white pl-11 pr-11 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:ring-2 focus:ring-brand/20 ${errors.password ? "border-red-400" : "border-line focus:border-brand"}`}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((x) => ({ ...x, password: undefined })); }}
                  onKeyDown={checkCaps}
                  onKeyUp={checkCaps}
                  onBlur={() => setCapsLock(false)}
                  autoComplete="current-password"
                  disabled={loading}
                  aria-invalid={!!errors.password}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted hover:bg-paper hover:text-ink">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-red-700">ⓘ {errors.password}</p>}
              {capsLock && !errors.password && <p className="mt-1.5 text-xs text-[#7A5008]">⚠ Caps Lock is on.</p>}
            </div>

            <button type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#12366F] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D2A56] disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? <><Loader2 size={17} className="animate-spin" /> Signing you in…</> : <>Sign In <span aria-hidden="true">→</span></>}
            </button>
          </form>

          <div className="mt-7 flex flex-wrap justify-center gap-2 text-sm text-muted">
            <span>New organization?</span>
            <Link href="/landing" className="font-medium text-brand hover:underline">Register</Link>
            <span aria-hidden="true">|</span>
            <Link href="/landing" className="font-medium text-brand hover:underline">Back to home</Link>
          </div>

          <button type="button" onClick={useDemo} className="mx-auto mt-5 block text-xs text-muted hover:text-brand">
            Reset test account
          </button>
        </div>
      </section>
    </main>
  );
}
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
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1fr_480px]">
      <section className="hidden bg-brand-dark p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="flex items-center gap-3">
          <img src="/africomLogo.jpeg" alt="" className="h-11 w-11 rounded-lg object-cover" />
          <div>
            <p className="font-semibold leading-tight">Africom BPO</p>
            <p className="text-xs text-white/65">Workforce Intelligence</p>
          </div>
        </div>

        <div className="max-w-xl">
          <h1 className="text-4xl font-semibold leading-[1.1] xl:text-5xl">Turn workforce data into campaign readiness.</h1>
          <p className="mt-4 max-w-md leading-7 text-white/75">
            See which campaigns are fully staffed, where seats are open, and who is ready to deploy.
          </p>
          <div className="mt-8 max-w-lg">
            <CoverageBoard />
          </div>
        </div>

        <p className="text-xs text-white/60">Africom Technologies, Workforce Intelligence</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <Link href="/landing" className="mb-8 inline-flex items-center gap-2 rounded text-sm text-muted hover:text-ink">
            <ArrowLeft size={14} /> Back to overview
          </Link>

          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <img src="/africomLogo.jpeg" alt="" className="h-11 w-11 rounded-lg object-cover" />
            <p className="font-semibold">Africom BPO</p>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">Sign in to manage the BPO workforce.</p>

          <form onSubmit={submit} noValidate className="mt-8 space-y-5">
            <div role="alert" aria-live="assertive">
              {errors.form && (
                <p className="flex gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" /> {errors.form}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email address
              </label>
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  ref={emailRef}
                  type="email"
                  inputMode="email"
                  className={`field pl-9 ${errors.email ? "border-red-400" : ""}`}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
                  }}
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="mt-1.5 text-sm text-red-700">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <a href="mailto:support@africom.com?subject=Password%20reset" className="rounded text-sm text-brand hover:underline">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <LockKeyhole size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  className={`field pl-9 pr-11 ${errors.password ? "border-red-400" : ""}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
                  }}
                  onKeyDown={checkCaps}
                  onKeyUp={checkCaps}
                  onBlur={() => setCapsLock(false)}
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : capsLock ? "caps-note" : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted hover:bg-paper hover:text-ink"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-sm text-red-700">
                  {errors.password}
                </p>
              )}
              {capsLock && !errors.password && (
                <p id="caps-note" className="mt-1.5 text-sm text-[#7A5008]">
                  Caps Lock is on.
                </p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center py-3">
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Signing in
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="mt-6 flex items-start justify-between gap-4 rounded-md border border-line bg-surface px-3.5 py-3">
            <p className="text-xs leading-5 text-muted">
              <span className="font-medium text-ink">Test account.</span> Credentials are prefilled for this workspace preview.
            </p>
            <button type="button" onClick={useDemo} className="shrink-0 rounded text-xs font-medium text-brand hover:underline">
              Reset
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
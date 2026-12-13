import Link from "next/link";
import { ArrowRight, BarChart3, BriefcaseBusiness, Languages, ShieldCheck } from "lucide-react";

export const metadata = { title: "Africom BPO Workforce" };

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

const SERVICE_LINES = [
  "Customer support",
  "Telesales",
  "Collections",
  "Technical helpdesk",
  "Back office",
  "Chat and email",
  "Appointment setting",
  "Data annotation",
];

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: "Verified skills, not claimed ones",
    copy: "Every language, tool and typing score carries a status: claimed, under verification or verified. Shortlists only count what has been checked.",
  },
  {
    icon: Languages,
    title: "Language and shift matching",
    copy: "Match each campaign to talents by language, channel, shift pattern and location, then see who can start this week.",
  },
  {
    icon: BriefcaseBusiness,
    title: "A bench you can deploy from",
    copy: "Keep ready-to-hire talents warm with availability checks and notice periods, so a new campaign does not start from zero.",
  },
  {
    icon: BarChart3,
    title: "Coverage and pipeline health",
    copy: "Track seats filled against seats needed per campaign, time in each hiring stage, and exceptions that need a manager.",
  },
];

const STEPS = [
  ["Recruit", "Import candidates in bulk or add them one by one. Duplicates are caught on entry."],
  ["Assess", "Run language, typing and customer-handling tests. Scores roll into one quality rating."],
  ["Shortlist", "Rank candidates against a campaign's requirements and share the list with the team lead."],
  ["Deploy", "Move the hire into the HR system without retyping, and watch coverage update."],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/landing" className="flex items-center gap-3">
            <img src="/africomLogo.jpeg" alt="" className="h-10 w-10 rounded-lg object-cover" />
            <span>
              <span className="block font-semibold leading-tight">Africom BPO</span>
              <span className="block text-xs text-muted">Workforce Intelligence</span>
            </span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#capabilities" className="hidden rounded px-3 py-2 text-sm text-muted hover:text-ink sm:block">
              What it does
            </a>
            <a href="#how" className="hidden rounded px-3 py-2 text-sm text-muted hover:text-ink sm:block">
              How it works
            </a>
            <Link href="/login" className="btn btn-primary">
              Sign in <ArrowRight size={16} />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_.95fr] lg:py-24">
          <div>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Build campaign-ready teams faster.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
              Source, assess, shortlist and deploy multilingual BPO talent from one workforce system, and see at a glance which campaigns still need people.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn btn-primary px-5 py-3">
                Open workforce <ArrowRight size={17} />
              </Link>
              <Link href="/login" className="btn btn-quiet px-5 py-3">
                Open platform
              </Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ["1,240", "candidates in the pool"],
                ["8", "BPO service lines"],
                ["8", "campaign profiles"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dd className="text-2xl font-semibold tabular-nums text-brand">{value}</dd>
                  <dt className="mt-0.5 text-xs leading-4 text-muted">{label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <CoverageBoard />
        </section>

        {/* Capabilities */}
        <section id="capabilities" aria-labelledby="cap" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
            <h2 id="cap" className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
              Built around how BPO teams actually staff campaigns
            </h2>
            <ul className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2">
              {CAPABILITIES.map(({ icon: Icon, title, copy }) => (
                <li key={title} className="flex gap-4">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-dark">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted">{copy}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Service lines */}
        <section aria-labelledby="lines" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
            <h2 id="lines" className="text-lg font-semibold">
              Eight service lines, one talent pool
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {SERVICE_LINES.map((s) => (
                <li key={s} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Steps */}
        <section id="how" aria-labelledby="how-h" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
            <h2 id="how-h" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              From first contact to first shift
            </h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([title, copy], i) => (
                <li key={title} className="border-t-2 border-brand pt-4">
                  <p className="text-sm font-medium text-brand">Step {i + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing call */}
        <section className="bg-brand-dark text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">See your bench in under a minute</h2>
              <p className="mt-1.5 text-white/75">Workspace access is ready. Continue to your BPO operations dashboard.</p>
            </div>
            <Link href="/login" className="btn bg-white px-5 py-3 text-brand-dark hover:bg-brand-soft">
              Open workforce <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-xs text-muted sm:px-8">
          <p>Africom Technologies, Workforce Intelligence</p>
          <Link href="/login" className="rounded hover:text-ink">
            Sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
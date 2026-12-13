import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Legend, StackBar } from "@/components/StackBar";
import { StatusChip, TierBadge } from "@/components/Chips";
import WorkforceCharts from "@/components/WorkforceCharts";
import { TALENTS, TODAY } from "@/lib/data";
import { SKILL_STATUSES, STATUSES, Tier } from "@/lib/types";
import { SKILL_COLOR, STATUS_COLOR, TIER_COLOR, fmtDate } from "@/lib/ui";
import { countBy, daysSince, lastMonths, monthLabel } from "@/lib/stats";

export default function Dashboard() {
  const total = TALENTS.length;

  // ── Pipeline status breakdown ─────────────────────────────────────────────
  const byStatus = STATUSES.map((s) => ({
    label: s,
    value: TALENTS.filter((t) => t.status === s).length,
    color: STATUS_COLOR[s].bar,
  }));

  const ready  = TALENTS.filter((t) => t.status === "Ready to Hire")
                        .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const hired  = TALENTS.filter((t) => t.status === "Hired");

  const hiredThisQuarter = hired.filter((t) => (t.hireDate ?? "") >= "2026-10-01").length;

  const scored   = TALENTS.filter((t) => t.score !== null);
  const avgScore = Math.round(
    scored.reduce((s, t) => s + (t.score ?? 0), 0) / (scored.length || 1)
  );

  const allSkills    = TALENTS.flatMap((t) => t.skills);
  const verifiedRate = Math.round(
    (allSkills.filter((s) => s.status === "Verified").length / allSkills.length) * 100
  );

  // ── BPO workforce KPIs ────────────────────────────────────────────────────
  const benchAvailable   = ready.filter(
    (t) => t.availability === "Immediate" || t.availability === "Within 2 weeks"
  ).length;
  const multilingualReady = ready.filter((t) => t.languages.length > 1).length;
  const nightShiftReady   = ready.filter((t) => t.shiftPreference === "Night").length;
  const campaignCount     = new Set(TALENTS.map((t) => t.campaignFit)).size;

  // ── Monthly movement ──────────────────────────────────────────────────────
  const months  = lastMonths(6);
  const moved   = months.map((m) => ({
    m,
    ready: TALENTS.flatMap((t) => t.history)
                  .filter((h) => h.to === "Ready to Hire" && h.date.startsWith(m)).length,
    hired: TALENTS.flatMap((t) => t.history)
                  .filter((h) => h.to === "Hired" && h.date.startsWith(m)).length,
  }));
  const maxMove = Math.max(1, ...moved.flatMap((x) => [x.ready, x.hired]));

  // ── Locations ─────────────────────────────────────────────────────────────
  const cityCounts = [...countBy(TALENTS, (t) => t.city).entries()]
    .sort((a, b) => b[1] - a[1]);
  const maxCity = cityCounts[0]?.[1] ?? 1;

  // ── Channel mix ──────────────────────────────────────────────────────────
  const channelCounts = [...countBy(ready, (t) => t.channel).entries()]
    .sort((a, b) => b[1] - a[1]);

  // ── Quality tiers ─────────────────────────────────────────────────────────
  const tiers: Tier[] = ["A", "B", "C", "D", "Unrated"];
  const tierParts = tiers.map((t) => ({
    label: t === "Unrated" ? "Unrated" : `Tier ${t}`,
    value: TALENTS.filter((x) => x.tier === t).length,
    color: TIER_COLOR[t].bar,
  }));

  // ── Skill status ──────────────────────────────────────────────────────────
  const skillParts = SKILL_STATUSES.map((s) => ({
    label: s,
    value: allSkills.filter((k) => k.status === s).length,
    color: SKILL_COLOR[s].bar,
  }));

  // ── Category distribution ─────────────────────────────────────────────────
  const catCounts = [...countBy(TALENTS, (t) => t.category).entries()]
    .sort((a, b) => b[1] - a[1]);

  // ── Needs attention ───────────────────────────────────────────────────────
  const expired    = TALENTS.filter(
    (t) => t.skills.some((s) => s.status === "Expired") && t.status !== "Rejected"
  );
  const staleReady = ready.filter((t) => daysSince(t.statusSince) > 30);
  const unrated    = TALENTS.filter(
    (t) => t.tier === "Unrated" && daysSince(t.addedOn) > 30
  );

  return (
    <>
      <PageHeader
        title="BPO Workforce"
        intro={`${total} pre-vetted candidates across ${campaignCount} campaign profiles. Figures as of ${fmtDate(TODAY)}.`}
        actions={
          <Link href="/talents?status=Ready+to+Hire" className="btn btn-primary">
            Review ready bench
          </Link>
        }
      />

      {/* ── BPO KPI strip ──────────────────────────────────────────────────── */}
      <dl className="mb-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {([
          ["Deployable bench",    String(benchAvailable),    "Ready within 2 weeks"],
          ["Multilingual ready",  String(multilingualReady), "2+ languages"],
          ["Night-shift ready",   String(nightShiftReady),   "Evening or night coverage"],
          ["Campaign profiles",   String(campaignCount),     "Active campaign types"],
        ] as [string, string, string][]).map(([label, value, note]) => (
          <div key={label} className="bg-surface px-5 py-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
            <dd className="mt-0.5 text-xs text-muted">{note}</dd>
          </div>
        ))}
      </dl>

      {/* ── Pipeline ribbon ────────────────────────────────────────────────── */}
      <section aria-labelledby="pipe" className="rounded-lg border border-line bg-surface p-5">
        <h2 id="pipe" className="mb-3 text-sm font-medium text-muted">
          Where everyone stands
        </h2>
        <StackBar parts={byStatus} height={22} />
        <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:grid-cols-8">
          {byStatus.map((p) => (
            <li key={p.label}>
              <Link href={`/talents?status=${encodeURIComponent(p.label)}`} className="group block">
                <span className="flex items-center gap-1.5 text-xs text-muted group-hover:text-ink">
                  <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
                  {p.label}
                </span>
                <span className="text-xl font-semibold tabular-nums">{p.value}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Key figures ────────────────────────────────────────────────────── */}
      <div className="mt-6">
        <WorkforceCharts moved={moved} channelCounts={channelCounts} />
      </div>

      <dl className="mt-6 grid grid-cols-2 divide-line border-y border-line py-4 sm:grid-cols-4 sm:divide-x">
        {([
          ["Ready to hire now",    String(ready.length)],
          ["Hired this quarter",   String(hiredThisQuarter)],
          ["Avg quality score",    String(avgScore)],
          ["Skills verified",      `${verifiedRate}%`],
        ] as [string, string][]).map(([k, v]) => (
          <div key={k} className="px-4 py-2 first:pl-0">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        {/* ── Ready bench table ─────────────────────────────────────────── */}
        <section className="lg:col-span-3" aria-labelledby="ready">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="ready" className="text-base font-semibold">Ready to hire</h2>
            <Link href="/talents?status=Ready+to+Hire" className="text-sm text-brand hover:underline">
              View all {ready.length}
            </Link>
          </div>
          <div className="overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Talent</th>
                  <th className="th">Campaign</th>
                  <th className="th">Shift · Channel</th>
                  <th className="th">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ready.slice(0, 7).map((t) => (
                  <tr key={t.id} className="hover:bg-paper">
                    <td className="td">
                      <Link href={`/talents/${t.id}`} className="font-medium hover:text-brand">
                        {t.name}
                      </Link>
                      <div className="text-xs text-muted">{t.city} · {t.languages.join(" / ")}</div>
                    </td>
                    <td className="td text-sm text-muted">{t.campaignFit}</td>
                    <td className="td text-sm text-muted">
                      {t.shiftPreference} · {t.channel}
                    </td>
                    <td className="td">
                      <TierBadge tier={t.tier} score={t.score} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Monthly movement chart ────────────────────────────────────── */}
        <section className="lg:col-span-2" aria-labelledby="move">
          <h2 id="move" className="mb-2 text-base font-semibold">Moves per month</h2>
          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="flex h-36 items-end gap-3">
              {moved.map((x) => (
                <div key={x.m} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-28 w-full items-end justify-center gap-1">
                    <div
                      title={`Ready to Hire: ${x.ready}`}
                      className="w-1/2 rounded-t-sm"
                      style={{
                        height: `${(x.ready / maxMove) * 100}%`,
                        minHeight: x.ready ? 3 : 0,
                        background: STATUS_COLOR["Ready to Hire"].bar,
                      }}
                    />
                    <div
                      title={`Hired: ${x.hired}`}
                      className="w-1/2 rounded-t-sm"
                      style={{
                        height: `${(x.hired / maxMove) * 100}%`,
                        minHeight: x.hired ? 3 : 0,
                        background: STATUS_COLOR.Hired.bar,
                      }}
                    />
                  </div>
                  <span className="text-xs text-muted">{monthLabel(x.m)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <Legend
                parts={[
                  { label: "Became ready", value: moved.reduce((s, x) => s + x.ready, 0), color: STATUS_COLOR["Ready to Hire"].bar },
                  { label: "Hired",        value: moved.reduce((s, x) => s + x.hired, 0), color: STATUS_COLOR.Hired.bar },
                ]}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* ── Location bars ─────────────────────────────────────────────── */}
        <section aria-labelledby="loc">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="loc" className="text-base font-semibold">By location</h2>
            <Link href="/locations" className="text-sm text-brand hover:underline">Map view</Link>
          </div>
          <ul className="space-y-2.5 rounded-lg border border-line bg-surface p-4">
            {cityCounts.map(([city, n]) => (
              <li key={city}>
                <Link
                  href={`/talents?city=${encodeURIComponent(city)}`}
                  className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm hover:text-brand"
                >
                  <span>{city}</span>
                  <span className="h-2 rounded-sm bg-line">
                    <span className="block h-2 rounded-sm bg-brand" style={{ width: `${(n / maxCity) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Category distribution ──────────────────────────────────────── */}
        <section aria-labelledby="cat">
          <h2 id="cat" className="mb-2 text-base font-semibold">By category</h2>
          <ul className="space-y-2.5 rounded-lg border border-line bg-surface p-4">
            {catCounts.map(([c, n]) => (
              <li key={c}>
                <Link
                  href={`/talents?category=${encodeURIComponent(c)}`}
                  className="grid grid-cols-[11rem_1fr_2rem] items-center gap-3 text-sm hover:text-brand"
                >
                  <span className="truncate">{c}</span>
                  <span className="h-2 rounded-sm bg-line">
                    <span className="block h-2 rounded-sm bg-brand/70" style={{ width: `${(n / catCounts[0][1]) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Quality tiers ─────────────────────────────────────────────── */}
        <section aria-labelledby="q">
          <h2 id="q" className="mb-2 text-base font-semibold">Quality</h2>
          <div className="space-y-3 rounded-lg border border-line bg-surface p-4">
            <StackBar parts={tierParts} height={16} />
            <Legend parts={tierParts} />
            <p className="text-xs text-muted">
              Tier A ≥ 85 · B 70–84 · C 50–69 · D &lt; 50. Score is the average of Test, Interview and Reference assessments.
            </p>
          </div>
        </section>

        {/* ── Channel mix (ready bench) ──────────────────────────────────── */}
        <section aria-labelledby="ch">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="ch" className="text-base font-semibold">Ready bench — channel mix</h2>
            <Link href="/talents?status=Ready+to+Hire" className="text-sm text-brand hover:underline">
              {ready.length} ready
            </Link>
          </div>
          <ul className="space-y-2.5 rounded-lg border border-line bg-surface p-4">
            {channelCounts.map(([ch, n]) => (
              <li key={ch} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3 text-sm">
                <span>{ch}</span>
                <span className="h-2 rounded-sm bg-line">
                  <span
                    className="block h-2 rounded-sm"
                    style={{ width: `${(n / (channelCounts[0]?.[1] ?? 1)) * 100}%`, background: "#0E8F76" }}
                  />
                </span>
                <span className="text-right tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Skill status ──────────────────────────────────────────────── */}
        <section aria-labelledby="sk" className="lg:col-span-2">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="sk" className="text-base font-semibold">Skill status</h2>
            <Link href="/skills" className="text-sm text-brand hover:underline">Skills matrix</Link>
          </div>
          <div className="space-y-3 rounded-lg border border-line bg-surface p-4">
            <StackBar parts={skillParts} height={16} />
            <Legend parts={skillParts} />
          </div>
        </section>
      </div>

      {/* ── Needs attention ────────────────────────────────────────────────── */}
      <section className="mt-8" aria-labelledby="att">
        <h2 id="att" className="mb-2 text-base font-semibold">Needs attention</h2>
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface text-sm">
          <li className="flex items-center gap-3 px-4 py-3">
            <AlertTriangle size={16} className="shrink-0 text-[#B7791F]" />
            <span>
              <strong className="tabular-nums">{expired.length}</strong> talents have an expired skill verification.
            </span>
            <Link href="/skills" className="ml-auto shrink-0 text-brand hover:underline">Review</Link>
          </li>
          <li className="flex items-center gap-3 px-4 py-3">
            <AlertTriangle size={16} className="shrink-0 text-[#B7791F]" />
            <span>
              <strong className="tabular-nums">{staleReady.length}</strong> talents have been ready to hire for more than 30 days without an offer.
            </span>
            <Link href="/talents?status=Ready+to+Hire" className="ml-auto shrink-0 text-brand hover:underline">Review</Link>
          </li>
          <li className="flex items-center gap-3 px-4 py-3">
            <AlertTriangle size={16} className="shrink-0 text-[#B7791F]" />
            <span>
              <strong className="tabular-nums">{unrated.length}</strong> talents added over 30 days ago still have no quality score.
            </span>
            <Link href="/talents" className="ml-auto shrink-0 text-brand hover:underline">Review</Link>
          </li>
        </ul>
      </section>

      <p className="mt-8 text-xs text-muted">
        Most recent hire:{" "}
        {hired.length
          ? (() => {
              const last = [...hired].sort(
                (a, b) => (b.hireDate ?? "").localeCompare(a.hireDate ?? "")
              )[0];
              return `${last.name}, ${fmtDate(last.hireDate!)}`;
            })()
          : "none yet"}
        . <StatusChip status="Hired" /> counts people who accepted an offer.
      </p>
    </>
  );
}

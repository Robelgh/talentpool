"use client";

import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { Legend, StackBar } from "@/components/StackBar";
import { TALENTS, VACANCIES, TODAY, getMatchesForVacancy } from "@/lib/data";
import { STATUSES } from "@/lib/types";
import { STATUS_COLOR, fmtDate } from "@/lib/ui";
import { countBy, daysSince, lastMonths, monthLabel } from "@/lib/stats";

function BarRow({
  label, value, max, color, suffix = "",
}: {
  label: string; value: number; max: number; color: string; suffix?: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="grid grid-cols-[10rem_1fr_4rem] items-center gap-3 text-sm">
      <span className="truncate text-muted" title={label}>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-right tabular-nums font-medium">{value}{suffix}</span>
    </div>
  );
}

function KpiCard({
  label, value, suffix = "", target, good,
}: {
  label: string; value: string | number; suffix?: string; target?: string; good: boolean;
}) {
  return (
    <div className={`rounded-lg border bg-surface px-4 py-3 ${good ? "border-[#0E8F76]/40" : "border-[#CF6B6B]/40"}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-0.5 text-2xl font-bold tabular-nums ${good ? "text-[#0A5646]" : "text-[#8A2A2A]"}`}>
        {value}{suffix}
      </p>
      {target && <p className="text-xs text-muted">Target: {target}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const total     = TALENTS.length;
  const hired     = TALENTS.filter((t) => t.status === "Hired");
  const ready     = TALENTS.filter((t) => t.status === "Ready to Hire");
  const allSkills = TALENTS.flatMap((t) => t.skills);

  // Time to hire
  const hireTimes = hired.map((t) => {
    const s = t.history.find((h) => h.to === "Sourced");
    const h = t.history.find((h) => h.to === "Hired");
    if (!s || !h) return null;
    return Math.round((new Date(h.date).getTime() - new Date(s.date).getTime()) / 86400000);
  }).filter((n): n is number => n !== null);
  const avgTimeToHire = hireTimes.length
    ? Math.round(hireTimes.reduce((a, b) => a + b, 0) / hireTimes.length) : 0;

  // Avg wait in Ready
  const readyTimes = ready.map((t) => daysSince(t.statusSince));
  const avgReadyWait = readyTimes.length
    ? Math.round(readyTimes.reduce((a, b) => a + b, 0) / readyTimes.length) : 0;

  // Pipeline counts
  const stageCounts = STATUSES.map((s) => ({
    status: s,
    count: TALENTS.filter((t) => t.status === s).length,
  }));

  const FLOW_STAGES = ["Sourced", "Screened", "Assessed", "Ready to Hire", "Offered", "Hired"];
  const conversions = FLOW_STAGES.slice(0, -1).map((s, i) => {
    const from = TALENTS.flatMap((t) => t.history).filter((h) => h.to === s).length || 1;
    const to   = TALENTS.flatMap((t) => t.history).filter((h) => h.to === FLOW_STAGES[i + 1]).length;
    return { from: s, to: FLOW_STAGES[i + 1], rate: Math.round((to / from) * 100) };
  });

  // Offer acceptance
  const offered      = TALENTS.filter((t) => t.status === "Offered").length;
  const totalOffers  = offered + hired.length;
  const offerAcceptRate = totalOffers > 0 ? Math.round((hired.length / totalOffers) * 100) : 0;

  // Pool coverage
  const openVacancies = VACANCIES.filter((v) => v.status === "Open");
  const totalHC       = openVacancies.reduce((s, v) => s + (v.headcount - v.filledCount), 0);
  const poolCoverage  = totalHC > 0 ? (ready.length / totalHC).toFixed(1) : "∞";

  // Skill verified rate
  const verRate = allSkills.length
    ? Math.round((allSkills.filter((s) => s.status === "Verified").length / allSkills.length) * 100) : 0;

  // Pool freshness
  const sixMonthsAgo = new Date(TODAY + "T00:00:00Z");
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 6);
  const freshCutoff = sixMonthsAgo.toISOString().slice(0, 10);
  const freshRate   = Math.round(
    (TALENTS.filter((t) => t.statusSince >= freshCutoff).length / total) * 100
  );

  // Source effectiveness
  const sourceMap = [...countBy(hired, (t) => t.source).entries()].sort((a, b) => b[1] - a[1]);
  const maxSource = sourceMap[0]?.[1] ?? 1;

  // Monthly velocity
  const months  = lastMonths(6);
  const monthly = months.map((m) => ({
    m,
    sourced: TALENTS.flatMap((t) => t.history).filter((h) => h.to === "Sourced"       && h.date.startsWith(m)).length,
    ready:   TALENTS.flatMap((t) => t.history).filter((h) => h.to === "Ready to Hire" && h.date.startsWith(m)).length,
    hired:   TALENTS.flatMap((t) => t.history).filter((h) => h.to === "Hired"         && h.date.startsWith(m)).length,
  }));
  const maxMonth = Math.max(1, ...monthly.flatMap((x) => [x.sourced, x.ready, x.hired]));

  // Bench strength
  const categories = [...new Set(TALENTS.map((t) => t.category))];
  const benchData  = categories.map((cat) => {
    const pool     = TALENTS.filter((t) => t.category === cat);
    const topTier  = pool.filter((t) => (t.tier === "A" || t.tier === "B") && t.status === "Ready to Hire").length;
    const allReady = pool.filter((t) => t.status === "Ready to Hire").length;
    return { cat, topTier, allReady, total: pool.length };
  }).sort((a, b) => b.topTier - a.topTier);
  const maxBench = Math.max(1, ...benchData.map((b) => b.allReady));

  // Vacancy coverage data
  const vacCovData = openVacancies.map((v) => {
    const readyM = getMatchesForVacancy(v).filter(
      (m) => m.score >= 60 && ["Ready to Hire", "Offered"].includes(m.talent.status)
    ).length;
    const needed = v.headcount - v.filledCount;
    const cov    = needed > 0 ? readyM / needed : 0;
    return { v, readyM, needed, cov };
  });

  // ── Pagination ─────────────────────────────────────────────────────────────
  const pagBench  = usePagination(benchData.length,   8);
  const pagVacCov = usePagination(vacCovData.length,  8);

  const benchPage  = pagBench.slice(benchData);
  const vacCovPage = pagVacCov.slice(vacCovData);

  return (
    <>
      <PageHeader
        title="Analytics"
        intro={`Workforce KPIs as of ${fmtDate(TODAY)}. All figures computed from live talent pool and vacancy data.`}
      />

      {/* KPI cards */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Avg time to hire"  value={avgTimeToHire}   suffix=" days" target="≤ 45 days" good={avgTimeToHire <= 45} />
        <KpiCard label="Avg wait in Ready" value={avgReadyWait}    suffix=" days" target="< 30 days" good={avgReadyWait < 30}   />
        <KpiCard label="Offer acceptance"  value={offerAcceptRate} suffix="%"    target="≥ 85%"      good={offerAcceptRate >= 85} />
        <KpiCard label="Pool coverage"     value={poolCoverage}    suffix="×"    target="≥ 1.5×"     good={Number(poolCoverage) >= 1.5} />
        <KpiCard label="Skill verified"    value={verRate}         suffix="%"    target="≥ 60%"      good={verRate >= 60}       />
        <KpiCard label="Pool freshness"    value={freshRate}       suffix="%"    target="≥ 70%"      good={freshRate >= 70}     />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">

        {/* Monthly velocity */}
        <section aria-labelledby="vel">
          <h2 id="vel" className="mb-3 text-base font-semibold">Monthly velocity</h2>
          <div className="rounded-lg border border-line bg-surface p-5">
            <div className="mb-4 flex h-40 items-end gap-2">
              {monthly.map((x) => (
                <div key={x.m} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-32 w-full items-end justify-center gap-0.5">
                    <div title={`Sourced: ${x.sourced}`} className="w-1/3 rounded-t-sm"
                      style={{ height: `${(x.sourced / maxMonth) * 100}%`, minHeight: x.sourced ? 3 : 0, background: STATUS_COLOR.Sourced.bar }} />
                    <div title={`Ready: ${x.ready}`} className="w-1/3 rounded-t-sm"
                      style={{ height: `${(x.ready / maxMonth) * 100}%`, minHeight: x.ready ? 3 : 0, background: STATUS_COLOR["Ready to Hire"].bar }} />
                    <div title={`Hired: ${x.hired}`} className="w-1/3 rounded-t-sm"
                      style={{ height: `${(x.hired / maxMonth) * 100}%`, minHeight: x.hired ? 3 : 0, background: STATUS_COLOR.Hired.bar }} />
                  </div>
                  <span className="text-xs text-muted">{monthLabel(x.m)}</span>
                </div>
              ))}
            </div>
            <Legend parts={[
              { label: "Sourced",       value: monthly.reduce((s, x) => s + x.sourced, 0), color: STATUS_COLOR.Sourced.bar },
              { label: "Ready to hire", value: monthly.reduce((s, x) => s + x.ready,   0), color: STATUS_COLOR["Ready to Hire"].bar },
              { label: "Hired",         value: monthly.reduce((s, x) => s + x.hired,   0), color: STATUS_COLOR.Hired.bar },
            ]} />
          </div>
        </section>

        {/* Pipeline conversion */}
        <section aria-labelledby="conv">
          <h2 id="conv" className="mb-3 text-base font-semibold">Pipeline conversion</h2>
          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            {conversions.map(({ from, to, rate }) => (
              <div key={from} className="space-y-1">
                <div className="flex justify-between text-xs text-muted">
                  <span>{from} → {to}</span>
                  <span className="font-medium tabular-nums text-ink">{rate}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-2 rounded-full"
                    style={{ width: `${rate}%`, background: rate >= 60 ? "#0E8F76" : rate >= 40 ? "#E0A82E" : "#CF6B6B" }} />
                </div>
              </div>
            ))}
            <p className="pt-1 text-xs text-muted">Rate = moves into next stage ÷ moves into current stage.</p>
          </div>
        </section>

        {/* Pipeline status */}
        <section aria-labelledby="dist">
          <h2 id="dist" className="mb-3 text-base font-semibold">Pipeline status</h2>
          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            <StackBar height={18} parts={stageCounts.map((s) => ({
              label: s.status, value: s.count, color: STATUS_COLOR[s.status].bar,
            }))} />
            <div className="space-y-2">
              {stageCounts.filter((s) => s.count > 0).map(({ status, count }) => (
                <BarRow key={status} label={status} value={count} max={total}
                  color={STATUS_COLOR[status].bar} />
              ))}
            </div>
          </div>
        </section>

        {/* Source effectiveness */}
        <section aria-labelledby="src">
          <h2 id="src" className="mb-3 text-base font-semibold">Source effectiveness (hires)</h2>
          <div className="rounded-lg border border-line bg-surface p-5 space-y-2.5">
            {sourceMap.length
              ? sourceMap.map(([src, n]) => (
                  <BarRow key={src} label={src} value={n} max={maxSource} color="#2F44C0" suffix=" hires" />
                ))
              : <p className="text-sm text-muted">No hired talents yet.</p>}
          </div>
        </section>

        {/* Bench strength */}
        <section aria-labelledby="bench" className="lg:col-span-2">
          <h2 id="bench" className="mb-3 text-base font-semibold">Bench strength by category</h2>
          <div className="rounded-lg border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className="th">Category</th>
                    <th className="th text-right">Pool size</th>
                    <th className="th text-right">Ready to hire</th>
                    <th className="th text-right">Tier A/B ready</th>
                    <th className="th w-48">Ready bench</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {benchPage.map(({ cat, topTier, allReady, total: catTotal }) => (
                    <tr key={cat} className="hover:bg-paper">
                      <td className="td font-medium">
                        <Link href={`/talents?category=${encodeURIComponent(cat)}`} className="hover:text-brand">
                          {cat}
                        </Link>
                      </td>
                      <td className="td text-right tabular-nums text-muted">{catTotal}</td>
                      <td className="td text-right tabular-nums">{allReady}</td>
                      <td className="td text-right tabular-nums">
                        <span className={topTier > 0 ? "font-medium text-brand" : "text-muted"}>{topTier}</span>
                      </td>
                      <td className="td">
                        <div className="h-2 overflow-hidden rounded-full bg-line">
                          <div className="h-2 rounded-full"
                            style={{ width: `${(allReady / maxBench) * 100}%`, background: "#0E8F76" }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pag={pagBench} noun="category" sizes={[5, 8, 15]} />
          </div>
        </section>

        {/* Vacancy coverage */}
        <section aria-labelledby="vac-cov" className="lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="vac-cov" className="text-base font-semibold">Vacancy coverage</h2>
            <Link href="/vacancies" className="text-sm text-brand hover:underline">All vacancies</Link>
          </div>
          <div className="rounded-lg border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className="th">Position</th>
                    <th className="th">Priority</th>
                    <th className="th text-right">HC needed</th>
                    <th className="th text-right">Ready matches</th>
                    <th className="th w-40">Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {vacCovPage.map(({ v, readyM, needed, cov }) => {
                    const color = cov >= 1.5 ? "#0E8F76" : cov >= 1 ? "#7DB236" : cov >= 0.5 ? "#E0A82E" : "#CF6B6B";
                    return (
                      <tr key={v.id} className="hover:bg-paper">
                        <td className="td font-medium">
                          <Link href={`/vacancies/${v.id}`} className="hover:text-brand">{v.position}</Link>
                          <div className="text-xs text-muted">{v.department}</div>
                        </td>
                        <td className="td text-muted text-sm">{v.priority}</td>
                        <td className="td text-right tabular-nums">{needed}</td>
                        <td className="td text-right tabular-nums" style={{ color }}>{readyM}</td>
                        <td className="td">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                              <div className="h-2 rounded-full"
                                style={{ width: `${Math.min(cov * 100, 100)}%`, background: color }} />
                            </div>
                            <span className="w-8 text-right text-xs tabular-nums font-medium" style={{ color }}>
                              {cov.toFixed(1)}×
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pag={pagVacCov} noun="vacancy" sizes={[5, 8, 15]} />
          </div>
        </section>

      </div>
    </>
  );
}

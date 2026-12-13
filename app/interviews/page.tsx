"use client";

import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { usePagination } from "@/hooks/usePagination";
import {
  INTERVIEWS,
  TALENTS,
  VACANCIES,
  getUpcomingInterviews,
} from "@/lib/data";
import { fmtDate } from "@/lib/ui";

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  Scheduled:   { bg: "#E3ECF3", fg: "#2D4E69" },
  Completed:   { bg: "#D5EFE6", fg: "#0A5646" },
  Rescheduled: { bg: "#F6E9CF", fg: "#7A5008" },
  Cancelled:   { bg: "#F5DADA", fg: "#8A2A2A" },
  "No-Show":   { bg: "#F3E3D3", fg: "#7B4217" },
};

const OUTCOME_STYLE: Record<string, { bg: string; fg: string }> = {
  "Strong Yes": { bg: "#D5EFE6", fg: "#0A5646" },
  "Yes":        { bg: "#E2EFD5", fg: "#3C5E14" },
  "Maybe":      { bg: "#F6E9CF", fg: "#7A5008" },
  "No":         { bg: "#F5DADA", fg: "#8A2A2A" },
  "No-Show":    { bg: "#F3E3D3", fg: "#7B4217" },
};

function Badge({ label, style }: { label: string; style: { bg: string; fg: string } }) {
  return (
    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ background: style.bg, color: style.fg }}>
      {label}
    </span>
  );
}

function ScoreDot({ score }: { score: number }) {
  const color = score >= 4 ? "#0E8F76" : score >= 3 ? "#7DB236" : score >= 2 ? "#E0A82E" : "#CF6B6B";
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white"
      style={{ background: color }}>
      {score}
    </span>
  );
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "UTC",
  });
}

export default function InterviewsPage() {
  const upcoming  = getUpcomingInterviews();
  const completed = INTERVIEWS.filter((i) => i.status === "Completed")
    .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  const other     = INTERVIEWS.filter((i) => !["Scheduled", "Completed"].includes(i.status))
    .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));

  // ── Pagination state ───────────────────────────────────────────────────────
  const pagCompleted = usePagination(completed.length, 15);
  const pagOther     = usePagination(other.length,     15);

  const completedPage = pagCompleted.slice(completed);
  const otherPage     = pagOther.slice(other);

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const total       = INTERVIEWS.length;
  const completedCt = completed.length;
  const strongYes   = INTERVIEWS.filter((i) => i.outcome === "Strong Yes").length;
  const noShow      = INTERVIEWS.filter((i) => i.status === "No-Show").length;
  const avgScore    = (() => {
    const all = completed.flatMap((i) => i.scorecard.map((s) => s.score));
    return all.length ? (all.reduce((a, b) => a + b, 0) / all.length).toFixed(1) : "—";
  })();

  const kpis = [
    { label: "Total interviews", value: total },
    { label: "Upcoming",         value: upcoming.length },
    { label: "Completed",        value: completedCt },
    { label: "Strong Yes",       value: strongYes },
    { label: "No-shows",         value: noShow },
    { label: "Avg scorecard",    value: `${avgScore} / 5` },
  ];

  return (
    <>
      <PageHeader
        title="Interviews"
        intro="Schedule, track and score all interview rounds across the talent pipeline."
      />

      {/* KPI strip */}
      <div className="mb-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-xs text-muted">{k.label}</p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-ink">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Upcoming cards */}
      <section aria-labelledby="upcoming" className="mb-10">
        <h2 id="upcoming" className="mb-3 text-base font-semibold">
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted">No interviews scheduled.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((iv) => {
              const talent  = TALENTS.find((t) => t.id === iv.talentId);
              const vacancy = iv.vacancyId ? VACANCIES.find((v) => v.id === iv.vacancyId) : null;
              return (
                <div key={iv.id} className="rounded-lg border border-brand/30 bg-surface p-4 shadow-sm">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">
                        {talent
                          ? <Link href={`/talents/${talent.id}`} className="hover:text-brand">{talent.name}</Link>
                          : iv.talentId}
                      </p>
                      <p className="text-xs text-muted">{talent?.title}</p>
                    </div>
                    <Badge label={iv.type} style={{ bg: "#E3ECF3", fg: "#2D4E69" }} />
                  </div>
                  <p className="text-sm font-medium text-brand">{fmtDateTime(iv.scheduledAt)}</p>
                  <p className="text-xs text-muted">{iv.durationMin} min · {iv.location}</p>
                  {vacancy && (
                    <p className="mt-1 text-xs text-muted">
                      For: <Link href={`/vacancies/${vacancy.id}`} className="hover:text-brand">{vacancy.position}</Link>
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted">Panel: {iv.interviewers.join(", ")}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed table */}
      <section aria-labelledby="done" className="mb-10">
        <h2 id="done" className="mb-3 text-base font-semibold">
          Completed ({completedCt})
        </h2>
        <div className="rounded-lg border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Talent</th>
                  <th className="th">Type</th>
                  <th className="th">Date</th>
                  <th className="th">Panel</th>
                  <th className="th">Outcome</th>
                  <th className="th text-right">Avg score</th>
                  <th className="th">Scorecard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {completedPage.map((iv) => {
                  const talent = TALENTS.find((t) => t.id === iv.talentId);
                  const avgSc  = iv.scorecard.length
                    ? (iv.scorecard.reduce((s, c) => s + c.score, 0) / iv.scorecard.length).toFixed(1)
                    : "—";
                  const style = iv.outcome ? OUTCOME_STYLE[iv.outcome] : { bg: "#E8ECEA", fg: "#42524D" };
                  return (
                    <tr key={iv.id} className="hover:bg-paper">
                      <td className="td font-medium">
                        {talent
                          ? <Link href={`/talents/${talent.id}`} className="hover:text-brand">{talent.name}</Link>
                          : iv.talentId}
                        <div className="text-xs text-muted">{talent?.title}</div>
                      </td>
                      <td className="td text-sm text-muted">{iv.type}</td>
                      <td className="td text-sm tabular-nums text-muted whitespace-nowrap">
                        {fmtDate(iv.scheduledAt.slice(0, 10))}
                      </td>
                      <td className="td text-xs text-muted">{iv.interviewers.join(", ")}</td>
                      <td className="td">
                        {iv.outcome && <Badge label={iv.outcome} style={style} />}
                      </td>
                      <td className="td text-right tabular-nums font-medium">{avgSc}</td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1">
                          {iv.scorecard.map((sc) => (
                            <span key={sc.criterion} title={sc.criterion}>
                              <ScoreDot score={sc.score} />
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pag={pagCompleted} noun="interview" />
        </div>
      </section>

      {/* Rescheduled / Cancelled table */}
      {other.length > 0 && (
        <section aria-labelledby="other">
          <h2 id="other" className="mb-3 text-base font-semibold">
            Rescheduled / Cancelled ({other.length})
          </h2>
          <div className="rounded-lg border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className="th">Talent</th>
                    <th className="th">Type</th>
                    <th className="th">Scheduled</th>
                    <th className="th">Status</th>
                    <th className="th">Panel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {otherPage.map((iv) => {
                    const talent = TALENTS.find((t) => t.id === iv.talentId);
                    const style  = STATUS_STYLE[iv.status] ?? { bg: "#E8ECEA", fg: "#42524D" };
                    return (
                      <tr key={iv.id} className="hover:bg-paper">
                        <td className="td font-medium">
                          {talent
                            ? <Link href={`/talents/${talent.id}`} className="hover:text-brand">{talent.name}</Link>
                            : iv.talentId}
                        </td>
                        <td className="td text-sm text-muted">{iv.type}</td>
                        <td className="td text-sm tabular-nums text-muted whitespace-nowrap">
                          {fmtDate(iv.scheduledAt.slice(0, 10))}
                        </td>
                        <td className="td"><Badge label={iv.status} style={style} /></td>
                        <td className="td text-xs text-muted">{iv.interviewers.join(", ")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pag={pagOther} noun="interview" />
          </div>
        </section>
      )}
    </>
  );
}

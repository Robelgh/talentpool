"use client";

import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { VACANCIES, getMatchesForVacancy } from "@/lib/data";
import { fmtDate } from "@/lib/ui";

const PRIORITY_COLOR: Record<string, { bg: string; fg: string }> = {
  Critical: { bg: "#F5DADA", fg: "#8A2A2A" },
  High:     { bg: "#F3E3D3", fg: "#7B4217" },
  Medium:   { bg: "#F6E9CF", fg: "#7A5008" },
  Low:      { bg: "#E8ECEA", fg: "#42524D" },
};

const STATUS_COLOR: Record<string, { bg: string; fg: string }> = {
  Open:      { bg: "#D5EFE6", fg: "#0A5646" },
  "On Hold": { bg: "#F6E9CF", fg: "#7A5008" },
  Filled:    { bg: "#DDE3F7", fg: "#25358F" },
  Cancelled: { bg: "#E8ECEA", fg: "#42524D" },
};

export default function VacanciesPage() {
  const rows = VACANCIES.map((v) => {
    const matches    = getMatchesForVacancy(v);
    const readyCount = matches.filter((m) =>
      m.score >= 60 && ["Ready to Hire", "Offered"].includes(m.talent.status)
    ).length;
    const coverage  = v.headcount > 0 ? readyCount / v.headcount : 0;
    const remaining = Math.max(0, v.headcount - v.filledCount);
    return { v, readyCount, coverage, remaining };
  });

  const open     = rows.filter((r) => r.v.status === "Open").length;
  const critical = rows.filter((r) => r.v.priority === "Critical" && r.v.status === "Open").length;
  const lowCov   = rows.filter((r) => r.v.status === "Open" && r.coverage < 1).length;
  const totalHC  = rows.reduce((s, r) => s + r.remaining, 0);

  const pag  = usePagination(rows.length, 10);
  const page = pag.slice(rows);

  return (
    <>
      <PageHeader
        title="Vacancies"
        intro="Open positions, headcount targets and how well the talent pool covers each role."
        actions={
          <Link href="/vacancies/new" className="btn btn-primary">+ New vacancy</Link>
        }
      />

      {/* KPI strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Open vacancies",      value: open },
          { label: "Critical priority",   value: critical },
          { label: "Under-covered roles", value: lowCov,  note: "Coverage < 1×" },
          { label: "Seats to fill",       value: totalHC, note: "Remaining headcount" },
        ].map((k) => (
          <div key={k.label} className="rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-xs text-muted">{k.label}</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">{k.value}</p>
            {k.note && <p className="text-xs text-muted">{k.note}</p>}
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed">
            <colgroup>
              <col className="w-[190px]" /><col className="w-[130px]" /><col className="w-[70px]" />
              <col className="w-[90px]" /><col className="w-[90px]" /><col className="w-[70px]" />
              <col className="w-[70px]" /><col className="w-[100px]" /><col className="w-[130px]" />
              <col className="w-[120px]" /><col className="w-[130px]" />
            </colgroup>
            <thead className="border-b border-line">
              <tr>
                <th className="th">Position</th>
                <th className="th">Department</th>
                <th className="th">Grade</th>
                <th className="th">Priority</th>
                <th className="th">Status</th>
                <th className="th text-right">HC</th>
                <th className="th text-right">Filled</th>
                <th className="th text-right">Ready matches</th>
                <th className="th w-32">Coverage</th>
                <th className="th">Target start</th>
                <th className="th">Hiring manager</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {page.map(({ v, readyCount, coverage }) => {
                const pc = PRIORITY_COLOR[v.priority];
                const sc = STATUS_COLOR[v.status];
                const coveragePct   = Math.min(coverage * 100, 100);
                const coverageColor =
                  coverage >= 1.5 ? "#0E8F76" :
                  coverage >= 1   ? "#7DB236" :
                  coverage >= 0.5 ? "#E0A82E" : "#CF6B6B";
                return (
                  <tr key={v.id} className="h-16 hover:bg-paper">
                    <td className="td font-medium">
                      <Link href={`/vacancies/${v.id}`} className="hover:text-brand">{v.position}</Link>
                      <div className="text-xs text-muted">{v.id}{v.preferredCity ? ` · ${v.preferredCity}` : ""}</div>
                    </td>
                    <td className="td text-muted">{v.department}</td>
                    <td className="td tabular-nums">{v.grade}</td>
                    <td className="td">
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                        style={{ background: pc.bg, color: pc.fg }}>{v.priority}</span>
                    </td>
                    <td className="td">
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                        style={{ background: sc.bg, color: sc.fg }}>{v.status}</span>
                    </td>
                    <td className="td text-right tabular-nums">{v.headcount}</td>
                    <td className="td text-right tabular-nums">{v.filledCount}</td>
                    <td className="td text-right tabular-nums">
                      <span style={{ color: coverageColor }} className="font-medium">{readyCount}</span>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                          <div className="h-2 rounded-full transition-all"
                            style={{ width: `${coveragePct}%`, background: coverageColor }} />
                        </div>
                        <span className="w-8 text-right text-xs tabular-nums font-medium"
                          style={{ color: coverageColor }}>
                          {coverage.toFixed(1)}×
                        </span>
                      </div>
                    </td>
                    <td className="td whitespace-nowrap text-muted">{fmtDate(v.targetStartDate)}</td>
                    <td className="td text-muted">{v.hiringManager}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination pag={pag} noun="vacancy" sizes={[5, 10, 20, 50]} />
      </div>

      <p className="mt-3 text-xs text-muted">
        Coverage = ready-to-hire matches with score ≥ 60 ÷ headcount needed.
        1.5× or above is healthy. Click a position to see ranked matches.
      </p>
    </>
  );
}

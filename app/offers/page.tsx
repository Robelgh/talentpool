"use client";

import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { OFFERS, TALENTS, VACANCIES, TODAY } from "@/lib/data";
import { fmtDate } from "@/lib/ui";

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  Draft:     { bg: "#E8ECEA", fg: "#42524D" },
  Sent:      { bg: "#E3ECF3", fg: "#2D4E69" },
  Accepted:  { bg: "#D5EFE6", fg: "#0A5646" },
  Declined:  { bg: "#F5DADA", fg: "#8A2A2A" },
  Withdrawn: { bg: "#F3E3D3", fg: "#7B4217" },
  Expired:   { bg: "#F6E9CF", fg: "#7A5008" },
};

function Badge({ label }: { label: string }) {
  const style = STATUS_STYLE[label] ?? { bg: "#E8ECEA", fg: "#42524D" };
  return (
    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ background: style.bg, color: style.fg }}>
      {label}
    </span>
  );
}

export default function OffersPage() {
  const offers = OFFERS.map((o) => ({
    ...o,
    status: (o.status === "Sent" && o.expiryDate < TODAY ? "Expired" : o.status) as typeof o.status,
  }));

  const total      = offers.length;
  const sent       = offers.filter((o) => o.status === "Sent").length;
  const accepted   = offers.filter((o) => o.status === "Accepted").length;
  const declined   = offers.filter((o) => o.status === "Declined").length;
  const expired    = offers.filter((o) => o.status === "Expired").length;
  const acceptRate = total > 0 ? Math.round((accepted / total) * 100) : 0;

  const ORDER = ["Sent", "Accepted", "Declined", "Expired", "Withdrawn", "Draft"];
  const sorted = [...offers].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  const pag  = usePagination(sorted.length, 15);
  const page = pag.slice(sorted);

  const kpis = [
    { label: "Total offers",    value: total },
    { label: "Sent / Pending",  value: sent },
    { label: "Accepted",        value: accepted },
    { label: "Declined",        value: declined },
    { label: "Expired",         value: expired },
    { label: "Acceptance rate", value: `${acceptRate}%` },
  ];

  return (
    <>
      <PageHeader
        title="Offers"
        intro="Track every offer from draft through acceptance — including salary, expiry, and decline reasons."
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

      {/* Funnel bar */}
      <div className="mb-8 overflow-hidden rounded-lg border border-line bg-surface p-5">
        <p className="mb-2 text-sm font-medium">Offer funnel</p>
        <div className="flex h-4 overflow-hidden rounded-full">
          {[
            { status: "Accepted", count: accepted, color: "#0E8F76" },
            { status: "Sent",     count: sent,     color: "#8FB0C9" },
            { status: "Declined", count: declined, color: "#CF6B6B" },
            { status: "Expired",  count: expired,  color: "#E0A82E" },
          ].filter((s) => s.count > 0).map((s) => (
            <div key={s.status} title={`${s.status}: ${s.count}`}
              style={{ flex: s.count, background: s.color }} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
          {[
            { label: "Accepted", color: "#0E8F76", count: accepted },
            { label: "Pending",  color: "#8FB0C9", count: sent     },
            { label: "Declined", color: "#CF6B6B", count: declined },
            { label: "Expired",  color: "#E0A82E", count: expired  },
          ].map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: l.color }} />
              {l.label} <strong className="tabular-nums text-ink">{l.count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Offer table */}
      <div className="rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-line">
              <tr>
                <th className="th">Talent</th>
                <th className="th">Position</th>
                <th className="th text-right">Salary (ETB)</th>
                <th className="th">Status</th>
                <th className="th">Sent</th>
                <th className="th">Expires</th>
                <th className="th">Responded</th>
                <th className="th">Decline reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {page.map((o) => {
                const talent  = TALENTS.find((t) => t.id === o.talentId);
                const vacancy = VACANCIES.find((v) => v.id === o.vacancyId);
                const isLate  = o.status === "Sent" && o.expiryDate <= TODAY;
                return (
                  <tr key={o.id} className={`hover:bg-paper ${isLate ? "bg-[#FFF8F0]" : ""}`}>
                    <td className="td font-medium">
                      {talent
                        ? <Link href={`/talents/${talent.id}`} className="hover:text-brand">{talent.name}</Link>
                        : o.talentId}
                      <div className="text-xs text-muted">{talent?.title}</div>
                    </td>
                    <td className="td text-sm text-muted">
                      {vacancy
                        ? <Link href={`/vacancies/${vacancy.id}`} className="hover:text-brand">{vacancy.position}</Link>
                        : "—"}
                    </td>
                    <td className="td text-right tabular-nums font-medium">
                      {o.baseSalary.toLocaleString("en-US")}
                    </td>
                    <td className="td"><Badge label={o.status} /></td>
                    <td className="td text-sm tabular-nums text-muted whitespace-nowrap">
                      {o.sentOn ? fmtDate(o.sentOn) : "—"}
                    </td>
                    <td className={`td text-sm tabular-nums whitespace-nowrap ${isLate ? "font-medium text-[#CF6B6B]" : "text-muted"}`}>
                      {fmtDate(o.expiryDate)}
                    </td>
                    <td className="td text-sm tabular-nums text-muted whitespace-nowrap">
                      {o.respondedOn ? fmtDate(o.respondedOn) : "—"}
                    </td>
                    <td className="td text-xs text-muted max-w-[160px] truncate" title={o.declineReason}>
                      {o.declineReason ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination pag={pag} noun="offer" />
      </div>
    </>
  );
}

import dynamic from "next/dynamic";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Legend, StackBar } from "@/components/StackBar";
import { CITIES, CITY_COORDS, TALENTS } from "@/lib/data";
import { STATUS_COLOR } from "@/lib/ui";
import type { CityPin } from "@/components/LocationsMap";

// Leaflet touches `window` at import time — must be client-only
const LocationsMap = dynamic(() => import("@/components/LocationsMap"), {
  ssr: false,
  loading: () => (
    <div
      className="flex items-center justify-center rounded-xl border border-line bg-paper text-sm text-muted"
      style={{ height: 420 }}
    >
      Loading map…
    </div>
  ),
});

export const metadata = { title: "Locations | Talent Pool" };

export default function LocationsPage() {
  /* ── Build per-city stats ─────────────────────────────────────── */
  const rows = CITIES.map((city) => {
    const list = TALENTS.filter((t) => t.city === city);
    return {
      city,
      region:   list[0]?.region ?? "",
      total:    list.length,
      hired:    list.filter((t) => t.status === "Hired").length,
      ready:    list.filter((t) => t.status === "Ready to Hire").length,
      pool:     list.filter((t) => ["Sourced", "Screened", "Assessed"].includes(t.status)).length,
      other:    list.filter((t) => ["Offered", "On Hold", "Rejected"].includes(t.status)).length,
      relocate: list.filter((t) => t.relocate).length,
      remote:   list.filter((t) => t.workMode === "Remote").length,
      hybrid:   list.filter((t) => t.workMode === "Hybrid").length,
      onsite:   list.filter((t) => t.workMode === "Onsite").length,
      topTier:  list.filter((t) => t.tier === "A" || t.tier === "B").length,
    };
  }).sort((a, b) => b.total - a.total);

  /* ── Map pins ─────────────────────────────────────────────────── */
  const pins: CityPin[] = rows
    .filter((r) => CITY_COORDS[r.city])
    .map((r) => ({ ...r, ...CITY_COORDS[r.city] }));

  /* ── Legend totals ────────────────────────────────────────────── */
  const sum = (key: keyof typeof rows[0]) =>
    rows.reduce((s, r) => s + (r[key] as number), 0);

  const legendParts = [
    { label: "Hired",         value: sum("hired"),  color: STATUS_COLOR.Hired.bar },
    { label: "Ready to hire", value: sum("ready"),  color: STATUS_COLOR["Ready to Hire"].bar },
    { label: "In pool",       value: sum("pool"),   color: STATUS_COLOR.Screened.bar },
    { label: "Other",         value: sum("other"),  color: STATUS_COLOR.Sourced.bar },
  ];

  /* ── KPI bar (BPO-focused) ────────────────────────────────────── */
  const totalTalents  = sum("total");
  const totalReady    = sum("ready");
  const totalHired    = sum("hired");
  const totalRelocate = sum("relocate");
  const totalRemote   = sum("remote");
  const totalTopTier  = sum("topTier");

  const kpis = [
    { label: "Total talents",    value: totalTalents },
    { label: "Ready to deploy",  value: totalReady,    sub: pct(totalReady, totalTalents) },
    { label: "Hired",            value: totalHired,    sub: pct(totalHired, totalTalents) },
    { label: "Tier A / B",       value: totalTopTier,  sub: pct(totalTopTier, totalTalents) },
    { label: "Will relocate",    value: totalRelocate, sub: pct(totalRelocate, totalTalents) },
    { label: "Remote capable",   value: totalRemote,   sub: pct(totalRemote, totalTalents) },
  ];

  return (
    <>
      <PageHeader
        title="Locations"
        intro="Geographic distribution of your talent pool across Ethiopia — key intelligence for BPO workforce planning and site selection."
      />

      {/* ── KPI strip ───────────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-xs text-muted">{k.label}</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">{k.value}</p>
            {k.sub && <p className="text-xs text-muted">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* ── Google Map ──────────────────────────────────────────── */}
      <div className="mb-6">
        <LocationsMap pins={pins} />
        <p className="mt-2 text-xs text-muted">
          Bubble size reflects talent count. Click a city to see its breakdown.
          Colour indicates dominant pipeline stage: indigo = Hired · teal = Ready to hire · blue = In pool.
        </p>
      </div>

      {/* ── Legend + table ──────────────────────────────────────── */}
      <div className="mb-4">
        <Legend parts={legendParts} />
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[900px]">
          <thead className="border-b border-line">
            <tr>
              <th className="th">City</th>
              <th className="th">Region</th>
              <th className="th text-right">Talents</th>
              <th className="th w-48">Status mix</th>
              <th className="th text-right">Ready</th>
              <th className="th text-right">Hired</th>
              <th className="th text-right">Tier A/B</th>
              <th className="th text-right">Relocate</th>
              <th className="th text-right">Remote</th>
              <th className="th text-right">Hybrid</th>
              <th className="th text-right">Onsite</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.city} className="hover:bg-paper">
                <td className="td font-medium">
                  <Link
                    href={`/talents?city=${encodeURIComponent(r.city)}`}
                    className="hover:text-brand"
                  >
                    {r.city}
                  </Link>
                </td>
                <td className="td text-muted">{r.region}</td>
                <td className="td text-right tabular-nums">{r.total}</td>
                <td className="td">
                  <StackBar
                    height={8}
                    parts={[
                      { label: "Hired",         value: r.hired, color: STATUS_COLOR.Hired.bar },
                      { label: "Ready to Hire", value: r.ready, color: STATUS_COLOR["Ready to Hire"].bar },
                      { label: "In pool",       value: r.pool,  color: STATUS_COLOR.Screened.bar },
                      { label: "Other",         value: r.other, color: STATUS_COLOR.Sourced.bar },
                    ]}
                  />
                </td>
                <td className="td text-right tabular-nums">{r.ready}</td>
                <td className="td text-right tabular-nums">{r.hired}</td>
                <td className="td text-right tabular-nums">
                  <span className={r.topTier > 0 ? "text-brand font-medium" : ""}>
                    {r.topTier}
                  </span>
                </td>
                <td className="td text-right tabular-nums">{r.relocate}</td>
                <td className="td text-right tabular-nums">{r.remote}</td>
                <td className="td text-right tabular-nums">{r.hybrid}</td>
                <td className="td text-right tabular-nums">{r.onsite}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-line bg-paper">
            <tr>
              <td className="td font-semibold" colSpan={2}>Total</td>
              <td className="td text-right tabular-nums font-semibold">{totalTalents}</td>
              <td className="td">
                <StackBar
                  height={8}
                  parts={legendParts}
                />
              </td>
              <td className="td text-right tabular-nums font-semibold">{totalReady}</td>
              <td className="td text-right tabular-nums font-semibold">{totalHired}</td>
              <td className="td text-right tabular-nums font-semibold text-brand">{totalTopTier}</td>
              <td className="td text-right tabular-nums font-semibold">{totalRelocate}</td>
              <td className="td text-right tabular-nums font-semibold">{totalRemote}</td>
              <td className="td text-right tabular-nums font-semibold">{sum("hybrid")}</td>
              <td className="td text-right tabular-nums font-semibold">{sum("onsite")}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-3 text-xs text-muted">
        "Ready to deploy" = Ready to Hire status. "Tier A/B" = top two assessment tiers.
        Remote / Hybrid / Onsite reflects the talent's preferred work mode.
      </p>
    </>
  );
}

function pct(n: number, total: number) {
  if (total === 0) return "";
  return `${Math.round((n / total) * 100)}%`;
}

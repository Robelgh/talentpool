import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Legend, StackBar } from "@/components/StackBar";
import { TALENTS } from "@/lib/data";
import { CAMPAIGN_TYPES, SKILL_STATUSES } from "@/lib/types";
import { SKILL_COLOR } from "@/lib/ui";

export const metadata = { title: "Skills | Talent Pool" };

export default function SkillsPage() {
  // ── Skills matrix ──────────────────────────────────────────────────────────
  const map = new Map<
    string,
    { talents: Set<string>; counts: Record<string, number>; ready: Set<string> }
  >();
  for (const t of TALENTS) {
    for (const s of t.skills) {
      const e = map.get(s.name) ?? { talents: new Set(), counts: {}, ready: new Set() };
      e.talents.add(t.id);
      e.counts[s.status] = (e.counts[s.status] ?? 0) + 1;
      if (s.status === "Verified" && t.status === "Ready to Hire") e.ready.add(t.id);
      map.set(s.name, e);
    }
  }
  const skillRows = [...map.entries()].sort((a, b) => b[1].talents.size - a[1].talents.size);

  const allSkills = TALENTS.flatMap((t) => t.skills);
  const overall   = SKILL_STATUSES.map((s) => ({
    label: s,
    value: allSkills.filter((k) => k.status === s).length,
    color: SKILL_COLOR[s].bar,
  }));

  // ── Campaign × Skills breakdown ────────────────────────────────────────────
  // For each campaign type: collect unique skill names, count talents, count verified-ready
  const campaignData = CAMPAIGN_TYPES.map((campaign) => {
    const pool = TALENTS.filter((t) => t.campaignFit === campaign);
    const total = pool.length;

    // top skills by frequency within this campaign pool
    const skillFreq = new Map<string, { count: number; verified: number; readyVerified: number }>();
    for (const t of pool) {
      for (const s of t.skills) {
        const e = skillFreq.get(s.name) ?? { count: 0, verified: 0, readyVerified: 0 };
        e.count++;
        if (s.status === "Verified") {
          e.verified++;
          if (t.status === "Ready to Hire") e.readyVerified++;
        }
        skillFreq.set(s.name, e);
      }
    }
    const topSkills = [...skillFreq.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);

    const ready     = pool.filter((t) => t.status === "Ready to Hire").length;
    const hired     = pool.filter((t) => t.status === "Hired").length;
    const verRate   = pool.length
      ? Math.round(
          (pool.flatMap((t) => t.skills).filter((s) => s.status === "Verified").length /
            pool.flatMap((t) => t.skills).length) *
            100
        )
      : 0;

    // channel mix for this campaign
    const channelCounts: Record<string, number> = {};
    for (const t of pool) channelCounts[t.channel] = (channelCounts[t.channel] ?? 0) + 1;

    return { campaign, total, ready, hired, verRate, topSkills, channelCounts };
  }).filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <>
      <PageHeader
        title="Skills"
        intro="Skill coverage across the talent pool — verification status, campaign fit, and which skills are ready to deploy today."
      />

      {/* ── Overall skill status bar ─────────────────────────────────────── */}
      <div className="mb-8 space-y-3 rounded-lg border border-line bg-surface p-5">
        <StackBar parts={overall} height={16} />
        <Legend parts={overall} />
      </div>

      {/* ── Two-column layout ────────────────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-2">

        {/* ── Left: Skills matrix ────────────────────────────────────────── */}
        <section aria-labelledby="matrix">
          <h2 id="matrix" className="mb-3 text-base font-semibold">Skills matrix</h2>
          <div className="overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full min-w-[480px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Skill</th>
                  <th className="th text-right">Talents</th>
                  <th className="th w-48">Status mix</th>
                  <th className="th text-right">Verified &amp; ready</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {skillRows.map(([name, e]) => (
                  <tr key={name} className="hover:bg-paper">
                    <td className="td font-medium">
                      <Link
                        href={`/talents?q=${encodeURIComponent(name)}`}
                        className="hover:text-brand"
                      >
                        {name}
                      </Link>
                    </td>
                    <td className="td text-right tabular-nums">{e.talents.size}</td>
                    <td className="td">
                      <StackBar
                        height={8}
                        parts={SKILL_STATUSES.map((s) => ({
                          label: s,
                          value: e.counts[s] ?? 0,
                          color: SKILL_COLOR[s].bar,
                        }))}
                      />
                    </td>
                    <td className="td text-right tabular-nums">
                      <span className={e.ready.size > 0 ? "font-medium text-brand" : "text-muted"}>
                        {e.ready.size}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Right: Campaign × Skills ───────────────────────────────────── */}
        <section aria-labelledby="campaign-skills">
          <h2 id="campaign-skills" className="mb-3 text-base font-semibold">
            Skills by campaign
          </h2>
          <div className="space-y-4">
            {campaignData.map(({ campaign, total, ready, hired, verRate, topSkills, channelCounts }) => (
              <div key={campaign} className="rounded-lg border border-line bg-surface p-4">
                {/* Campaign header */}
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/talents?campaign=${encodeURIComponent(campaign)}`}
                      className="font-semibold hover:text-brand"
                    >
                      {campaign}
                    </Link>
                    <p className="text-xs text-muted">
                      {total} talents · {ready} ready · {hired} hired · {verRate}% skills verified
                    </p>
                  </div>
                  {/* Channel badges */}
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(channelCounts)
                      .sort((a, b) => b[1] - a[1])
                      .map(([ch, n]) => (
                        <span
                          key={ch}
                          className="rounded px-2 py-0.5 text-xs font-medium"
                          style={{ background: "#E3ECF3", color: "#2D4E69" }}
                        >
                          {ch} {n}
                        </span>
                      ))}
                  </div>
                </div>

                {/* Top 5 skills for this campaign */}
                <div className="space-y-1.5">
                  {topSkills.map(([skill, { count, verified, readyVerified }]) => (
                    <div key={skill} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 text-xs">
                      <Link
                        href={`/talents?q=${encodeURIComponent(skill)}&campaign=${encodeURIComponent(campaign)}`}
                        className="truncate hover:text-brand"
                        title={skill}
                      >
                        {skill}
                      </Link>
                      <span className="tabular-nums text-muted" title="Talents with this skill">
                        {count}
                      </span>
                      <span
                        className="tabular-nums font-medium"
                        style={{ color: SKILL_COLOR.Verified.bar }}
                        title="Verified"
                      >
                        {verified} ✓
                      </span>
                      <span
                        className="tabular-nums text-muted"
                        title="Verified and ready to hire"
                      >
                        {readyVerified} ready
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <p className="mt-4 text-xs text-muted">
        "Verified &amp; ready" = skill is Verified <em>and</em> the talent is in Ready to Hire status.
        Campaign skills show the top 5 skills by frequency within each campaign pool.
      </p>
    </>
  );
}

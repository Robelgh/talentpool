import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { StatusChip, TierBadge } from "@/components/Chips";
import { getVacancy, getMatchesForVacancy, type MatchBreakdown } from "@/lib/data";
import { fmtDate } from "@/lib/ui";

export default function VacancyDetailPage({ params }: { params: { id: string } }) {
  const vacancy = getVacancy(params.id);
  if (!vacancy) notFound();

  const matches = getMatchesForVacancy(vacancy);
  const ready   = matches.filter((m) => ["Ready to Hire", "Offered"].includes(m.talent.status));
  const others  = matches.filter((m) => !["Ready to Hire", "Offered"].includes(m.talent.status));
  const coverage = vacancy.headcount > 0
    ? (ready.filter((m) => m.score >= 60).length / vacancy.headcount).toFixed(1)
    : "—";

  const PRIORITY_COLOR: Record<string, { bg: string; fg: string }> = {
    Critical: { bg: "#F5DADA", fg: "#8A2A2A" },
    High:     { bg: "#F3E3D3", fg: "#7B4217" },
    Medium:   { bg: "#F6E9CF", fg: "#7A5008" },
    Low:      { bg: "#E8ECEA", fg: "#42524D" },
  };
  const pc = PRIORITY_COLOR[vacancy.priority];

  return (
    <>
      <Link href="/vacancies" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> All vacancies
      </Link>

      <PageHeader
        title={vacancy.position}
        intro={`${vacancy.department} · Grade ${vacancy.grade} · ${vacancy.headcount} seat${vacancy.headcount > 1 ? "s" : ""}`}
        actions={
          <span className="rounded-full px-3 py-1 text-sm font-medium"
            style={{ background: pc.bg, color: pc.fg }}>
            {vacancy.priority} priority
          </span>
        }
      />

      {/* Vacancy meta */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {[
          { label: "Status",         value: vacancy.status },
          { label: "Hiring manager", value: vacancy.hiringManager },
          { label: "Target start",   value: fmtDate(vacancy.targetStartDate) },
          { label: "Budget (USD)",   value: `$${vacancy.budget.toLocaleString()}` },
          { label: "Filled / HC",    value: `${vacancy.filledCount} / ${vacancy.headcount}` },
          { label: "Pool coverage",  value: `${coverage}×` },
        ].map((f) => (
          <div key={f.label} className="rounded-lg border border-line bg-surface px-3 py-2.5">
            <p className="text-xs text-muted">{f.label}</p>
            <p className="mt-0.5 font-semibold text-ink">{f.value}</p>
          </div>
        ))}
      </div>

      {/* Required skills */}
      <section className="mb-6 rounded-lg border border-line bg-surface p-5" aria-labelledby="req">
        <h2 id="req" className="mb-3 text-base font-semibold">Required skills</h2>
        <div className="flex flex-wrap gap-2">
          {vacancy.requirements.map((r) => (
            <span key={r.skill}
              className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
              style={r.isMandatory
                ? { background: "#D5EFE6", color: "#0A5646", borderColor: "#0E8F76" }
                : { background: "#E8ECEA", color: "#42524D", borderColor: "#DCE3E0" }}>
              {r.skill}
              <span className="text-xs opacity-70">{r.minLevel} · w{r.weight}</span>
              {r.isMandatory && <span className="text-xs font-bold">M</span>}
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">
          M = mandatory · w = weight (1–10) · minimum proficiency level shown
        </p>
      </section>

      {/* Match tables */}
      <div className="space-y-6">
        <MatchTable title="Ready to hire" subtitle="Score ≥ 60 and status Ready to Hire or Offered" matches={ready} vacancy={vacancy} highlight />
        <MatchTable title="In pipeline" subtitle="All other statuses — potential with development" matches={others.slice(0, 15)} vacancy={vacancy} highlight={false} />
      </div>
    </>
  );
}

// ── Match table with inline score breakdown ───────────────────────────────────

function MatchTable({
  title, subtitle, matches, vacancy, highlight,
}: {
  title: string;
  subtitle: string;
  matches: ReturnType<typeof getMatchesForVacancy>;
  vacancy: ReturnType<typeof getVacancy>;
  highlight: boolean;
}) {
  if (!matches.length) return null;
  if (!vacancy) return null;

  return (
    <section aria-labelledby={`mt-${title}`}>
      <div className="mb-2">
        <h2 id={`mt-${title}`} className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[800px]">
          <thead className="border-b border-line">
            <tr>
              <th className="th">Talent</th>
              <th className="th">Location</th>
              <th className="th">Status</th>
              <th className="th">Quality</th>
              <th className="th text-right">Match score</th>
              <th className="th">Skill breakdown</th>
              <th className="th">Availability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {matches.map(({ talent, score, breakdown }) => {
              const scoreColor =
                score >= 80 ? "#0E8F76" :
                score >= 60 ? "#7DB236" :
                score >= 40 ? "#E0A82E" : "#CF6B6B";

              return (
                <tr key={talent.id} className={highlight && score >= 60 ? "bg-brand-soft/20 hover:bg-brand-soft/30" : "hover:bg-paper"}>
                  <td className="td">
                    <Link href={`/talents/${talent.id}`} className="font-medium hover:text-brand">
                      {talent.name}
                    </Link>
                    <div className="text-xs text-muted">{talent.title} · {talent.id}</div>
                  </td>
                  <td className="td text-muted">
                    {talent.city}
                    {talent.relocate && <span className="ml-1 text-xs text-brand">↔ relocates</span>}
                  </td>
                  <td className="td"><StatusChip status={talent.status} /></td>
                  <td className="td"><TierBadge tier={talent.tier} score={talent.score} /></td>
                  <td className="td text-right">
                    <span className="text-lg font-bold tabular-nums" style={{ color: scoreColor }}>
                      {score}
                    </span>
                    <span className="text-xs text-muted">/100</span>
                  </td>
                  <td className="td">
                    <BreakdownBadges breakdown={breakdown} />
                  </td>
                  <td className="td text-muted text-sm">{talent.availability}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BreakdownBadges({ breakdown }: { breakdown: MatchBreakdown[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {breakdown.map((b) => {
        const icon =
          b.result === "full"    ? <CheckCircle2 size={11} className="shrink-0" /> :
          b.result === "partial" ? <AlertCircle  size={11} className="shrink-0" /> :
                                   <XCircle      size={11} className="shrink-0" />;
        const color =
          b.result === "full"    ? { bg: "#D5EFE6", fg: "#0A5646" } :
          b.result === "partial" ? { bg: "#F6E9CF", fg: "#7A5008" } :
                                   { bg: "#F5DADA", fg: "#8A2A2A" };
        const tip = b.actual
          ? `${b.skill}: ${b.actual} (${b.skillStatus}) — required ${b.required}`
          : `${b.skill}: not found — required ${b.required}${b.isMandatory ? " (mandatory)" : ""}`;

        return (
          <span
            key={b.skill}
            title={tip}
            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium cursor-default"
            style={{ background: color.bg, color: color.fg }}
          >
            {icon}
            {b.skill.split(" ")[0]}
          </span>
        );
      })}
    </div>
  );
}

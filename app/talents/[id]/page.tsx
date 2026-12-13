import { notFound } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import {
  getTalent,
  getInterviewsForTalent,
  getOffersForTalent,
  getChecksForTalent,
  getOnboardingForTalent,
  getEngagementForTalent,
  VACANCIES,
  TODAY,
} from "@/lib/data";
import { STATUS_COLOR, TIER_COLOR, SKILL_COLOR, fmtDate } from "@/lib/ui";
import { ONBOARDING_CATEGORIES } from "@/lib/types";

export function generateStaticParams() {
  // We use dynamic rendering; this is here for the type contract only
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const talent = getTalent(id);
  return { title: talent ? `${talent.name} | Talent Pool` : "Talent | Talent Pool" };
}

// ── Shared micro-components ───────────────────────────────────────────────────

function Badge({
  label, bg, fg,
}: { label: string; bg: string; fg: string }) {
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ background: bg, color: fg }}
    >
      {label}
    </span>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}

// ── Colour maps ───────────────────────────────────────────────────────────────

const INTERVIEW_OUTCOME_STYLE: Record<string, { bg: string; fg: string }> = {
  "Strong Yes": { bg: "#D5EFE6", fg: "#0A5646" },
  "Yes":        { bg: "#E2EFD5", fg: "#3C5E14" },
  "Maybe":      { bg: "#F6E9CF", fg: "#7A5008" },
  "No":         { bg: "#F5DADA", fg: "#8A2A2A" },
  "No-Show":    { bg: "#F3E3D3", fg: "#7B4217" },
};

const OFFER_STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  Draft:     { bg: "#E8ECEA", fg: "#42524D" },
  Sent:      { bg: "#E3ECF3", fg: "#2D4E69" },
  Accepted:  { bg: "#D5EFE6", fg: "#0A5646" },
  Declined:  { bg: "#F5DADA", fg: "#8A2A2A" },
  Withdrawn: { bg: "#F3E3D3", fg: "#7B4217" },
  Expired:   { bg: "#F6E9CF", fg: "#7A5008" },
};

const CHECK_STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  Pending:     { bg: "#E8ECEA", fg: "#42524D" },
  "In Progress": { bg: "#E3ECF3", fg: "#2D4E69" },
  Passed:      { bg: "#D5EFE6", fg: "#0A5646" },
  Failed:      { bg: "#F5DADA", fg: "#8A2A2A" },
  Waived:      { bg: "#F6E9CF", fg: "#7A5008" },
};

const ENGAGEMENT_TYPE_COLOR: Record<string, string> = {
  Call:          "#2F44C0",
  Email:         "#0E8F76",
  SMS:           "#7DB236",
  Meeting:       "#E0A82E",
  Note:          "#8FB0C9",
  "Status Change": "#9C98D0",
};

const ONBOARDING_CAT_COLOR: Record<string, string> = {
  Documentation: "#2F44C0",
  "IT Setup":    "#0E8F76",
  Training:      "#E0A82E",
  Compliance:    "#CF6B6B",
  Introductions: "#9C98D0",
};

// ─────────────────────────────────────────────────────────────────────────────

export default async function TalentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id }  = await params;
  const talent  = getTalent(id);
  if (!talent) notFound();

  const interviews  = getInterviewsForTalent(id);
  const offers      = getOffersForTalent(id);
  const checks      = getChecksForTalent(id);
  const onboarding  = getOnboardingForTalent(id);
  const engagement  = getEngagementForTalent(id);

  const statusStyle = STATUS_COLOR[talent.status];
  const tierStyle   = TIER_COLOR[talent.tier];

  // Onboarding progress
  const obTotal     = onboarding.length;
  const obDone      = onboarding.filter((t) => !!t.completedOn).length;
  const obPct       = obTotal > 0 ? Math.round((obDone / obTotal) * 100) : 0;

  // Checks summary
  const checksPassed = checks.filter((c) => c.status === "Passed").length;
  const checksFailed = checks.filter((c) => c.status === "Failed").length;
  const checksPending = checks.filter((c) => ["Pending", "In Progress"].includes(c.status)).length;

  return (
    <>
      {/* ── Back breadcrumb ──────────────────────────────────────── */}
      <nav className="mb-4 text-sm text-muted">
        <Link href="/talents" className="hover:text-brand">← Talents</Link>
      </nav>

      {/* ── Hero header ─────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-ink">{talent.name}</h1>
            <Badge label={talent.status} bg={statusStyle.bg} fg={statusStyle.fg} />
            <Badge label={`Tier ${talent.tier}`} bg={tierStyle.bg} fg={tierStyle.fg} />
          </div>
          <p className="mt-1 text-sm text-muted">{talent.title} · {talent.city}, {talent.region}</p>
          <p className="text-xs text-muted">{talent.email} · {talent.phone}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/interviews"
            className="btn btn-secondary text-sm"
          >
            + Schedule interview
          </Link>
        </div>
      </div>

      {/* ── Summary cards row ────────────────────────────────────── */}
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SectionCard title="Profile">
          <div className="space-y-1.5">
            <InfoRow label="Category"     value={talent.category} />
            <InfoRow label="Experience"   value={`${talent.experienceYears} yrs`} />
            <InfoRow label="Education"    value={talent.education} />
            <InfoRow label="Availability" value={talent.availability} />
            <InfoRow label="Work mode"    value={talent.workMode} />
            <InfoRow label="Relocate"     value={talent.relocate ? "Yes" : "No"} />
          </div>
        </SectionCard>

        <SectionCard title="BPO details">
          <div className="space-y-1.5">
            <InfoRow label="Campaign fit"  value={talent.campaignFit} />
            <InfoRow label="Channel"       value={talent.channel} />
            <InfoRow label="Shift pref"    value={talent.shiftPreference} />
            <InfoRow label="Languages"     value={talent.languages.join(", ")} />
            <InfoRow label="Source"        value={talent.source} />
            <InfoRow label="In pool since" value={fmtDate(talent.addedOn)} />
          </div>
        </SectionCard>

        <SectionCard title="Pipeline">
          <div className="space-y-1.5">
            <InfoRow label="Status since"  value={fmtDate(talent.statusSince)} />
            <InfoRow label="Score"         value={talent.score ?? "—"} />
            <InfoRow label="Interviews"    value={interviews.length} />
            <InfoRow label="Offers"        value={offers.length} />
            <InfoRow label="Checks"        value={`${checksPassed} passed · ${checksFailed} failed`} />
          </div>
        </SectionCard>

        {obTotal > 0 ? (
          <SectionCard title="Onboarding">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted">Progress</span>
              <span className="font-medium">{obDone}/{obTotal}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${obPct}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">{obPct}% complete</p>
            <div className="mt-2 space-y-1">
              {onboarding.filter((t) => !t.completedOn).slice(0, 3).map((t) => (
                <p key={t.id} className="truncate text-xs text-muted">▸ {t.title}</p>
              ))}
            </div>
          </SectionCard>
        ) : (
          <SectionCard title="Certifications">
            {talent.certifications.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {talent.certifications.map((c) => (
                  <span key={c} className="rounded bg-paper px-2 py-0.5 text-xs text-muted">{c}</span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No certifications on record.</p>
            )}
          </SectionCard>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">

        {/* ── Skills ───────────────────────────────────────────── */}
        <section aria-labelledby="skills-h">
          <h2 id="skills-h" className="mb-3 text-base font-semibold">Skills</h2>
          <div className="rounded-lg border border-line bg-surface">
            <table className="w-full">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Skill</th>
                  <th className="th">Level</th>
                  <th className="th text-right">Years</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {talent.skills.map((s) => {
                  const sc = SKILL_COLOR[s.status];
                  return (
                    <tr key={s.name} className="hover:bg-paper">
                      <td className="td font-medium">{s.name}</td>
                      <td className="td text-sm text-muted">{s.level}</td>
                      <td className="td text-right tabular-nums text-muted">{s.years}</td>
                      <td className="td">
                        <Badge label={s.status} bg={sc.bg} fg={sc.fg} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Assessments ──────────────────────────────────────── */}
        <section aria-labelledby="assess-h">
          <h2 id="assess-h" className="mb-3 text-base font-semibold">Assessments</h2>
          {talent.assessments.length === 0 ? (
            <p className="text-sm text-muted">No assessments recorded.</p>
          ) : (
            <div className="space-y-2">
              {talent.assessments.map((a, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{a.type}</p>
                    <p className="text-xs text-muted">{fmtDate(a.date)} · {a.assessor}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold tabular-nums text-ink">{a.score}</p>
                    <p className="text-xs text-muted">/ 100</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Interview history ─────────────────────────────────── */}
        <section aria-labelledby="int-h">
          <h2 id="int-h" className="mb-3 text-base font-semibold">
            Interviews ({interviews.length})
          </h2>
          {interviews.length === 0 ? (
            <p className="text-sm text-muted">No interviews on record.</p>
          ) : (
            <div className="space-y-3">
              {interviews.map((iv) => {
                const vacancy = iv.vacancyId ? VACANCIES.find((v) => v.id === iv.vacancyId) : null;
                const avgSc   = iv.scorecard.length
                  ? (iv.scorecard.reduce((s, c) => s + c.score, 0) / iv.scorecard.length).toFixed(1)
                  : null;
                const ostyle  = iv.outcome ? INTERVIEW_OUTCOME_STYLE[iv.outcome] : null;
                return (
                  <div key={iv.id} className="rounded-lg border border-line bg-surface p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{iv.type}</p>
                        <p className="text-xs text-muted">
                          {fmtDate(iv.scheduledAt.slice(0, 10))} · {iv.durationMin} min · {iv.location}
                        </p>
                        <p className="text-xs text-muted">Panel: {iv.interviewers.join(", ")}</p>
                        {vacancy && (
                          <p className="text-xs text-muted">
                            For:{" "}
                            <Link href={`/vacancies/${vacancy.id}`} className="hover:text-brand">
                              {vacancy.position}
                            </Link>
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {ostyle && iv.outcome && (
                          <Badge label={iv.outcome} bg={ostyle.bg} fg={ostyle.fg} />
                        )}
                        {avgSc && (
                          <span className="text-sm font-bold text-ink">{avgSc}<span className="font-normal text-muted">/5</span></span>
                        )}
                      </div>
                    </div>
                    {/* Scorecard breakdown */}
                    {iv.scorecard.length > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {iv.scorecard.map((sc) => (
                          <div key={sc.criterion} className="flex items-center justify-between rounded bg-paper px-2 py-1 text-xs">
                            <span className="truncate text-muted" title={sc.criterion}>{sc.criterion}</span>
                            <span
                              className="ml-2 shrink-0 font-bold"
                              style={{ color: sc.score >= 4 ? "#0E8F76" : sc.score >= 3 ? "#7DB236" : sc.score >= 2 ? "#E0A82E" : "#CF6B6B" }}
                            >
                              {sc.score}/5
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {iv.notes && <p className="mt-2 text-xs text-muted italic">{iv.notes}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Offers ───────────────────────────────────────────── */}
        <section aria-labelledby="offers-h">
          <h2 id="offers-h" className="mb-3 text-base font-semibold">
            Offers ({offers.length})
          </h2>
          {offers.length === 0 ? (
            <p className="text-sm text-muted">No offers on record.</p>
          ) : (
            <div className="space-y-3">
              {offers.map((o) => {
                const vacancy = VACANCIES.find((v) => v.id === o.vacancyId);
                const ostyle  = OFFER_STATUS_STYLE[o.status] ?? { bg: "#E8ECEA", fg: "#42524D" };
                const isLate  = o.status === "Sent" && o.expiryDate < TODAY;
                return (
                  <div key={o.id} className={`rounded-lg border bg-surface p-4 ${isLate ? "border-[#CF6B6B]/40" : "border-line"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">
                          {vacancy ? (
                            <Link href={`/vacancies/${vacancy.id}`} className="hover:text-brand">
                              {vacancy.position}
                            </Link>
                          ) : "Vacancy"}
                        </p>
                        <p className="text-xs text-muted">
                          {o.baseSalary.toLocaleString("en-US")} {o.currency} ·
                          Start: {fmtDate(o.startDate)}
                        </p>
                        {o.sentOn && <p className="text-xs text-muted">Sent: {fmtDate(o.sentOn)}</p>}
                        <p className={`text-xs ${isLate ? "font-medium text-[#CF6B6B]" : "text-muted"}`}>
                          Expires: {fmtDate(o.expiryDate)}
                        </p>
                        {o.declineReason && (
                          <p className="text-xs text-muted">Declined: {o.declineReason}</p>
                        )}
                      </div>
                      <Badge label={o.status} bg={ostyle.bg} fg={ostyle.fg} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Pre-employment checks ────────────────────────────── */}
        <section aria-labelledby="checks-h">
          <h2 id="checks-h" className="mb-3 text-base font-semibold">
            Pre-employment checks ({checks.length})
          </h2>
          {checks.length === 0 ? (
            <p className="text-sm text-muted">No checks ordered yet.</p>
          ) : (
            <div className="rounded-lg border border-line bg-surface">
              <table className="w-full">
                <thead className="border-b border-line">
                  <tr>
                    <th className="th">Type</th>
                    <th className="th">Provider</th>
                    <th className="th">Due</th>
                    <th className="th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {checks.map((c) => {
                    const cs = CHECK_STATUS_STYLE[c.status] ?? { bg: "#E8ECEA", fg: "#42524D" };
                    const overdue = !c.completedOn && c.dueOn < TODAY && c.status !== "Passed";
                    return (
                      <tr key={c.id} className="hover:bg-paper">
                        <td className="td font-medium text-sm">{c.type}</td>
                        <td className="td text-xs text-muted">{c.provider ?? "—"}</td>
                        <td className={`td text-xs tabular-nums ${overdue ? "font-medium text-[#CF6B6B]" : "text-muted"}`}>
                          {fmtDate(c.dueOn)}
                        </td>
                        <td className="td">
                          <Badge label={c.status} bg={cs.bg} fg={cs.fg} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── Onboarding ───────────────────────────────────────── */}
        {obTotal > 0 && (
          <section aria-labelledby="onb-h">
            <h2 id="onb-h" className="mb-3 text-base font-semibold">
              Onboarding — {obPct}% complete ({obDone}/{obTotal})
            </h2>
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-line">
              <div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${obPct}%` }} />
            </div>
            {ONBOARDING_CATEGORIES.map((cat) => {
              const catTasks = onboarding.filter((t) => t.category === cat);
              if (catTasks.length === 0) return null;
              return (
                <div key={cat} className="mb-4">
                  <p className="mb-1.5 flex items-center gap-2 text-xs font-medium uppercase tracking-wide"
                    style={{ color: ONBOARDING_CAT_COLOR[cat] ?? "#42524D" }}>
                    <span className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ background: ONBOARDING_CAT_COLOR[cat] ?? "#42524D" }} />
                    {cat}
                  </p>
                  <div className="space-y-1.5">
                    {catTasks.map((t) => (
                      <div key={t.id} className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2">
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-xs ${
                          t.completedOn
                            ? "bg-brand text-white"
                            : t.dueOn < TODAY
                            ? "border-2 border-[#CF6B6B]"
                            : "border-2 border-line"
                        }`}>
                          {t.completedOn ? "✓" : ""}
                        </span>
                        <span className={`flex-1 text-sm ${t.completedOn ? "text-muted line-through" : "text-ink"}`}>
                          {t.title}
                        </span>
                        <span className="text-xs text-muted whitespace-nowrap">{t.owner}</span>
                        <span className={`text-xs whitespace-nowrap ${
                          !t.completedOn && t.dueOn < TODAY ? "font-medium text-[#CF6B6B]" : "text-muted"
                        }`}>
                          {t.completedOn ? `Done ${fmtDate(t.completedOn)}` : `Due ${fmtDate(t.dueOn)}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ── Engagement log ───────────────────────────────────── */}
        <section aria-labelledby="eng-h" className={obTotal > 0 ? "" : "lg:col-span-2"}>
          <h2 id="eng-h" className="mb-3 text-base font-semibold">
            Engagement log ({engagement.length})
          </h2>
          {engagement.length === 0 ? (
            <p className="text-sm text-muted">No engagement recorded.</p>
          ) : (
            <div className="relative space-y-0 pl-5">
              {/* Vertical line */}
              <div className="absolute left-1.5 top-0 h-full w-px bg-line" />
              {engagement.map((e) => (
                <div key={e.id} className="relative pb-4">
                  {/* Dot */}
                  <span
                    className="absolute -left-[13px] top-1 h-3 w-3 rounded-full border-2 border-surface"
                    style={{ background: ENGAGEMENT_TYPE_COLOR[e.type] ?? "#B7C2BE" }}
                  />
                  <div className="rounded-lg border border-line bg-surface px-3 py-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="text-xs font-medium" style={{ color: ENGAGEMENT_TYPE_COLOR[e.type] }}>
                        {e.type}
                      </span>
                      <span className="text-xs text-muted tabular-nums">{fmtDate(e.date)} · {e.by}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-ink">{e.summary}</p>
                    {e.outcome && <p className="text-xs text-muted">→ {e.outcome}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Pipeline history ─────────────────────────────────── */}
        <section aria-labelledby="hist-h" className="lg:col-span-2">
          <h2 id="hist-h" className="mb-3 text-base font-semibold">Pipeline history</h2>
          <div className="overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full min-w-[500px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th">Stage</th>
                  <th className="th">Date</th>
                  <th className="th">By</th>
                  <th className="th">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...talent.history].reverse().map((h, i) => {
                  const sc = STATUS_COLOR[h.to];
                  return (
                    <tr key={i} className="hover:bg-paper">
                      <td className="td">
                        <Badge label={h.to} bg={sc.bg} fg={sc.fg} />
                      </td>
                      <td className="td text-sm tabular-nums text-muted whitespace-nowrap">
                        {fmtDate(h.date)}
                      </td>
                      <td className="td text-sm text-muted">{h.by}</td>
                      <td className="td text-xs text-muted">{h.reason ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </>
  );
}

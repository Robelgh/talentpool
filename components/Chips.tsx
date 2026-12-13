import { SkillStatus, Status, Tier } from "@/lib/types";
import { SKILL_COLOR, STATUS_COLOR, TIER_COLOR } from "@/lib/ui";

export function StatusChip({ status }: { status: Status }) {
  const c = STATUS_COLOR[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ background: c.bg, color: c.fg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.bar }} />
      {status}
    </span>
  );
}

export function SkillStatusChip({ status }: { status: SkillStatus }) {
  const c = SKILL_COLOR[status];
  return (
    <span
      className="inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium"
      style={{ background: c.bg, color: c.fg }}
    >
      {status}
    </span>
  );
}

export function TierBadge({ tier, score }: { tier: Tier; score: number | null }) {
  const c = TIER_COLOR[tier];
  if (tier === "Unrated")
    return <span className="text-xs text-muted">Not assessed</span>;
  return (
    <span className="inline-flex items-center gap-2" title={`${c.label} (${score})`}>
      <span
        className="grid h-6 w-6 place-items-center rounded text-xs font-semibold"
        style={{ background: c.bg, color: c.fg }}
      >
        {tier}
      </span>
      <span className="text-sm tabular-nums">{score}</span>
    </span>
  );
}

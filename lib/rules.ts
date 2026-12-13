import { Status, Talent, Tier } from "./types";

export const READY_THRESHOLD = 70;
export const FLOW: Status[] = ["Sourced", "Screened", "Assessed", "Ready to Hire", "Offered", "Hired"];

export function tierOf(score: number | null): Tier {
  if (score === null) return "Unrated";
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 50) return "C";
  return "D";
}

export interface MoveCheck {
  ok: boolean;
  error?: string;
  needsReason?: boolean;
}

/** Status rules from the SRS (section 3.1 and FR-3.x). */
export function checkMove(t: Talent, to: Status): MoveCheck {
  if (t.status === to) return { ok: false, error: "Already in this status." };
  if (to === "On Hold" || to === "Rejected") return { ok: true, needsReason: true };

  const target = FLOW.indexOf(to);
  const from = FLOW.indexOf(t.status);

  if (from === -1) {
    if (target > 2) return { ok: false, error: "Re-open to Screened or Assessed first." };
    return { ok: true, needsReason: true };
  }
  if (target < from) return { ok: true, needsReason: true };
  if (target > from + 1) return { ok: false, error: "Move one stage at a time." };

  if (to === "Ready to Hire") {
    if (t.score === null || t.score < READY_THRESHOLD)
      return { ok: false, error: `Quality score must be ${READY_THRESHOLD} or higher.` };
    if (!t.skills.some((s) => s.status === "Verified"))
      return { ok: false, error: "At least one skill must be verified." };
    if (t.availability === "Not available")
      return { ok: false, error: "Talent is marked not available." };
  }
  return { ok: true };
}

import { SkillStatus, Status, Tier } from "./types";

export const STATUS_COLOR: Record<Status, { bg: string; fg: string; bar: string }> = {
  Sourced: { bg: "#E8ECEA", fg: "#42524D", bar: "#B7C2BE" },
  Screened: { bg: "#E3ECF3", fg: "#2D4E69", bar: "#8FB0C9" },
  Assessed: { bg: "#E7E6F3", fg: "#43408A", bar: "#9C98D0" },
  "Ready to Hire": { bg: "#D5EFE6", fg: "#0A5646", bar: "#0E8F76" },
  Offered: { bg: "#F6E9CF", fg: "#7A5008", bar: "#E0A82E" },
  Hired: { bg: "#DDE3F7", fg: "#25358F", bar: "#2F44C0" },
  "On Hold": { bg: "#F3E3D3", fg: "#7B4217", bar: "#D98B4C" },
  Rejected: { bg: "#F5DADA", fg: "#8A2A2A", bar: "#CF6B6B" },
};

export const TIER_COLOR: Record<Tier, { bg: string; fg: string; bar: string; label: string }> = {
  A: { bg: "#D5EFE6", fg: "#0A5646", bar: "#0E8F76", label: "Excellent" },
  B: { bg: "#E2EFD5", fg: "#3C5E14", bar: "#7DB236", label: "Good" },
  C: { bg: "#F6E9CF", fg: "#7A5008", bar: "#E0A82E", label: "Average" },
  D: { bg: "#F5DADA", fg: "#8A2A2A", bar: "#CF6B6B", label: "Below standard" },
  Unrated: { bg: "#E8ECEA", fg: "#42524D", bar: "#C5CECA", label: "Not assessed" },
};

export const SKILL_COLOR: Record<SkillStatus, { bg: string; fg: string; bar: string }> = {
  Verified: { bg: "#D5EFE6", fg: "#0A5646", bar: "#0E8F76" },
  "Partially Verified": { bg: "#E2EFD5", fg: "#3C5E14", bar: "#9CC45B" },
  "Under Verification": { bg: "#E3ECF3", fg: "#2D4E69", bar: "#8FB0C9" },
  Claimed: { bg: "#E8ECEA", fg: "#42524D", bar: "#C5CECA" },
  Expired: { bg: "#F6E9CF", fg: "#7A5008", bar: "#E0A82E" },
  Failed: { bg: "#F5DADA", fg: "#8A2A2A", bar: "#CF6B6B" },
};

export function fmtDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

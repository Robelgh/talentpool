export const STATUSES = [
  "Sourced",
  "Screened",
  "Assessed",
  "Ready to Hire",
  "Offered",
  "Hired",
  "On Hold",
  "Rejected",
] as const;
export type Status = (typeof STATUSES)[number];

export type Tier = "A" | "B" | "C" | "D" | "Unrated";

export const SKILL_STATUSES = [
  "Verified",
  "Partially Verified",
  "Under Verification",
  "Claimed",
  "Expired",
  "Failed",
] as const;
export type SkillStatus = (typeof SKILL_STATUSES)[number];

export type Level = "Beginner" | "Intermediate" | "Advanced" | "Expert";

export const AVAILABILITY = [
  "Immediate",
  "Within 2 weeks",
  "Within 1 month",
  "More than 1 month",
  "Not available",
] as const;
export type Availability = (typeof AVAILABILITY)[number];

// ── BPO-specific constants ────────────────────────────────────────────────────

export const CHANNELS = ["Voice", "Chat", "Email", "Blended"] as const;
export type Channel = (typeof CHANNELS)[number];

export const SHIFT_PREFS = ["Day", "Night", "Flexible"] as const;
export type ShiftPref = (typeof SHIFT_PREFS)[number];

export const CAMPAIGN_TYPES = [
  "Customer Support",
  "Technical Support",
  "Back Office",
  "Sales & Retention",
  "Finance & Accounting BPO",
  "HR Services",
  "Healthcare Support",
  "IT Managed Services",
] as const;
export type CampaignType = (typeof CAMPAIGN_TYPES)[number];

// ── Vacancy types ─────────────────────────────────────────────────────────────

export const VACANCY_PRIORITIES = ["Critical", "High", "Medium", "Low"] as const;
export type VacancyPriority = (typeof VACANCY_PRIORITIES)[number];

export const VACANCY_STATUSES = ["Open", "On Hold", "Filled", "Cancelled"] as const;
export type VacancyStatus = (typeof VACANCY_STATUSES)[number];

export interface VacancyRequirement {
  skill: string;
  minLevel: Level;
  isMandatory: boolean;
  weight: number; // 0–10, used in match score
}

export interface Vacancy {
  id: string;
  position: string;
  department: string;
  grade: string;
  headcount: number;
  priority: VacancyPriority;
  targetStartDate: string;
  budget: number;
  status: VacancyStatus;
  hiringManager: string;
  requirements: VacancyRequirement[];
  preferredCity?: string;
  campaignType?: CampaignType;
  createdOn: string;
  filledCount: number; // how many already hired against this vacancy
}

// ─────────────────────────────────────────────────────────────────────────────

export interface TalentSkill {
  name: string;
  level: Level;
  years: number;
  status: SkillStatus;
  verifiedBy?: string;
}

export interface Assessment {
  type: "Test" | "Interview" | "Reference" | "Practical";
  date: string;
  assessor: string;
  score: number;
}

export interface HistoryEntry {
  from: Status | null;
  to: Status;
  date: string;
  by: string;
  reason?: string;
}

export interface Talent {
  id: string;
  name: string;
  title: string;
  category: string;
  subCategory: string;
  city: string;
  region: string;
  country: string;
  status: Status;
  statusSince: string;
  score: number | null;
  tier: Tier;
  availability: Availability;
  experienceYears: number;
  education: string;
  source: string;
  relocate: boolean;
  workMode: "Onsite" | "Remote" | "Hybrid";
  email: string;
  phone: string;
  addedOn: string;
  // ── BPO-specific ──────────────────────────────────────────────
  languages: string[];
  campaignFit: CampaignType;
  channel: Channel;
  shiftPreference: ShiftPref;
  certifications: string[];
  cluster: string;
  // ─────────────────────────────────────────────────────────────
  skills: TalentSkill[];
  assessments: Assessment[];
  history: HistoryEntry[];
  position?: string;
  department?: string;
  hireDate?: string;
}

// ── Release 2 types ───────────────────────────────────────────────────────────

export const INTERVIEW_TYPES = ["Phone Screen", "Panel", "Technical", "HR", "Final"] as const;
export type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const INTERVIEW_STATUSES = ["Scheduled", "Completed", "No-Show", "Cancelled", "Rescheduled"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export const INTERVIEW_OUTCOMES = ["Strong Yes", "Yes", "Maybe", "No", "No-Show"] as const;
export type InterviewOutcome = (typeof INTERVIEW_OUTCOMES)[number];

export interface InterviewScorecard {
  criterion:  string;
  score:      number; // 1–5
  comment:    string;
}

export interface Interview {
  id:          string;
  talentId:    string;
  vacancyId?:  string;
  type:        InterviewType;
  status:      InterviewStatus;
  scheduledAt: string; // ISO datetime
  durationMin: number;
  interviewers: string[];
  location:    "Video" | "Phone" | "On-site";
  outcome?:    InterviewOutcome;
  scorecard:   InterviewScorecard[];
  notes?:      string;
  createdOn:   string;
}

// ── Offer ─────────────────────────────────────────────────────────────────────

export const OFFER_STATUSES = ["Draft", "Sent", "Accepted", "Declined", "Withdrawn", "Expired"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export interface Offer {
  id:            string;
  talentId:      string;
  vacancyId:     string;
  status:        OfferStatus;
  baseSalary:    number;
  currency:      string;
  startDate:     string;
  expiryDate:    string;
  sentOn?:       string;
  respondedOn?:  string;
  declineReason?: string;
  notes?:        string;
  createdOn:     string;
}

// ── Pre-employment check ──────────────────────────────────────────────────────

export const CHECK_TYPES = [
  "Background Check",
  "Reference Check",
  "Drug Test",
  "Education Verification",
  "Employment Verification",
  "NBI Clearance",
] as const;
export type CheckType = (typeof CHECK_TYPES)[number];

export const CHECK_STATUSES = ["Pending", "In Progress", "Passed", "Failed", "Waived"] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export interface PreEmploymentCheck {
  id:         string;
  talentId:   string;
  type:       CheckType;
  status:     CheckStatus;
  orderedOn:  string;
  dueOn:      string;
  completedOn?: string;
  provider?:  string;
  notes?:     string;
}

// ── Onboarding task ───────────────────────────────────────────────────────────

export const ONBOARDING_CATEGORIES = [
  "Documentation",
  "IT Setup",
  "Training",
  "Compliance",
  "Introductions",
] as const;
export type OnboardingCategory = (typeof ONBOARDING_CATEGORIES)[number];

export interface OnboardingTask {
  id:          string;
  talentId:    string;
  title:       string;
  category:    OnboardingCategory;
  dueOn:       string;
  completedOn?: string;
  owner:       string;
  notes?:      string;
}

// ── Engagement log ────────────────────────────────────────────────────────────

export const ENGAGEMENT_TYPES = [
  "Call",
  "Email",
  "SMS",
  "Meeting",
  "Note",
  "Status Change",
] as const;
export type EngagementType = (typeof ENGAGEMENT_TYPES)[number];

export interface EngagementEntry {
  id:        string;
  talentId:  string;
  type:      EngagementType;
  date:      string;
  by:        string;
  summary:   string;
  outcome?:  string;
}

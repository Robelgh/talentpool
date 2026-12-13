import {
  Assessment,
  Availability,
  CampaignType,
  Channel,
  HistoryEntry,
  Level,
  ShiftPref,
  SkillStatus,
  Status,
  Talent,
  TalentSkill,
  Vacancy,
  VacancyPriority,
  VacancyStatus,
} from "./types";
import { FLOW, tierOf } from "./rules";

/** Fixed reporting date for consistent workforce snapshots. */
export const TODAY = "2026-12-13";

// ── Deterministic RNG ─────────────────────────────────────────────────────────
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(2026);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rand() * a.length)];
const between = (lo: number, hi: number) => Math.round(lo + rand() * (hi - lo));
function weighted<T>(items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  return items[items.length - 1][0];
}
function daysAgo(n: number) {
  const d = new Date(TODAY + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// ── Job categories (BPO-native) ───────────────────────────────────────────────
export const CATEGORIES: Record<
  string,
  { subs: string[]; titles: string[]; skills: string[]; dept: string }
> = {
  "Customer Service": {
    subs: ["Inbound Support", "Customer Success", "Help Desk", "Multilingual Support"],
    titles: ["Customer Service Advisor", "Customer Success Associate", "Senior Support Agent", "Help Desk Specialist"],
    skills: ["Active Listening", "CRM", "Complaint Resolution", "Call Quality", "Email Support", "Omnichannel Service"],
    dept: "Customer Operations",
  },
  "Technical Support": {
    subs: ["Tier 1", "Tier 2", "Network Support", "Application Support"],
    titles: ["Technical Support Agent", "Tier 2 Support Analyst", "Network Support Analyst", "Application Support Specialist"],
    skills: ["Troubleshooting", "Ticketing Systems", "DNS", "SaaS Support", "Remote Diagnostics", "Incident Escalation"],
    dept: "Technical Operations",
  },
  "Sales and Retention": {
    subs: ["Inside Sales", "Upselling", "Renewals", "Lead Qualification"],
    titles: ["Sales Development Representative", "Retention Agent", "Inside Sales Specialist", "Renewals Executive"],
    skills: ["B2C Sales", "Lead Qualification", "Objection Handling", "CRM", "Upselling", "Revenue Conversion"],
    dept: "Revenue Operations",
  },
  "Collections": {
    subs: ["Accounts Receivable", "First Party", "Third Party", "Hardship Support"],
    titles: ["Collections Agent", "Recovery Specialist", "Accounts Receivable Analyst", "Collections Team Lead"],
    skills: ["Debt Recovery", "Payment Negotiation", "Compliance", "Account Reconciliation", "Collections Dialer", "PCI Awareness"],
    dept: "Financial Operations",
  },
  "Back Office": {
    subs: ["Data Processing", "Claims", "Document Review", "Transaction Processing"],
    titles: ["Back Office Processor", "Claims Processor", "Data Quality Analyst", "Document Review Specialist"],
    skills: ["Data Entry", "Quality Assurance", "Document Indexing", "SOP Adherence", "Exception Handling", "Excel"],
    dept: "Processing Operations",
  },
  "Trust and Safety": {
    subs: ["Content Review", "Fraud Monitoring", "Identity Verification", "Policy Enforcement"],
    titles: ["Content Reviewer", "Fraud Analyst", "Identity Verification Agent", "Trust and Safety Analyst"],
    skills: ["Content Moderation", "Fraud Detection", "Policy Interpretation", "Risk Assessment", "Case Management", "Escalation Management"],
    dept: "Risk Operations",
  },
  "Quality and Training": {
    subs: ["Quality Assurance", "Training", "Workforce Management", "Knowledge Management"],
    titles: ["Quality Analyst", "Trainer", "Workforce Analyst", "Knowledge Base Manager"],
    skills: ["Call Calibration", "Training Delivery", "WFM Forecasting", "Root Cause Analysis", "Scorecards", "Coaching"],
    dept: "Quality Operations",
  },
  "Team Leadership": {
    subs: ["Frontline Leadership", "Operations Management", "Campaign Management"],
    titles: ["Team Lead", "Operations Supervisor", "Campaign Manager", "Operations Manager"],
    skills: ["People Leadership", "Performance Management", "SLA Management", "Capacity Planning", "Client Reporting", "Escalation Handling"],
    dept: "Campaign Operations",
  },
};

// ── Geography ─────────────────────────────────────────────────────────────────
const PLACES = [
  { city: "Addis Ababa", region: "Addis Ababa", w: 38 },
  { city: "Adama",       region: "Oromia",      w: 10 },
  { city: "Bahir Dar",   region: "Amhara",      w:  9 },
  { city: "Hawassa",     region: "Sidama",      w:  8 },
  { city: "Mekelle",     region: "Tigray",      w:  7 },
  { city: "Dire Dawa",   region: "Dire Dawa",   w:  6 },
  { city: "Gondar",      region: "Amhara",      w:  5 },
  { city: "Jimma",       region: "Oromia",      w:  5 },
];

// ── Name pools ────────────────────────────────────────────────────────────────
const FIRST = ["Abel","Selam","Meron","Dawit","Hana","Yonas","Tigist","Biniam","Liya","Kalkidan","Henok","Mahlet","Samuel","Eden","Natnael","Rahel","Fikru","Bethel","Amanuel","Saron","Robel","Helen","Teddy","Marta","Surafel","Aster","Kidus","Betty","Eyob","Ruth"];
const LAST  = ["Tesfaye","Alemu","Bekele","Girma","Haile","Mulugeta","Desta","Kebede","Wolde","Abebe","Assefa","Gebru","Tadesse","Negash","Yilma","Berhane","Mekonnen","Worku","Lemma","Taye"];
const ASSESSORS  = ["Almaz Kassa","Dagim Fikre","Rediet Amare","Yared Mengistu","Senait Ayele"];
const RECRUITERS = ["Rediet Amare","Dagim Fikre","Hirut Zewdu"];
const SOURCES    = ["External applicant","Referral","Former employee","University","Agency","Diaspora"];
const LEVELS: Level[] = ["Beginner","Intermediate","Advanced","Expert"];

// ── BPO lookup tables ─────────────────────────────────────────────────────────

/** Campaign type most relevant to each job category */
const CATEGORY_CAMPAIGN: Record<string, CampaignType[]> = {
  "Customer Service":    ["Customer Support", "Back Office"],
  "Technical Support":   ["Technical Support", "IT Managed Services"],
  "Sales and Retention": ["Sales & Retention", "Customer Support"],
  "Collections":         ["Finance & Accounting BPO", "Back Office"],
  "Back Office":         ["Back Office", "Finance & Accounting BPO"],
  "Trust and Safety":    ["Back Office", "IT Managed Services"],
  "Quality and Training":["Back Office", "Customer Support"],
  "Team Leadership":     ["Customer Support", "Back Office"],
};

/** Most appropriate channels per campaign */
const CAMPAIGN_CHANNEL: Record<CampaignType, Channel[]> = {
  "Customer Support":         ["Voice", "Chat", "Blended"],
  "Technical Support":        ["Voice", "Chat", "Email"],
  "Back Office":              ["Email", "Blended"],
  "Sales & Retention":        ["Voice", "Blended"],
  "Finance & Accounting BPO": ["Email", "Blended"],
  "HR Services":              ["Email", "Chat", "Blended"],
  "Healthcare Support":       ["Voice", "Email", "Blended"],
  "IT Managed Services":      ["Voice", "Chat", "Email"],
};

/** Certifications by category */
const CATEGORY_CERTS: Record<string, string[]> = {
  "Customer Service":    ["CX Practitioner", "HDI Support Center Analyst", "COPC Registered Coordinator"],
  "Technical Support":   ["ITIL v4 Foundation", "CompTIA A+", "Cisco CyberOps Associate", "HDI Desktop Support Technician"],
  "Sales and Retention": ["Salesforce Sales Cloud", "HubSpot Sales Software", "CPCM"],
  "Collections":         ["PCI DSS Awareness", "FDCPA Compliance", "Account Reconciliation Badge"],
  "Back Office":         ["Six Sigma Yellow Belt", "Lean Operations", "CIPS Level 3"],
  "Trust and Safety":    ["CAMS (AML)", "Certified Fraud Examiner (CFE)", "ISO 27001 Awareness"],
  "Quality and Training":["COPC CX Standard", "Six Sigma Green Belt", "ATD CPTD", "WFM Analyst Badge"],
  "Team Leadership":     ["PMP", "PRINCE2 Foundation", "Agile Scrum Master", "Six Sigma Black Belt"],
};

/** Language combinations realistic for Ethiopia's BPO market */
const LANGUAGE_POOLS: string[][] = [
  ["English", "Amharic"],
  ["English", "Amharic"],
  ["English", "Amharic"],
  ["English", "Amharic"],
  ["English", "Amharic", "Afaan Oromo"],
  ["English", "Amharic", "Tigrinya"],
  ["English", "Amharic", "Somali"],
  ["English", "Amharic", "French"],
  ["English", "Amharic", "Arabic"],
  ["English", "Amharic", "French", "Arabic"],
];

// ─────────────────────────────────────────────────────────────────────────────

export const TALENT_CLUSTERS = [
  "Digitalization",
  "Development",
  "Fee Collection",
  "Customer Operations",
  "Data Processing",
  "Technical Support",
  "Quality Assurance",
  "Talent Leadership",
] as const;

const STATUS_WEIGHTS: [Status, number][] = [
  ["Sourced",       8],
  ["Screened",      9],
  ["Assessed",      9],
  ["Ready to Hire", 13],
  ["Offered",       5],
  ["Hired",         12],
  ["On Hold",       4],
  ["Rejected",      5],
];

function skillStatusFor(status: Status): SkillStatus {
  switch (status) {
    case "Sourced":
    case "Screened":
      return weighted<SkillStatus>([["Claimed", 88], ["Under Verification", 12]]);
    case "Assessed":
    case "On Hold":
      return weighted<SkillStatus>([["Under Verification", 30], ["Verified", 32], ["Claimed", 20], ["Partially Verified", 12], ["Failed", 6]]);
    case "Rejected":
      return weighted<SkillStatus>([["Failed", 25], ["Claimed", 30], ["Verified", 25], ["Partially Verified", 20]]);
    default:
      return weighted<SkillStatus>([["Verified", 70], ["Partially Verified", 12], ["Under Verification", 8], ["Expired", 6], ["Claimed", 4]]);
  }
}

function buildHistory(status: Status, since: string): HistoryEntry[] {
  let path: Status[];
  if (status === "On Hold" || status === "Rejected") path = ["Sourced", "Screened", "Assessed", status];
  else path = FLOW.slice(0, FLOW.indexOf(status) + 1);

  const entries: HistoryEntry[] = [];
  let date = since;
  for (let i = path.length - 1; i >= 0; i--) {
    entries.unshift({
      from: i === 0 ? null : path[i - 1],
      to: path[i],
      date,
      by: pick(RECRUITERS),
      reason:
        path[i] === "On Hold"   ? "Talent asked to pause until next quarter" :
        path[i] === "Rejected"  ? "Did not meet technical bar" : undefined,
    });
    date = new Date(
      new Date(date + "T00:00:00Z").getTime() - between(3, 14) * 86400000
    ).toISOString().slice(0, 10);
  }
  return entries;
}

function makeTalent(i: number): Talent {
  let status = weighted(STATUS_WEIGHTS);
  let cluster: string;

  if (i <= 25) {
    cluster = "Digitalization";
    status = "Hired";
  } else if (i <= 40) {
    cluster = "Development";
    status = "Hired";
  } else if (i <= 50) {
    cluster = "Fee Collection";
    status = "Hired";
  } else if (i <= 180) {
    cluster = TALENT_CLUSTERS[(i - 51) % 5 + 3];
    status = i % 3 === 0 ? "Ready to Hire" : i % 3 === 1 ? "Screened" : "Assessed";
  } else if (i <= 300) {
    cluster = TALENT_CLUSTERS[(i - 181) % 5 + 3];
    status = i % 4 === 0 ? "On Hold" : i % 4 === 1 ? "Offered" : i % 4 === 2 ? "Hired" : "Ready to Hire";
  } else {
    cluster = TALENT_CLUSTERS[(i - 301) % TALENT_CLUSTERS.length];
  }
  const category = pick(Object.keys(CATEGORIES));
  const cat      = CATEGORIES[category];
  const place    = weighted(PLACES.map((p) => [p, p.w] as [(typeof PLACES)[number], number]));
  const first    = pick(FIRST);
  const last     = pick(LAST);

  let score: number | null = null;
  if (status === "Assessed")                                               score = between(45, 90);
  else if (status === "On Hold")                                           score = between(55, 90);
  else if (status === "Rejected")                                          score = between(30, 65);
  else if (["Ready to Hire", "Offered", "Hired"].includes(status))        score = between(70, 96);

  const statusSince = daysAgo(
    status === "Hired"         ? between(5, 150) :
    status === "Ready to Hire" ? between(2,  60) : between(1, 90)
  );
  const history = buildHistory(status, statusSince);

  const skillNames = [...cat.skills].sort(() => rand() - 0.5).slice(0, between(4, 6));
  const skills: TalentSkill[] = skillNames.map((name) => {
    const st = skillStatusFor(status);
    return {
      name,
      level: pick(LEVELS),
      years: between(1, 12),
      status: st,
      verifiedBy: st === "Verified" || st === "Partially Verified" ? pick(ASSESSORS) : undefined,
    };
  });
  if (["Ready to Hire", "Offered", "Hired"].includes(status)) {
    skills[0].status    = "Verified";
    skills[0].verifiedBy = pick(ASSESSORS);
  }

  const assessments: Assessment[] =
    score === null ? [] :
    (["Test", "Interview", "Reference"] as const).map((type, k) => ({
      type,
      assessor: pick(ASSESSORS),
      date: daysAgo(between(10, 80) + k),
      score: Math.max(20, Math.min(100, score! + between(-8, 8))),
    }));

  const titleIdx    = Math.floor(rand() * cat.titles.length);
  let availability: Availability;
  if (status === "Ready to Hire") {
    availability = weighted<Availability>([["Immediate", 45], ["Within 2 weeks", 40], ["Within 1 month", 15]]);
  } else if (status === "Hired" || status === "Offered") {
    availability = weighted<Availability>([["Within 2 weeks", 50], ["Within 1 month", 50]]);
  } else {
    availability = weighted<Availability>([["Immediate", 20], ["Within 2 weeks", 20], ["Within 1 month", 30], ["More than 1 month", 20], ["Not available", 10]]);
  }

  // ── BPO-specific fields ────────────────────────────────────────────────────
  const campaignOptions = CATEGORY_CAMPAIGN[category] ?? ["Back Office", "Customer Support"];
  const campaignFit     = pick(campaignOptions as CampaignType[]);
  const channelOptions  = CAMPAIGN_CHANNEL[campaignFit];
  const channel         = pick(channelOptions) as Channel;
  const shiftPreference = weighted<ShiftPref>([["Day", 50], ["Night", 28], ["Flexible", 22]]);
  const languages       = pick(LANGUAGE_POOLS);
  const certPool        = CATEGORY_CERTS[category] ?? [];
  const certifications  = rand() > 0.52
    ? [...certPool].sort(() => rand() - 0.5).slice(0, between(1, 2))
    : [];
  // ──────────────────────────────────────────────────────────────────────────

  return {
    id:             `TLN-${String(1000 + i)}`,
    name:           `${first} ${last}`,
    title:          cat.titles[titleIdx],
    category,
    subCategory:    cat.subs[Math.min(titleIdx, cat.subs.length - 1)],
    city:           place.city,
    region:         place.region,
    country:        "Ethiopia",
    status,
    statusSince,
    score,
    tier:           tierOf(score),
    availability,
    experienceYears: between(1, 16),
    education:      weighted([["Diploma", 15], ["BSc", 55], ["MSc", 27], ["PhD", 3]]),
    source:         pick(SOURCES),
    relocate:       rand() > 0.55,
    workMode:       pick(["Onsite", "Hybrid", "Remote"] as const),
    email:          `${first}.${last}@mail.example`.toLowerCase(),
    phone:          `+251 9${between(10, 99)} ${between(100, 999)} ${between(100, 999)}`,
    addedOn:        history[0].date,
    languages,
    campaignFit,
    channel,
    shiftPreference,
    certifications,
    cluster,
    skills,
    assessments,
    history,
    position:       status === "Hired" || status === "Offered" ? cat.titles[titleIdx] : undefined,
    department:     status === "Hired" || status === "Offered" ? cat.dept              : undefined,
    hireDate:       status === "Hired"                         ? statusSince           : undefined,
  };
}

export const TALENTS: Talent[] = Array.from({ length: 1240 }, (_, i) => makeTalent(i + 1));

export const getTalent      = (id: string) => TALENTS.find((t) => t.id === id);
export const CITIES         = PLACES.map((p) => p.city);
export const CATEGORY_NAMES = Object.keys(CATEGORIES);

/** Geographic centre coordinates for each BPO talent-pool city. */
export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  "Addis Ababa": { lat: 9.0054,  lng: 38.7636 },
  "Adama":       { lat: 8.5400,  lng: 39.2700 },
  "Bahir Dar":   { lat: 11.5936, lng: 37.3906 },
  "Hawassa":     { lat: 7.0504,  lng: 38.4955 },
  "Mekelle":     { lat: 13.4967, lng: 39.4769 },
  "Dire Dawa":   { lat: 9.5931,  lng: 41.8661 },
  "Gondar":      { lat: 12.6030, lng: 37.4521 },
  "Jimma":       { lat: 7.6667,  lng: 36.8333 },
};

// ── Vacancy mock data (FR-E1.1) ───────────────────────────────────────────────

const HIRING_MANAGERS = [
  "Almaz Kassa", "Dagim Fikre", "Senait Ayele", "Yared Mengistu", "Hirut Zewdu",
];

const LEVEL_RANK: Record<Level, number> = {
  Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4,
};

const VACANCY_TEMPLATES: Array<{
  position: string;
  department: string;
  grade: string;
  skills: Vacancy["requirements"];
  campaignType: CampaignType;
}> = [
  {
    position: "Senior Customer Service Advisor",
    department: "Customer Operations",
    grade: "G3",
    campaignType: "Customer Support",
    skills: [
      { skill: "Active Listening",     minLevel: "Advanced",     isMandatory: true,  weight: 9 },
      { skill: "CRM",                  minLevel: "Intermediate", isMandatory: true,  weight: 8 },
      { skill: "Complaint Resolution", minLevel: "Advanced",     isMandatory: false, weight: 7 },
      { skill: "Call Quality",         minLevel: "Intermediate", isMandatory: false, weight: 6 },
    ],
  },
  {
    position: "Tier 2 Technical Support Analyst",
    department: "Technical Operations",
    grade: "G4",
    campaignType: "Technical Support",
    skills: [
      { skill: "Troubleshooting",    minLevel: "Advanced",     isMandatory: true,  weight: 10 },
      { skill: "Ticketing Systems",  minLevel: "Intermediate", isMandatory: true,  weight: 8  },
      { skill: "SaaS Support",       minLevel: "Intermediate", isMandatory: false, weight: 7  },
      { skill: "Remote Diagnostics", minLevel: "Intermediate", isMandatory: false, weight: 6  },
    ],
  },
  {
    position: "Sales Development Representative",
    department: "Revenue Operations",
    grade: "G2",
    campaignType: "Sales & Retention",
    skills: [
      { skill: "B2C Sales",          minLevel: "Intermediate", isMandatory: true,  weight: 10 },
      { skill: "Lead Qualification", minLevel: "Intermediate", isMandatory: true,  weight: 8  },
      { skill: "CRM",                minLevel: "Beginner",     isMandatory: false, weight: 6  },
      { skill: "Objection Handling", minLevel: "Intermediate", isMandatory: false, weight: 7  },
    ],
  },
  {
    position: "Collections Team Lead",
    department: "Financial Operations",
    grade: "G4",
    campaignType: "Finance & Accounting BPO",
    skills: [
      { skill: "Debt Recovery",       minLevel: "Expert",       isMandatory: true,  weight: 10 },
      { skill: "Payment Negotiation", minLevel: "Advanced",     isMandatory: true,  weight: 9  },
      { skill: "Compliance",          minLevel: "Intermediate", isMandatory: true,  weight: 8  },
      { skill: "PCI Awareness",       minLevel: "Beginner",     isMandatory: false, weight: 5  },
    ],
  },
  {
    position: "Back Office Processor",
    department: "Processing Operations",
    grade: "G2",
    campaignType: "Back Office",
    skills: [
      { skill: "Data Entry",        minLevel: "Intermediate", isMandatory: true,  weight: 9 },
      { skill: "Quality Assurance", minLevel: "Beginner",     isMandatory: false, weight: 7 },
      { skill: "Excel",             minLevel: "Intermediate", isMandatory: true,  weight: 8 },
      { skill: "SOP Adherence",     minLevel: "Intermediate", isMandatory: false, weight: 6 },
    ],
  },
  {
    position: "Trust & Safety Analyst",
    department: "Risk Operations",
    grade: "G3",
    campaignType: "IT Managed Services",
    skills: [
      { skill: "Content Moderation", minLevel: "Advanced",     isMandatory: true,  weight: 10 },
      { skill: "Fraud Detection",    minLevel: "Intermediate", isMandatory: true,  weight: 9  },
      { skill: "Risk Assessment",    minLevel: "Intermediate", isMandatory: false, weight: 7  },
      { skill: "Case Management",    minLevel: "Beginner",     isMandatory: false, weight: 5  },
    ],
  },
  {
    position: "Quality Analyst",
    department: "Quality Operations",
    grade: "G3",
    campaignType: "Customer Support",
    skills: [
      { skill: "Call Calibration",    minLevel: "Advanced",     isMandatory: true,  weight: 10 },
      { skill: "Root Cause Analysis", minLevel: "Intermediate", isMandatory: true,  weight: 8  },
      { skill: "Scorecards",          minLevel: "Intermediate", isMandatory: false, weight: 7  },
      { skill: "Coaching",            minLevel: "Beginner",     isMandatory: false, weight: 5  },
    ],
  },
  {
    position: "Operations Manager",
    department: "Campaign Operations",
    grade: "G5",
    campaignType: "Customer Support",
    skills: [
      { skill: "People Leadership", minLevel: "Expert",       isMandatory: true,  weight: 10 },
      { skill: "SLA Management",    minLevel: "Advanced",     isMandatory: true,  weight: 9  },
      { skill: "Capacity Planning", minLevel: "Advanced",     isMandatory: false, weight: 7  },
      { skill: "Client Reporting",  minLevel: "Intermediate", isMandatory: false, weight: 6  },
    ],
  },
];

function makeVacancy(i: number, tpl: (typeof VACANCY_TEMPLATES)[number]): Vacancy {
  const rv    = rng(i * 97 + 31);
  const hc    = Math.max(1, Math.round(1 + rv() * 4));
  const filled = Math.min(hc, Math.round(rv() * hc * 0.6));
  const pArr: VacancyPriority[] = ["Critical", "High", "High", "Medium", "Medium", "Low"];
  const priority = pArr[Math.floor(rv() * pArr.length)];
  const status: VacancyStatus = filled >= hc ? "Filled" : "Open";

  const target  = new Date(TODAY + "T00:00:00Z");
  target.setUTCDate(target.getUTCDate() + Math.round(rv() * 90 + 14));

  const created = new Date(TODAY + "T00:00:00Z");
  created.setUTCDate(created.getUTCDate() - Math.round(rv() * 30 + 5));

  const mgr = HIRING_MANAGERS[Math.floor(rv() * HIRING_MANAGERS.length)];
  const city = rv() > 0.5 ? PLACES[Math.floor(rv() * PLACES.length)].city : undefined;

  return {
    id:              `VAC-${String(100 + i)}`,
    position:        tpl.position,
    department:      tpl.department,
    grade:           tpl.grade,
    headcount:       hc,
    priority,
    targetStartDate: target.toISOString().slice(0, 10),
    budget:          Math.round((2000 + rv() * 8000) / 100) * 100,
    status,
    hiringManager:   mgr,
    requirements:    tpl.skills,
    campaignType:    tpl.campaignType,
    preferredCity:   city,
    createdOn:       created.toISOString().slice(0, 10),
    filledCount:     filled,
  };
}

export const VACANCIES: Vacancy[] = VACANCY_TEMPLATES.map((tpl, i) => makeVacancy(i, tpl));
export const getVacancy = (id: string) => VACANCIES.find((v) => v.id === id);

// ── Match score engine (FR-E2.1 / FR-E2.2) ───────────────────────────────────

export interface MatchBreakdown {
  skill:       string;
  required:    Level;
  actual:      Level | null;
  skillStatus: string | null;
  isMandatory: boolean;
  weight:      number;
  result:      "full" | "partial" | "missing";
  points:      number;
  maxPoints:   number;
}

export interface TalentMatch {
  talent:           Talent;
  score:            number; // 0–100
  breakdown:        MatchBreakdown[];
  missingMandatory: boolean;
}

export function scoreTalentForVacancy(talent: Talent, vacancy: Vacancy): TalentMatch {
  const isReady = ["Ready to Hire", "Offered"].includes(talent.status);
  let totalPoints   = 0;
  let totalMax      = 0;
  let missingMandatory = false;

  const statusMult: Record<string, number> = {
    Verified: 1.0, "Partially Verified": 0.8,
    "Under Verification": 0.6, Claimed: 0.5, Expired: 0.3, Failed: 0.1,
  };

  const breakdown: MatchBreakdown[] = vacancy.requirements.map((req) => {
    const ts       = talent.skills.find((s) => s.name.toLowerCase() === req.skill.toLowerCase());
    const maxPts   = req.weight * 10;
    totalMax      += maxPts;

    if (!ts) {
      if (req.isMandatory) missingMandatory = true;
      return { skill: req.skill, required: req.minLevel, actual: null, skillStatus: null,
               isMandatory: req.isMandatory, weight: req.weight,
               result: "missing", points: 0, maxPoints: maxPts };
    }

    const mult        = statusMult[ts.status] ?? 0.5;
    const meetsLevel  = LEVEL_RANK[ts.level] >= LEVEL_RANK[req.minLevel];
    let points: number;
    let result: "full" | "partial" | "missing";

    if (meetsLevel && mult >= 0.8)       { points = maxPts * mult;              result = "full";    }
    else if (meetsLevel || mult >= 0.5)  { points = maxPts * Math.min(mult, 0.75); result = "partial"; }
    else                                 { points = maxPts * 0.1;               result = "partial"; }

    totalPoints += points;
    return { skill: req.skill, required: req.minLevel, actual: ts.level,
             skillStatus: ts.status, isMandatory: req.isMandatory, weight: req.weight,
             result, points: Math.round(points), maxPoints: maxPts };
  });

  const availBonus: Record<string, number> = {
    "Immediate": 5, "Within 2 weeks": 4,
    "Within 1 month": 2, "More than 1 month": 1, "Not available": 0,
  };
  const avail    = availBonus[talent.availability] ?? 0;
  const statusBn = isReady ? 5 : 0;
  const locBn    = vacancy.preferredCity
    ? talent.city === vacancy.preferredCity ? 5 : talent.relocate ? 2 : 0
    : 3;

  const raw   = totalMax > 0 ? (totalPoints / totalMax) * 85 + avail + statusBn + locBn : 0;
  const score = Math.max(0, Math.min(100, Math.round(raw)));

  return { talent, score, breakdown, missingMandatory };
}

export function getMatchesForVacancy(vacancy: Vacancy): TalentMatch[] {
  return TALENTS
    .filter((t) => !["Rejected", "On Hold"].includes(t.status))
    .map((t)  => scoreTalentForVacancy(t, vacancy))
    .filter((m) => !m.missingMandatory || m.score >= 40)
    .sort((a, b) => b.score - a.score);
}

// ── Release 2 imports ─────────────────────────────────────────────────────────
import {
  Interview, InterviewType, InterviewStatus, InterviewOutcome,
  Offer, OfferStatus,
  PreEmploymentCheck, CheckType, CheckStatus,
  OnboardingTask, OnboardingCategory,
  EngagementEntry, EngagementType,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers shared with mock-data generation
// ─────────────────────────────────────────────────────────────────────────────

function daysFromToday(n: number) {   // future
  const d = new Date(TODAY + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isoDateTime(dateIso: string, hour: number, minute = 0) {
  return `${dateIso}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`;
}

// ── Interviews ────────────────────────────────────────────────────────────────

const SCORECARD_CRITERIA = [
  "Communication Skills",
  "Technical Knowledge",
  "Problem Solving",
  "Culture Fit",
  "BPO Domain Experience",
];

function makeScorecard(rand2: () => number, outcome?: InterviewOutcome) {
  const base = outcome === "Strong Yes" ? 4
    : outcome === "Yes"    ? 3
    : outcome === "Maybe"  ? 2.5
    : outcome === "No"     ? 1.5
    : 2;
  return SCORECARD_CRITERIA.map((criterion) => ({
    criterion,
    score:   Math.max(1, Math.min(5, Math.round(base + (rand2() * 2 - 1)))),
    comment: "",
  }));
}

const INTERVIEW_TYPE_LIST: InterviewType[]   = ["Phone Screen", "Panel", "Technical", "HR", "Final"];
const INTERVIEW_STATUS_LIST: InterviewStatus[] = ["Scheduled", "Completed", "No-Show", "Cancelled", "Rescheduled"];
const INTERVIEW_OUTCOME_LIST: InterviewOutcome[] = ["Strong Yes", "Yes", "Maybe", "No"];
const INTERVIEW_LOCATIONS = ["Video", "Phone", "On-site"] as const;
const INTERVIEW_PANELS = [
  ["Almaz Kassa"],
  ["Dagim Fikre", "Senait Ayele"],
  ["Yared Mengistu"],
  ["Rediet Amare", "Hirut Zewdu"],
  ["Almaz Kassa", "Dagim Fikre", "Yared Mengistu"],
];

export const INTERVIEWS: Interview[] = (() => {
  // Pick talents that are Assessed, Ready to Hire, Offered, or Hired
  const eligible = TALENTS.filter((t) =>
    ["Assessed", "Ready to Hire", "Offered", "Hired"].includes(t.status)
  );
  const list: Interview[] = [];
  let seq = 1;

  eligible.forEach((talent, ti) => {
    const r2 = rng(ti * 137 + 7);
    const vacMatch = VACANCIES.find((v) => v.status === "Open");

    const isHired   = talent.status === "Hired";
    const isOffered = talent.status === "Offered";
    const numRounds = isHired ? 3 : isOffered ? 2 : r2() > 0.5 ? 2 : 1;

    for (let round = 0; round < numRounds; round++) {
      const isLast   = round === numRounds - 1;
      const daysBack = between(5, 60) + round * 7;
      const intType  = INTERVIEW_TYPE_LIST[Math.min(round, INTERVIEW_TYPE_LIST.length - 1)];

      let status: InterviewStatus;
      let outcome: InterviewOutcome | undefined;
      if (isHired || isOffered) {
        status  = "Completed";
        outcome = isLast
          ? (isHired ? "Strong Yes" : "Yes")
          : INTERVIEW_OUTCOME_LIST[Math.floor(r2() * 2)]; // Strong Yes or Yes for earlier rounds
      } else {
        status  = r2() > 0.15 ? "Completed" : "Rescheduled";
        outcome = status === "Completed"
          ? INTERVIEW_OUTCOME_LIST[Math.floor(r2() * INTERVIEW_OUTCOME_LIST.length)]
          : undefined;
      }

      const scheduledDate = daysAgo(daysBack);
      list.push({
        id:           `INT-${String(1000 + seq++).padStart(4, "0")}`,
        talentId:     talent.id,
        vacancyId:    vacMatch?.id,
        type:         intType,
        status,
        scheduledAt:  isoDateTime(scheduledDate, 9 + round * 2),
        durationMin:  intType === "Panel" ? 60 : 45,
        interviewers: INTERVIEW_PANELS[Math.floor(r2() * INTERVIEW_PANELS.length)],
        location:     INTERVIEW_LOCATIONS[Math.floor(r2() * INTERVIEW_LOCATIONS.length)],
        outcome,
        scorecard:    status === "Completed" ? makeScorecard(r2, outcome) : [],
        notes:        status === "Completed" && outcome
          ? `Round ${round + 1} completed. Overall: ${outcome}.`
          : undefined,
        createdOn:    daysAgo(daysBack + 3),
      });
    }

    // Add 1-2 upcoming scheduled interviews for Assessed talents
    if (talent.status === "Assessed" && r2() > 0.4) {
      const futureDays = between(2, 14);
      list.push({
        id:           `INT-${String(1000 + seq++).padStart(4, "0")}`,
        talentId:     talent.id,
        vacancyId:    vacMatch?.id,
        type:         "Phone Screen",
        status:       "Scheduled",
        scheduledAt:  isoDateTime(daysFromToday(futureDays), 10),
        durationMin:  30,
        interviewers: INTERVIEW_PANELS[0],
        location:     "Video",
        scorecard:    [],
        createdOn:    daysAgo(2),
      });
    }
  });

  return list;
})();

export const getInterviewsForTalent = (talentId: string) =>
  INTERVIEWS.filter((i) => i.talentId === talentId);

export const getUpcomingInterviews = () =>
  INTERVIEWS
    .filter((i) => i.status === "Scheduled" && i.scheduledAt >= TODAY + "T00:00:00Z")
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

// ── Offers ────────────────────────────────────────────────────────────────────

const SALARY_BANDS: Record<string, [number, number]> = {
  G2: [18000, 28000],
  G3: [26000, 40000],
  G4: [38000, 60000],
  G5: [55000, 90000],
};

export const OFFERS: Offer[] = (() => {
  const list: Offer[] = [];
  let seq = 1;

  const offeredTalents = TALENTS.filter((t) => t.status === "Offered" || t.status === "Hired");

  offeredTalents.forEach((talent, ti) => {
    const r2  = rng(ti * 211 + 13);
    const vac = VACANCIES.find((v) =>
      v.status !== "Cancelled" &&
      talent.category.toLowerCase().includes(v.position.split(" ").slice(-2).join(" ").toLowerCase().slice(0, 4))
    ) ?? VACANCIES[ti % VACANCIES.length];

    const grade = vac.grade ?? "G3";
    const [lo, hi] = SALARY_BANDS[grade] ?? [20000, 40000];
    const salary  = Math.round((lo + r2() * (hi - lo)) / 500) * 500;

    const sentDays = between(5, 30);
    const sentOn   = daysAgo(sentDays);
    const expiry   = daysFromToday(14 - sentDays); // some already expired

    let status: OfferStatus;
    let respondedOn: string | undefined;
    let declineReason: string | undefined;

    if (talent.status === "Hired") {
      status      = "Accepted";
      respondedOn = daysAgo(between(1, sentDays - 1));
    } else {
      // Offered talent — mix of Sent / Accepted / Declined
      const roll = r2();
      if      (roll < 0.55) { status = "Sent"; }
      else if (roll < 0.80) { status = "Accepted"; respondedOn = daysAgo(between(1, 5)); }
      else                  {
        status        = "Declined";
        respondedOn   = daysAgo(between(1, 5));
        declineReason = ["Competing offer", "Salary below expectation", "Role mismatch", "Personal reasons"][
          Math.floor(r2() * 4)
        ];
      }
    }

    list.push({
      id:            `OFR-${String(1000 + seq++).padStart(4, "0")}`,
      talentId:      talent.id,
      vacancyId:     vac.id,
      status,
      baseSalary:    salary,
      currency:      "ETB",
      startDate:     daysFromToday(between(14, 45)),
      expiryDate:    expiry,
      sentOn,
      respondedOn,
      declineReason,
      notes:         `Offer issued for ${vac.position} (${grade}).`,
      createdOn:     daysAgo(sentDays + 2),
    });
  });

  return list;
})();

export const getOffersForTalent = (talentId: string) =>
  OFFERS.filter((o) => o.talentId === talentId);

// ── Pre-employment checks ─────────────────────────────────────────────────────

const CHECK_TEMPLATES: Array<{ type: CheckType; provider: string; durationDays: number }> = [
  { type: "Background Check",       provider: "SafeHire Ethiopia",  durationDays: 7  },
  { type: "NBI Clearance",          provider: "Ethiopian NBI",       durationDays: 10 },
  { type: "Education Verification", provider: "MoE Registry",        durationDays: 5  },
  { type: "Reference Check",        provider: "Internal HR",         durationDays: 3  },
  { type: "Employment Verification", provider: "Prev Employer",      durationDays: 4  },
  { type: "Drug Test",              provider: "MedCheck Labs",       durationDays: 2  },
];

export const PRE_EMPLOYMENT_CHECKS: PreEmploymentCheck[] = (() => {
  const list: PreEmploymentCheck[] = [];
  let seq = 1;

  const inPipeline = TALENTS.filter((t) =>
    ["Ready to Hire", "Offered", "Hired"].includes(t.status)
  );

  inPipeline.forEach((talent, ti) => {
    const r2  = rng(ti * 173 + 19);
    // Pick 2-4 checks per talent
    const count = 2 + Math.floor(r2() * 3);
    const chosen = [...CHECK_TEMPLATES].sort(() => r2() - 0.5).slice(0, count);

    chosen.forEach((tpl) => {
      const orderedDaysAgo  = between(5, 25);
      const orderedOn       = daysAgo(orderedDaysAgo);
      const dueOn           = daysAgo(orderedDaysAgo - tpl.durationDays);

      let status: CheckStatus;
      let completedOn: string | undefined;
      const roll = r2();

      if (talent.status === "Hired") {
        status      = roll < 0.1 ? "Failed" : "Passed";
        completedOn = daysAgo(between(1, orderedDaysAgo - 1));
      } else if (talent.status === "Offered") {
        if      (roll < 0.5)  { status = "In Progress"; }
        else if (roll < 0.85) { status = "Passed"; completedOn = daysAgo(between(1, 5)); }
        else                  { status = "Pending"; }
      } else {
        status = "Pending";
      }

      list.push({
        id:          `CHK-${String(1000 + seq++).padStart(4, "0")}`,
        talentId:    talent.id,
        type:        tpl.type,
        status,
        orderedOn,
        dueOn,
        completedOn,
        provider:    tpl.provider,
        notes:       status === "Failed" ? "Did not meet threshold — escalated to HR." : undefined,
      });
    });
  });

  return list;
})();

export const getChecksForTalent = (talentId: string) =>
  PRE_EMPLOYMENT_CHECKS.filter((c) => c.talentId === talentId);

// ── Onboarding tasks ──────────────────────────────────────────────────────────

const ONBOARDING_TEMPLATES: Array<{
  title: string;
  category: OnboardingCategory;
  daysFromHire: number;
  owner: string;
}> = [
  { title: "Complete employment contract",        category: "Documentation",   daysFromHire: 1,  owner: "HR Operations" },
  { title: "Submit government ID copies",         category: "Documentation",   daysFromHire: 1,  owner: "HR Operations" },
  { title: "Provision laptop & accessories",      category: "IT Setup",        daysFromHire: 1,  owner: "IT Support"    },
  { title: "Create system accounts (CRM, email)", category: "IT Setup",        daysFromHire: 2,  owner: "IT Support"    },
  { title: "BPO new-hire orientation (Day 1)",    category: "Training",        daysFromHire: 1,  owner: "L&D Team"      },
  { title: "Product / campaign training",         category: "Training",        daysFromHire: 5,  owner: "L&D Team"      },
  { title: "Data privacy & PDPA compliance",      category: "Compliance",      daysFromHire: 3,  owner: "Compliance"    },
  { title: "PCI-DSS awareness module",            category: "Compliance",      daysFromHire: 4,  owner: "Compliance"    },
  { title: "Meet the team introduction",          category: "Introductions",   daysFromHire: 2,  owner: "Team Lead"     },
  { title: "30-day check-in with manager",        category: "Introductions",   daysFromHire: 30, owner: "Team Lead"     },
];

export const ONBOARDING_TASKS: OnboardingTask[] = (() => {
  const list: OnboardingTask[] = [];
  let seq = 1;

  const hiredTalents = TALENTS.filter((t) => t.status === "Hired");

  hiredTalents.forEach((talent, ti) => {
    const r2      = rng(ti * 89 + 41);
    const hireDate = talent.hireDate ?? daysAgo(between(5, 30));

    ONBOARDING_TEMPLATES.forEach((tpl) => {
      const dueOn  = (() => {
        const d = new Date(hireDate + "T00:00:00Z");
        d.setUTCDate(d.getUTCDate() + tpl.daysFromHire);
        return d.toISOString().slice(0, 10);
      })();

      let completedOn: string | undefined;
      // Items due in the past are mostly completed
      if (dueOn <= TODAY) {
        completedOn = r2() > 0.1 ? dueOn : undefined;
      }

      list.push({
        id:          `ONB-${String(1000 + seq++).padStart(4, "0")}`,
        talentId:    talent.id,
        title:       tpl.title,
        category:    tpl.category,
        dueOn,
        completedOn,
        owner:       tpl.owner,
      });
    });
  });

  return list;
})();

export const getOnboardingForTalent = (talentId: string) =>
  ONBOARDING_TASKS.filter((t) => t.talentId === talentId);

// ── Engagement log ────────────────────────────────────────────────────────────

const ENGAGEMENT_TEMPLATES: Array<{
  type: EngagementType;
  summaries: string[];
  outcomes: string[];
}> = [
  {
    type: "Call",
    summaries: [
      "Initial outreach call — introduced the opportunity.",
      "Follow-up call to discuss interview feedback.",
      "Availability check ahead of offer.",
    ],
    outcomes: ["Interested, proceeding", "Requested more time", "Confirmed availability"],
  },
  {
    type: "Email",
    summaries: [
      "Sent vacancy JD and company profile.",
      "Sent interview confirmation with details.",
      "Sent offer letter via email.",
    ],
    outcomes: ["Acknowledged", "No reply yet", "Replied positively"],
  },
  {
    type: "Note",
    summaries: [
      "Talent prefers night shift for personal reasons.",
      "Strong communication skills noted by panel.",
      "Background check delayed — awaiting NBI.",
    ],
    outcomes: [],
  },
  {
    type: "Status Change",
    summaries: [
      "Moved to Screened after initial review.",
      "Advanced to Assessed following phone screen.",
      "Marked Ready to Hire after panel pass.",
    ],
    outcomes: [],
  },
  {
    type: "Meeting",
    summaries: [
      "In-person site visit at Addis Ababa HQ.",
      "Panel debrief meeting with hiring team.",
    ],
    outcomes: ["Positive impression", "Discussed compensation"],
  },
];

export const ENGAGEMENT_LOG: EngagementEntry[] = (() => {
  const list: EngagementEntry[] = [];
  let seq = 1;

  TALENTS.forEach((talent, ti) => {
    const r2    = rng(ti * 53 + 61);
    const count = between(2, 6);

    for (let k = 0; k < count; k++) {
      const tpl     = ENGAGEMENT_TEMPLATES[Math.floor(r2() * ENGAGEMENT_TEMPLATES.length)];
      const summary = tpl.summaries[Math.floor(r2() * tpl.summaries.length)];
      const outcome = tpl.outcomes.length
        ? tpl.outcomes[Math.floor(r2() * tpl.outcomes.length)]
        : undefined;

      list.push({
        id:       `ENG-${String(1000 + seq++).padStart(4, "0")}`,
        talentId: talent.id,
        type:     tpl.type,
        date:     daysAgo(between(1, 90)),
        by:       pick(RECRUITERS),
        summary,
        outcome,
      });
    }
  });

  // Sort descending by date per talent (global sort by date desc)
  return list.sort((a, b) => b.date.localeCompare(a.date));
})();

export const getEngagementForTalent = (talentId: string) =>
  ENGAGEMENT_LOG.filter((e) => e.talentId === talentId)
    .sort((a, b) => b.date.localeCompare(a.date));

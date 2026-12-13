"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { Download, Search, ChevronDown } from "lucide-react";
import Pagination from "@/components/Pagination";
import { usePagination } from "@/hooks/usePagination";
import {
  AVAILABILITY,
  CAMPAIGN_TYPES,
  CHANNELS,
  SHIFT_PREFS,
  SKILL_STATUSES,
  STATUSES,
  Status,
  Talent,
  Tier,
} from "@/lib/types";
import { TALENT_CLUSTERS, VACANCIES } from "@/lib/data";
import { StatusChip, TierBadge } from "./Chips";
import { StackBar } from "./StackBar";
import { SKILL_COLOR, STATUS_COLOR, fmtDate } from "@/lib/ui";

interface Props {
  talents: Talent[];
  categories: string[];
  cities: string[];
  initial: { status?: string; category?: string; city?: string; q?: string };
}

const SORTS = {
  quality: "Quality ↓",
  newest:  "Recently added",
  name:    "Name A–Z",
} as const;

// Stages user can bulk-move talent to
const MOVE_STAGES: Status[] = ["Screened", "Assessed", "Ready to Hire", "On Hold", "Rejected"];

export default function TalentExplorer({ talents, categories, cities, initial }: Props) {
  // ── Filter state ──────────────────────────────────────────────────────────
  const [q,            setQ]            = useState(initial.q ?? "");
  const [statuses,     setStatuses]     = useState<Status[]>(
    initial.status && (STATUSES as readonly string[]).includes(initial.status)
      ? [initial.status as Status] : []
  );
  const [category,     setCategory]     = useState(initial.category ?? "");
  const [city,         setCity]         = useState(initial.city ?? "");
  const [tier,         setTier]         = useState("");
  const [skillStatus,  setSkillStatus]  = useState("");
  const [availability, setAvailability] = useState("");
  const [campaign,     setCampaign]     = useState("");
  const [channel,      setChannel]      = useState("");
  const [shift,        setShift]        = useState("");
  const [language,     setLanguage]     = useState("");
  const [cluster,      setCluster]      = useState("");
  const [sort,         setSort]         = useState<keyof typeof SORTS>("quality");

  // ── Bulk-action state ─────────────────────────────────────────────────────
  const [selected,     setSelected]     = useState<Set<string>>(new Set());
  const [bulkStage,    setBulkStage]    = useState<Status | "">("");
  const [bulkVacancy,  setBulkVacancy]  = useState("");
  const [bulkMsg,      setBulkMsg]      = useState("");

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    talents.forEach((t) => t.languages.forEach((l) => set.add(l)));
    return [...set].sort();
  }, [talents]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    talents.forEach((t) => (m[t.status] = (m[t.status] ?? 0) + 1));
    return m;
  }, [talents]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = talents.filter((t) => {
      if (statuses.length && !statuses.includes(t.status))             return false;
      if (category    && t.category !== category)                      return false;
      if (city        && t.city !== city)                              return false;
      if (tier        && t.tier !== (tier as Tier))                    return false;
      if (availability && t.availability !== availability)             return false;
      if (skillStatus && !t.skills.some((s) => s.status === skillStatus)) return false;
      if (campaign    && t.campaignFit !== campaign)                   return false;
      if (channel     && t.channel !== channel)                        return false;
      if (shift       && t.shiftPreference !== shift)                  return false;
      if (language    && !t.languages.includes(language))             return false;
      if (cluster     && t.cluster !== cluster)                        return false;
      if (needle) {
        const hay = [
          t.name, t.id, t.title, t.email,
          t.category, t.subCategory, t.cluster,
          t.campaignFit, t.channel, t.shiftPreference,
          ...t.languages,
          ...t.skills.map((s) => s.name),
          ...t.certifications,
        ].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    out.sort((a, b) => {
      if (sort === "quality") return (b.score ?? -1) - (a.score ?? -1);
      if (sort === "newest")  return b.addedOn.localeCompare(a.addedOn);
      return a.name.localeCompare(b.name);
    });
    return out;
  }, [talents, q, statuses, category, city, tier, availability, skillStatus, campaign, channel, shift, language, cluster, sort]);

  // ── Pagination ────────────────────────────────────────────────────────────
  const pag = usePagination(rows.length, 20);
  useEffect(() => { pag.reset(); }, [rows.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageRows = pag.slice(rows);

  // ── Filter helpers ────────────────────────────────────────────────────────
  const toggle = (s: Status) =>
    setStatuses((cur) => cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);

  const hasFilters = q || statuses.length || category || city || tier ||
                     availability || skillStatus || campaign || channel || shift || language || cluster;

  function reset() {
    setQ(""); setStatuses([]); setCategory(""); setCity("");
    setTier(""); setAvailability(""); setSkillStatus("");
    setCampaign(""); setChannel(""); setShift(""); setLanguage(""); setCluster("");
  }

  // ── Selection helpers ─────────────────────────────────────────────────────
  const visibleIds  = pageRows.map((r) => r.id);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const someSelected = visibleIds.some((id) => selected.has(id));

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setBulkMsg("");
  }

  function toggleAll() {
    if (allSelected) {
      setSelected((prev) => {
        const next = new Set(prev);
        visibleIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        visibleIds.forEach((id) => next.add(id));
        return next;
      });
    }
    setBulkMsg("");
  }

  function clearSelection() {
    setSelected(new Set());
    setBulkStage("");
    setBulkVacancy("");
    setBulkMsg("");
  }

  // ── Bulk: move stage ──────────────────────────────────────────────────────
  function applyMoveStage() {
    if (!bulkStage) return;
    setBulkMsg(`${selected.size} talent${selected.size !== 1 ? "s" : ""} moved to "${bulkStage}".`);
    clearSelection();
  }

  // ── Bulk: assign to vacancy ───────────────────────────────────────────────
  function applyAssignVacancy() {
    if (!bulkVacancy) return;
    const vac = VACANCIES.find((v) => v.id === bulkVacancy);
    setBulkMsg(`${selected.size} talent${selected.size !== 1 ? "s" : ""} shortlisted for "${vac?.position ?? bulkVacancy}".`);
    clearSelection();
  }

  // ── Export (all filtered OR selected) ────────────────────────────────────
  function exportCsv(mode: "filtered" | "selected") {
    const data = mode === "selected"
      ? rows.filter((r) => selected.has(r.id))
      : rows;

    const head = [
      "ID","Name","Title","Category","Sub-category",
      "Cluster","Campaign","Channel","Shift","Languages","Certifications",
      "City","Region","Status","Score","Tier","Availability",
      "Work mode","Relocate","Experience (yrs)",
      "Verified skills","Total skills","Added",
    ];
    const lines = data.map((t) =>
      [
        t.id, t.name, t.title, t.category, t.subCategory,
        t.cluster, t.campaignFit, t.channel, t.shiftPreference,
        t.languages.join(" / "), t.certifications.join(" / "),
        t.city, t.region, t.status, t.score ?? "",
        t.tier, t.availability, t.workMode,
        t.relocate ? "Yes" : "No", t.experienceYears,
        t.skills.filter((s) => s.status === "Verified").length, t.skills.length,
        t.addedOn,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `talents-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const selectedCount = selected.size;
  const openVacancies = VACANCIES.filter((v) => v.status === "Open");

  return (
    <div>
      {/* ── Status pills ─────────────────────────────────────────────────── */}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {STATUSES.map((s) => {
          const on = statuses.includes(s);
          const c  = STATUS_COLOR[s];
          return (
            <button
              key={s} type="button" aria-pressed={on}
              onClick={() => toggle(s)}
              className="rounded-full border px-3 py-1 text-sm transition-colors"
              style={
                on
                  ? { background: c.bg, color: c.fg, borderColor: c.bar }
                  : { background: "#fff", color: "#5B6B66", borderColor: "#DCE3E0" }
              }
            >
              {s} <span className="tabular-nums">{counts[s] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* ── Filter bar ───────────────────────────────────────────────────── */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative sm:col-span-2">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="field pl-9"
            placeholder="Name, ID, skill, campaign, certification…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>

        <Select label="Category"     value={category}     onChange={setCategory}     options={categories}           all="All categories" />
        <Select label="City"         value={city}         onChange={setCity}         options={cities}               all="All cities" />
        <Select label="Cluster"      value={cluster}      onChange={setCluster}      options={[...TALENT_CLUSTERS]} all="All clusters" />
        <Select label="Campaign"     value={campaign}     onChange={setCampaign}     options={[...CAMPAIGN_TYPES]}  all="All campaigns" />
        <Select label="Channel"      value={channel}      onChange={setChannel}      options={[...CHANNELS]}        all="Any channel" />
        <Select label="Shift"        value={shift}        onChange={setShift}        options={[...SHIFT_PREFS]}     all="Any shift" />
        <Select label="Language"     value={language}     onChange={setLanguage}     options={allLanguages}         all="Any language" />
        <Select label="Quality tier" value={tier}         onChange={setTier}         options={["A","B","C","D","Unrated"]} all="Any quality" />
        <Select label="Skill status" value={skillStatus}  onChange={setSkillStatus}  options={[...SKILL_STATUSES]}  all="Any skill status" />
        <Select label="Availability" value={availability} onChange={setAvailability} options={[...AVAILABILITY]}    all="Any availability" />

        <label>
          <span className="sr-only">Sort</span>
          <select className="field" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2 sm:col-span-2 lg:justify-end">
          {hasFilters && (
            <button type="button" className="btn btn-quiet" onClick={reset}>
              Clear filters
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={() => exportCsv("filtered")} disabled={!rows.length}>
            <Download size={16} /> Export {rows.length}
          </button>
        </div>
      </div>

      {/* ── Bulk action bar (shown when rows are selected) ───────────────── */}
      {selectedCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-brand/30 bg-brand-soft px-4 py-3">
          <span className="text-sm font-medium text-brand-dark">
            {selectedCount} talent{selectedCount !== 1 ? "s" : ""} selected
          </span>

          {/* Move stage */}
          <div className="flex items-center gap-1.5">
            <select
              className="field py-1 text-sm"
              value={bulkStage}
              onChange={(e) => setBulkStage(e.target.value as Status | "")}
            >
              <option value="">Move to stage…</option>
              {MOVE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button
              type="button"
              className="btn btn-secondary py-1 text-sm"
              onClick={applyMoveStage}
              disabled={!bulkStage}
            >
              Apply
            </button>
          </div>

          {/* Assign to vacancy */}
          {openVacancies.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                className="field py-1 text-sm"
                value={bulkVacancy}
                onChange={(e) => setBulkVacancy(e.target.value)}
              >
                <option value="">Assign to vacancy…</option>
                {openVacancies.map((v) => (
                  <option key={v.id} value={v.id}>{v.position}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary py-1 text-sm"
                onClick={applyAssignVacancy}
                disabled={!bulkVacancy}
              >
                Shortlist
              </button>
            </div>
          )}

          {/* Export selected */}
          <button
            type="button"
            className="btn btn-quiet py-1 text-sm"
            onClick={() => exportCsv("selected")}
          >
            <Download size={14} /> Export selected
          </button>

          <button type="button" className="ml-auto text-xs text-muted hover:text-ink" onClick={clearSelection}>
            ✕ Clear
          </button>
        </div>
      )}

      {/* Bulk-action feedback message */}
      {bulkMsg && (
        <div className="mb-3 rounded-lg border border-[#0E8F76]/30 bg-[#D5EFE6] px-4 py-2 text-sm text-[#0A5646]">
          {bulkMsg}
        </div>
      )}

      <p className="mb-2 text-sm text-muted" aria-live="polite">
        Showing {rows.length} of {talents.length} talents
        {selectedCount > 0 && <span className="ml-2 font-medium text-brand">· {selectedCount} selected</span>}
      </p>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[1120px] table-fixed">
          <colgroup>
            <col className="w-10" />
            <col className="w-[170px]" />
            <col className="w-[180px]" />
            <col className="w-[155px]" />
            <col className="w-[145px]" />
            <col className="w-[125px]" />
            <col className="w-[100px]" />
            <col className="w-[145px]" />
            <col className="w-[140px]" />
          </colgroup>
          <thead className="border-b border-line">
            <tr>
              {/* Select-all checkbox */}
              <th className="th w-10">
                <input
                  type="checkbox"
                  aria-label="Select all visible"
                  checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
                  onChange={toggleAll}
                  className="rounded border-line"
                />
              </th>
              <th className="th">Talent</th>
              <th className="th">Cluster · Campaign</th>
              <th className="th">Shift · Languages</th>
              <th className="th">Location</th>
              <th className="th">Status</th>
              <th className="th">Quality</th>
              <th className="th">Skills verified</th>
              <th className="th">Availability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {pageRows.map((t) => {
              const verified  = t.skills.filter((s) => s.status === "Verified").length;
              const isChecked = selected.has(t.id);
              return (
                <tr
                  key={t.id}
                  className={`h-16 hover:bg-paper ${isChecked ? "bg-brand-soft/40" : ""}`}
                >
                  <td className="td w-10">
                    <input
                      type="checkbox"
                      aria-label={`Select ${t.name}`}
                      checked={isChecked}
                      onChange={() => toggleRow(t.id)}
                      className="rounded border-line"
                    />
                  </td>
                  <td className="td">
                    <Link href={`/talents/${t.id}`} className="font-medium hover:text-brand">
                      {t.name}
                    </Link>
                    <div className="text-xs text-muted">{t.title} · {t.id}</div>
                  </td>
                  <td className="td">
                      <span className="font-medium text-ink">{t.cluster}</span>
                    <div className="text-xs text-muted">{t.campaignFit} · {t.channel}</div>
                  </td>
                  <td className="td">
                    <span>{t.shiftPreference}</span>
                    <div className="text-xs text-muted">{t.languages.join(" / ")}</div>
                  </td>
                  <td className="td">
                    {t.city}
                    <div className="text-xs text-muted">{t.workMode}{t.relocate ? " · relocates" : ""}</div>
                  </td>
                  <td className="td">
                    <StatusChip status={t.status} />
                  </td>
                  <td className="td">
                    <TierBadge tier={t.tier} score={t.score} />
                  </td>
                  <td className="td w-36">
                    <div className="mb-1 text-xs tabular-nums text-muted">
                      {verified} / {t.skills.length}
                    </div>
                    <StackBar
                      height={6}
                      parts={SKILL_STATUSES.map((s) => ({
                        label: s,
                        value: t.skills.filter((k) => k.status === s).length,
                        color: SKILL_COLOR[s].bar,
                      }))}
                    />
                  </td>
                  <td className="td text-muted">{t.availability}</td>
                </tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted">
                  No talents match these filters.{" "}
                  <button type="button" className="text-brand hover:underline" onClick={reset}>
                    Clear all filters
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination pag={pag} noun="talent" sizes={[10, 20, 50, 100]} />
      </div>
    </div>
  );
}

function Select({
  label, value, onChange, options, all,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; all: string;
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

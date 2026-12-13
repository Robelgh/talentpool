"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { FLOW, checkMove } from "@/lib/rules";
import { STATUSES, Status, Talent } from "@/lib/types";
import { STATUS_COLOR, fmtDate } from "@/lib/ui";
import { StatusChip } from "./Chips";
import { TODAY } from "@/lib/data";

export default function StatusPanel({ talent }: { talent: Talent }) {
  const [t, setT] = useState<Talent>(talent);
  const [target, setTarget] = useState<Status | "">("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const check = target ? checkMove(t, target) : null;
  const idx = FLOW.indexOf(t.status);

  function submit() {
    if (!target) return;
    const c = checkMove(t, target);
    if (!c.ok) return setError(c.error ?? "This move is not allowed.");
    if (c.needsReason && !reason.trim()) return setError("Add a reason for this move.");
    setT({
      ...t,
      status: target,
      statusSince: TODAY,
      history: [...t.history, { from: t.status, to: target, date: TODAY, by: "You", reason: reason.trim() || undefined }],
    });
    setDone(`Moved to ${target}.`);
    setTarget("");
    setReason("");
    setError("");
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-5" aria-labelledby="stat">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="stat" className="text-base font-semibold">
          Status
        </h2>
        <StatusChip status={t.status} />
      </div>

      <ol className="mt-4 grid grid-cols-6 gap-1" aria-label="Hiring stages">
        {FLOW.map((s, i) => {
          const reached = idx >= i;
          return (
            <li key={s} className="min-w-0">
              <div className="h-1.5 rounded-sm" style={{ background: reached ? STATUS_COLOR[s].bar : "#DCE3E0" }} />
              <p className={`mt-1.5 truncate text-xs ${idx === i ? "font-semibold text-ink" : "text-muted"}`} title={s}>
                {reached && idx > i ? <Check size={11} className="mr-0.5 inline" /> : null}
                {s}
              </p>
            </li>
          );
        })}
      </ol>
      {idx === -1 && <p className="mt-2 text-xs text-muted">This talent is outside the hiring flow ({t.status}).</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label>
          <span className="mb-1 block text-xs text-muted">Move to</span>
          <select
            className="field"
            value={target}
            onChange={(e) => {
              setTarget(e.target.value as Status);
              setError("");
              setDone("");
            }}
          >
            <option value="">Choose a status</option>
            {STATUSES.filter((s) => s !== t.status).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary self-end" onClick={submit} disabled={!target}>
          Move
        </button>
      </div>

      {check?.needsReason && (
        <label className="mt-3 block">
          <span className="mb-1 block text-xs text-muted">Reason (required)</span>
          <textarea className="field" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      )}
      {check && !check.ok && !error && <p className="mt-3 text-sm text-[#8A2A2A]">{check.error}</p>}
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#8A2A2A]">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="mt-3 text-sm text-brand-dark">
          {done} The change is kept on this page only until you connect a backend.
        </p>
      )}

      <h3 className="mb-2 mt-6 text-sm font-medium text-muted">History</h3>
      <ol className="space-y-3 border-l border-line pl-4">
        {[...t.history].reverse().map((h, i) => (
          <li key={i} className="relative text-sm">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[h.to].bar }} />
            <span className="font-medium">{h.to}</span>
            <span className="text-muted">
              {" "}
              on {fmtDate(h.date)} by {h.by}
            </span>
            {h.reason && <p className="text-xs text-muted">{h.reason}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

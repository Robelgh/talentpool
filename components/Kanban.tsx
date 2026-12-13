"use client";

import Link from "next/link";
import { useState } from "react";
import { checkMove } from "@/lib/rules";
import { STATUSES, Status, Talent } from "@/lib/types";
import { STATUS_COLOR } from "@/lib/ui";
import { TierBadge } from "./Chips";
import { TODAY } from "@/lib/data";

export default function Kanban({ initial }: { initial: Talent[] }) {
  const [talents, setTalents] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [pending, setPending] = useState<{ id: string; to: Status } | null>(null);
  const [reason, setReason] = useState("");

  function apply(id: string, to: Status, why?: string) {
    setTalents((list) =>
      list.map((t) =>
        t.id === id
          ? {
              ...t,
              status: to,
              statusSince: TODAY,
              history: [...t.history, { from: t.status, to, date: TODAY, by: "You", reason: why }],
            }
          : t
      )
    );
  }

  function drop(to: Status) {
    const t = talents.find((x) => x.id === dragId);
    setDragId(null);
    setOver(null);
    if (!t) return;
    const c = checkMove(t, to);
    if (!c.ok) return t.status === to ? undefined : setMessage({ kind: "err", text: `${t.name}: ${c.error}` });
    if (c.needsReason) {
      setPending({ id: t.id, to });
      setReason("");
      setMessage(null);
      return;
    }
    apply(t.id, to);
    setMessage({ kind: "ok", text: `${t.name} moved to ${to}.` });
  }

  const pendingTalent = pending ? talents.find((t) => t.id === pending.id) : null;

  return (
    <div>
      <div aria-live="polite" className="mb-3 min-h-[1.5rem] text-sm">
        {message && <span className={message.kind === "ok" ? "text-brand-dark" : "text-[#8A2A2A]"}>{message.text}</span>}
      </div>

      {pending && pendingTalent && (
        <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-4">
          <label className="min-w-[16rem] flex-1">
            <span className="mb-1 block text-sm">
              Why move {pendingTalent.name} to <strong>{pending.to}</strong>?
            </span>
            <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </label>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!reason.trim()}
            onClick={() => {
              apply(pending.id, pending.to, reason.trim());
              setMessage({ kind: "ok", text: `${pendingTalent.name} moved to ${pending.to}.` });
              setPending(null);
            }}
          >
            Confirm move
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setPending(null)}>
            Cancel
          </button>
        </div>
      )}

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        {STATUSES.map((s) => {
          const items = talents.filter((t) => t.status === s).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
          const c = STATUS_COLOR[s];
          return (
            <section
              key={s}
              aria-label={s}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(s);
              }}
              onDragLeave={() => setOver((o) => (o === s ? null : o))}
              onDrop={() => drop(s)}
              className="w-[calc(100vw-3rem)] max-w-72 shrink-0 snap-start rounded-lg border bg-paper sm:w-72 lg:w-64"
              style={{ borderColor: over === s ? c.bar : "#DCE3E0", borderTopWidth: 3, borderTopColor: c.bar }}
            >
              <h2 className="flex items-center justify-between px-3 py-2.5 text-sm font-medium">
                {s}
                <span className="tabular-nums text-muted">{items.length}</span>
              </h2>
              <ul className="max-h-[60vh] space-y-2 overflow-y-auto px-2 pb-2 sm:max-h-[68vh]">
                {items.map((t) => (
                  <li
                    key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOver(null);
                    }}
                    className={`cursor-grab rounded-md border border-line bg-surface p-3 active:cursor-grabbing ${
                      dragId === t.id ? "opacity-50" : ""
                    }`}
                  >
                    <Link href={`/talents/${t.id}`} className="text-sm font-medium hover:text-brand">
                      {t.name}
                    </Link>
                    <p className="text-xs text-muted">{t.title}</p>
                    {/* BPO context row */}
                    <p className="mt-1 truncate text-xs text-muted" title={t.campaignFit}>
                      {t.campaignFit}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-1 text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <span
                          className="inline-block rounded px-1.5 py-0.5 font-medium"
                          style={{ background: "#E8ECEA", color: "#42524D" }}
                        >
                          {t.channel}
                        </span>
                        <span
                          className="inline-block rounded px-1.5 py-0.5 font-medium"
                          style={{ background: "#E3ECF3", color: "#2D4E69" }}
                        >
                          {t.shiftPreference}
                        </span>
                      </span>
                      <TierBadge tier={t.tier} score={t.score} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted">{t.city} · {t.languages.join(" / ")}</p>
                  </li>
                ))}
                {!items.length && <li className="px-2 py-6 text-center text-xs text-muted">Drop a talent here</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

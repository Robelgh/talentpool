"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationState } from "@/hooks/usePagination";

const PAGE_SIZES = [10, 20, 50, 100];

interface Props {
  pag:        PaginationState;
  sizes?:     number[];  // which page-size options to show; defaults to PAGE_SIZES
  noun?:      string;    // e.g. "talent", "offer" — used in "1–20 of 1240 talents"
}

/** Build a compact window of page numbers with ellipsis */
function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "…")[] = [1];

  if (current > 3)              pages.push("…");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2)      pages.push("…");

  pages.push(total);
  return pages;
}

export default function Pagination({ pag, sizes = PAGE_SIZES, noun = "item" }: Props) {
  const { page, pageSize, totalItems, totalPages, from, to, setPage, setPageSize } = pag;

  if (totalItems === 0) return null;

  const window = pageWindow(page, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      {/* Left: count summary + page-size picker */}
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          {from}–{to} of <strong className="text-ink">{totalItems}</strong>{" "}
          {noun}{totalItems !== 1 ? "s" : ""}
        </span>
        <label className="flex items-center gap-1.5">
          <span className="hidden sm:inline">Per page:</span>
          <select
            className="rounded border border-line bg-surface px-2 py-0.5 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-brand"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            {sizes.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Right: page buttons */}
      <div className="flex items-center gap-1">
        <PageBtn
          onClick={() => setPage(page - 1)}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </PageBtn>

        {window.map((p, i) =>
          p === "…" ? (
            <span key={`ellipsis-${i}`} className="px-1.5 text-sm text-muted select-none">…</span>
          ) : (
            <PageBtn
              key={p}
              onClick={() => setPage(p as number)}
              active={p === page}
              aria-label={`Page ${p}`}
            >
              {p}
            </PageBtn>
          )
        )}

        <PageBtn
          onClick={() => setPage(page + 1)}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </PageBtn>
      </div>
    </div>
  );
}

function PageBtn({
  children, onClick, disabled, active, "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      className={`flex h-7 min-w-[1.75rem] items-center justify-center rounded px-1.5 text-sm transition-colors
        ${active
          ? "bg-brand text-white font-medium"
          : disabled
          ? "cursor-not-allowed text-muted/40"
          : "text-muted hover:bg-paper hover:text-ink"
        }`}
    >
      {children}
    </button>
  );
}

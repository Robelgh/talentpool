export interface Part {
  label: string;
  value: number;
  color: string;
}

export function StackBar({ parts, height = 10 }: { parts: Part[]; height?: number }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div
      className="flex w-full overflow-hidden rounded-sm bg-line"
      style={{ height }}
      role="img"
      aria-label={parts.map((p) => `${p.label}: ${p.value}`).join(", ")}
    >
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <div
            key={p.label}
            title={`${p.label}: ${p.value}`}
            style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
          />
        ))}
    </div>
  );
}

export function Legend({ parts }: { parts: Part[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {parts.map((p) => (
        <li key={p.label} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
          {p.label} <span className="tabular-nums text-ink">{p.value}</span>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { monthLabel } from "@/lib/stats";

interface Movement {
  m: string;
  ready: number;
  hired: number;
}

export default function WorkforceCharts({ moved, channelCounts }: {
  moved: Movement[];
  channelCounts: [string, number][];
}) {
  const maxMove = Math.max(1, ...moved.flatMap((item) => [item.ready, item.hired]));
  const totalChannels = channelCounts.reduce((sum, [, count]) => sum + count, 0) || 1;

  const points = moved.map((item, index) => {
    const x = moved.length === 1 ? 50 : 18 + index * (264 / (moved.length - 1));
    const y = 116 - ((item.ready + item.hired) / (maxMove * 2)) * 92;
    return `${x},${y}`;
  }).join(" ");

  let offset = 0;
  const colors = ["#087A78", "#E09F3E", "#4676A9", "#8A6CB0", "#D16D75"];
  const segments = channelCounts.map(([channel, count], index) => {
    const start = offset;
    const sweep = (count / totalChannels) * 360;
    offset += sweep;
    return { channel, count, start, sweep, color: colors[index % colors.length] };
  });

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="lg:col-span-3" aria-labelledby="workforce-trend">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 id="workforce-trend" className="text-base font-semibold">Hiring movement</h2>
            <p className="mt-0.5 text-xs text-muted">Ready and hired candidates by month</p>
          </div>
          <div className="flex gap-3 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-brand" /> Ready</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#E09F3E]" /> Hired</span>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <svg viewBox="0 0 300 135" className="h-44 w-full" role="img" aria-label="Monthly hiring movement chart">
            {[24, 54, 84, 114].map((y) => (
              <line key={y} x1="18" y1={y} x2="282" y2={y} stroke="rgb(var(--line))" strokeWidth="1" />
            ))}
            <polyline points={points} fill="none" stroke="#087A78" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {moved.map((item, index) => {
              const x = moved.length === 1 ? 150 : 18 + index * (264 / (moved.length - 1));
              const y = 116 - ((item.ready + item.hired) / (maxMove * 2)) * 92;
              return (
                <g key={item.m}>
                  <circle cx={x} cy={y} r="4" fill="#087A78" stroke="rgb(var(--surface))" strokeWidth="2" />
                  <text x={x} y="132" textAnchor="middle" fill="rgb(var(--muted))" fontSize="8">{monthLabel(item.m)}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section className="lg:col-span-2" aria-labelledby="channel-share">
        <h2 id="channel-share" className="mb-3 text-base font-semibold">Ready bench channels</h2>
        <div className="flex min-h-60 items-center gap-5 rounded-lg border border-line bg-surface p-5">
          <div
            className="h-36 w-36 shrink-0 rounded-full"
            style={{
              background: `conic-gradient(${segments.map((item) => `${item.color} ${item.start}deg ${item.start + item.sweep}deg`).join(", ")})`,
            }}
            role="img"
            aria-label="Channel distribution donut chart"
          >
            <div className="m-[26px] flex h-[92px] w-[92px] items-center justify-center rounded-full bg-surface text-center">
              <div>
                <div className="text-2xl font-semibold tabular-nums">{totalChannels}</div>
                <div className="text-xs text-muted">Candidates</div>
              </div>
            </div>
          </div>
          <ul className="min-w-0 flex-1 space-y-2.5">
            {segments.map((item) => (
              <li key={item.channel} className="grid grid-cols-[9px_1fr_auto] items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
                <span className="truncate text-muted">{item.channel}</span>
                <span className="font-semibold tabular-nums">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

import { TODAY } from "./data";

export function daysSince(iso: string) {
  return Math.floor((new Date(TODAY).getTime() - new Date(iso).getTime()) / 86400000);
}

export function countBy<T>(items: T[], fn: (t: T) => string) {
  const m = new Map<string, number>();
  for (const i of items) {
    const k = fn(i);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function lastMonths(n: number): string[] {
  const d = new Date(TODAY + "T00:00:00Z");
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(x.toISOString().slice(0, 7));
  }
  return out;
}

export function monthLabel(key: string) {
  return new Date(key + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
}

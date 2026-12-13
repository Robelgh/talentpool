"use client";

import { useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { StackBar } from "@/components/StackBar";
import { STATUS_COLOR } from "@/lib/ui";
import type { Map as LMap } from "leaflet";

export interface CityPin {
  city:     string;
  region:   string;
  lat:      number;
  lng:      number;
  total:    number;
  hired:    number;
  ready:    number;
  pool:     number;
  other:    number;
  relocate: number;
  remote:   number;
  hybrid:   number;
  onsite:   number;
  topTier:  number;
}

// ── Cluster panel (shown below map when user clicks a cluster) ────────────────
interface ClusterInfo {
  label: string;
  pins:  CityPin[];
}

// ── Clustering logic ──────────────────────────────────────────────────────────
/**
 * Group pins whose projected screen distance is < THRESHOLD_PX at the
 * current zoom level.  Returns an array of clusters; a cluster with
 * one pin is just a single marker.
 */
function clusterPins(pins: CityPin[], zoom: number): CityPin[][] {
  // degrees-per-pixel at this zoom (Web Mercator, 256-tile, latitude ~9°)
  const degPerPx = 360 / (256 * Math.pow(2, zoom));
  const threshold = 40 * degPerPx; // 40 px in degrees

  const used   = new Set<number>();
  const groups: CityPin[][] = [];

  for (let i = 0; i < pins.length; i++) {
    if (used.has(i)) continue;
    const group = [pins[i]];
    used.add(i);
    for (let j = i + 1; j < pins.length; j++) {
      if (used.has(j)) continue;
      const dLat = Math.abs(pins[i].lat - pins[j].lat);
      const dLng = Math.abs(pins[i].lng - pins[j].lng);
      if (dLat < threshold && dLng < threshold) {
        group.push(pins[j]);
        used.add(j);
      }
    }
    groups.push(group);
  }
  return groups;
}

/** Merge multiple CityPins into a synthetic summary pin */
function mergeCluster(group: CityPin[]): CityPin {
  const lat = group.reduce((s, p) => s + p.lat, 0) / group.length;
  const lng = group.reduce((s, p) => s + p.lng, 0) / group.length;
  return {
    city:     group.map((p) => p.city).join(" + "),
    region:   group[0].region,
    lat, lng,
    total:    group.reduce((s, p) => s + p.total,    0),
    hired:    group.reduce((s, p) => s + p.hired,    0),
    ready:    group.reduce((s, p) => s + p.ready,    0),
    pool:     group.reduce((s, p) => s + p.pool,     0),
    other:    group.reduce((s, p) => s + p.other,    0),
    relocate: group.reduce((s, p) => s + p.relocate, 0),
    remote:   group.reduce((s, p) => s + p.remote,   0),
    hybrid:   group.reduce((s, p) => s + p.hybrid,   0),
    onsite:   group.reduce((s, p) => s + p.onsite,   0),
    topTier:  group.reduce((s, p) => s + p.topTier,  0),
  };
}

// ── Visual helpers ────────────────────────────────────────────────────────────
const ETHIOPIA_CENTER: [number, number] = [9.145, 40.489];
const ZOOM = 6;

function markerRadius(total: number) {
  return Math.max(14, Math.min(48, 10 + Math.sqrt(total) * 5));
}

function markerColor(pin: CityPin) {
  if (pin.hired >= pin.ready && pin.hired >= pin.pool) return STATUS_COLOR.Hired.bar;
  if (pin.ready >= pin.pool)                           return STATUS_COLOR["Ready to Hire"].bar;
  return STATUS_COLOR.Screened.bar;
}

// ── Sub-components ────────────────────────────────────────────────────────────
function WorkBadge({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <span
      className="flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium"
      style={{ background: color + "22", color }}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label} <strong className="tabular-nums">{count}</strong>
    </span>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{label}</span>
      <span className="tabular-nums font-semibold text-ink">{value}</span>
    </div>
  );
}

// Tracks zoom changes so the parent can re-cluster
function ZoomTracker({ onChange }: { onChange: (z: number) => void }) {
  const map = useMap();
  useEffect(() => {
    const handler = () => onChange(map.getZoom());
    map.on("zoomend", handler);
    return () => { map.off("zoomend", handler); };
  }, [map, onChange]);
  return null;
}

// ── Cluster panel shown below the map ────────────────────────────────────────
function ClusterPanel({ info, onClose }: { info: ClusterInfo; onClose: () => void }) {
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-semibold text-ink">
          {info.label}
          <span className="ml-2 text-sm font-normal text-muted">
            ({info.pins.reduce((s, p) => s + p.total, 0)} talents)
          </span>
        </h3>
        <button onClick={onClose} className="text-xs text-muted hover:text-ink">✕ close</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {info.pins.map((p) => (
          <div key={p.city} className="rounded-lg border border-line bg-paper p-3 text-sm">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="font-medium text-ink">{p.city}</span>
              <span className="text-xs text-muted">{p.total} talents</span>
            </div>
            <StackBar
              height={6}
              parts={[
                { label: "Hired",         value: p.hired, color: STATUS_COLOR.Hired.bar },
                { label: "Ready to hire", value: p.ready, color: STATUS_COLOR["Ready to Hire"].bar },
                { label: "In pool",       value: p.pool,  color: STATUS_COLOR.Screened.bar },
                { label: "Other",         value: p.other, color: STATUS_COLOR.Sourced.bar },
              ]}
            />
            <div className="mt-2 grid grid-cols-2 gap-x-2 text-xs text-muted">
              <span>Ready:  <strong className="text-ink">{p.ready}</strong></span>
              <span>Hired:  <strong className="text-ink">{p.hired}</strong></span>
              <span>Tier A/B: <strong className="text-ink">{p.topTier}</strong></span>
              <span>Relocate: <strong className="text-ink">{p.relocate}</strong></span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <WorkBadge label="Remote" count={p.remote} color="#0E8F76" />
              <WorkBadge label="Hybrid" count={p.hybrid} color="#E0A82E" />
              <WorkBadge label="Onsite" count={p.onsite} color="#8FB0C9" />
            </div>
            <Link
              href={`/talents?city=${encodeURIComponent(p.city)}`}
              className="mt-2 inline-block text-xs font-medium text-brand hover:underline"
            >
              View talents →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function LocationsMap({ pins }: { pins: CityPin[] }) {
  const [mounted,     setMounted]     = useState(false);
  const [zoom,        setZoom]        = useState(ZOOM);
  const [activeCluster, setActive]    = useState<ClusterInfo | null>(null);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-line bg-paper text-sm text-muted"
        style={{ height: 420 }}
      >
        Loading map…
      </div>
    );
  }

  const clusters = clusterPins(pins, zoom);

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-line shadow-sm" style={{ height: 420 }}>
        <MapContainer
          center={ETHIOPIA_CENTER}
          zoom={ZOOM}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <ZoomTracker onChange={setZoom} />

          {clusters.map((group) => {
            const pin      = group.length === 1 ? group[0] : mergeCluster(group);
            const isCluster = group.length > 1;
            const radius   = markerRadius(pin.total);
            const color    = markerColor(pin);
            const clusterLabel = isCluster
              ? group.map((p) => p.city).join(", ")
              : pin.city;

            return (
              <CircleMarker
                key={pin.city}
                center={[pin.lat, pin.lng]}
                radius={radius}
                pathOptions={{
                  fillColor:    color,
                  fillOpacity:  0.88,
                  color:        "#ffffff",
                  weight:       isCluster ? 3 : 2,
                }}
                eventHandlers={{
                  click: () =>
                    setActive({
                      label: clusterLabel,
                      pins:  group,
                    }),
                }}
              >
                {/* Hover tooltip */}
                <Tooltip direction="top" offset={[0, -radius]} opacity={1}>
                  {isCluster ? (
                    <span>
                      <strong>{group.length} cities</strong> — {pin.total} talents
                      <br />
                      <span className="text-xs">{group.map((p) => p.city).join(", ")}</span>
                    </span>
                  ) : (
                    <span>
                      <strong>{pin.city}</strong> — {pin.total} talents
                    </span>
                  )}
                </Tooltip>

                {/* Click popup for single-city pins */}
                {!isCluster && (
                  <Popup minWidth={260} maxWidth={300}>
                    <div className="space-y-3 py-1 text-sm font-sans">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-semibold text-ink">{pin.city}</span>
                        <span className="text-xs text-muted">{pin.region}</span>
                      </div>

                      <StackBar
                        height={8}
                        parts={[
                          { label: "Hired",         value: pin.hired, color: STATUS_COLOR.Hired.bar },
                          { label: "Ready to hire", value: pin.ready, color: STATUS_COLOR["Ready to Hire"].bar },
                          { label: "In pool",       value: pin.pool,  color: STATUS_COLOR.Screened.bar },
                          { label: "Other",         value: pin.other, color: STATUS_COLOR.Sourced.bar },
                        ]}
                      />

                      <div className="space-y-1 text-xs">
                        <Stat label="Total talents" value={pin.total}   />
                        <Stat label="Hired"         value={pin.hired}   />
                        <Stat label="Ready to hire" value={pin.ready}   />
                        <Stat label="In pool"       value={pin.pool}    />
                        <Stat label="Tier A / B"    value={pin.topTier} />
                        <Stat label="Will relocate" value={pin.relocate}/>
                      </div>

                      <div>
                        <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                          Work mode
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <WorkBadge label="Remote" count={pin.remote} color="#0E8F76" />
                          <WorkBadge label="Hybrid" count={pin.hybrid} color="#E0A82E" />
                          <WorkBadge label="Onsite" count={pin.onsite} color="#8FB0C9" />
                        </div>
                      </div>

                      <Link
                        href={`/talents?city=${encodeURIComponent(pin.city)}`}
                        className="inline-block rounded bg-brand px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 transition-opacity"
                      >
                        View all talents →
                      </Link>
                    </div>
                  </Popup>
                )}
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Cluster panel — rendered outside the map div */}
      {activeCluster && (
        <ClusterPanel info={activeCluster} onClose={() => setActive(null)} />
      )}
    </>
  );
}

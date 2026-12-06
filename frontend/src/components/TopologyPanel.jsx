import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { FlagIcon, InfoMarker } from "./Icons";
import { REGION_META, getRegionInfo } from "../utils/networkData";

const CONTINENT_PATHS = [
  // North America
  "M120,88 L178,72 L252,78 L286,108 L296,138 L272,174 L244,196 L224,224 L196,216 L176,184 L138,158 L112,124 Z",
  // South America
  "M244,234 L288,242 L322,276 L310,334 L282,386 L264,394 L250,352 L246,294 L236,260 Z",
  // Europe
  "M442,88 L508,74 L548,92 L544,132 L516,148 L478,152 L448,138 L438,112 Z",
  // Africa
  "M448,168 L516,162 L564,194 L580,248 L554,316 L516,356 L488,334 L472,274 L444,228 L436,192 Z",
  // Asia
  "M552,78 L674,64 L794,84 L858,128 L844,174 L796,204 L742,218 L692,226 L652,202 L592,188 L556,154 Z",
  // Australia / Oceania
  "M768,284 L842,278 L874,318 L852,360 L792,358 L758,324 Z",
];

const BACKBONE_LINKS = [
  ["us-east", "eu-west"],
  ["eu-west", "ap-south"],
  ["us-east", "ap-south"],
  ["eu-west", "eu-central"],
  ["ap-south", "ap-northeast"],
];

export default function TopologyPanel({ instances, usage, onInspectRegion }) {
  const [selectedCode, setSelectedCode] = useState("ap-south");

  const regionEntries = Object.values(REGION_META).map((meta) => {
    const matching = instances.filter(
      (vm) => vm.region === meta.code && vm.status !== "TERMINATED"
    );
    const running = matching.filter((vm) => vm.status === "RUNNING").length;
    return {
      ...meta,
      total: matching.length,
      running,
    };
  });

  const selected =
    regionEntries.find((r) => r.code === selectedCode) || regionEntries[0];

  const totalActive = instances.filter((vm) => vm.status !== "TERMINATED").length;

  return (
    <section aria-label="Global region topology">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="t-card-title">Global Region Topology</h2>
          <InfoMarker
            label="Global region topology info"
            description="Geographic distribution of managed Mini CIMP compute zones and active VM workloads."
          />
        </div>
        <span className="t-micro" style={{ color: "var(--color-text-muted)" }}>
          SELECT A NODE MARKER TO INSPECT REGIONAL CAPACITY
        </span>
      </div>

      <div className="topology-stage">
        {/* Left: Globe / Map Panel */}
        <div className="map-viewport">
          <div className="map-overlay-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="dot dot-action" />
              <span className="t-label">Availability Mesh</span>
            </div>
            <span className="t-micro" style={{ color: "var(--color-text-muted)" }}>
              {regionEntries.length} ZONES · {totalActive} ACTIVE INSTANCES
            </span>
          </div>

          <svg
            viewBox="0 0 960 440"
            style={{ width: "100%", height: "350px", display: "block" }}
            role="img"
            aria-label="Global availability zone map"
          >
            {/* Subtle latitude / longitude grid arcs */}
            {[90, 155, 220, 285, 350].map((y) => (
              <line
                key={`lat-${y}`}
                x1="40"
                y1={y}
                x2="920"
                y2={y}
                stroke="#1C1C1C"
                strokeWidth="1"
              />
            ))}
            {[160, 320, 480, 640, 800].map((x) => (
              <line
                key={`lon-${x}`}
                x1={x}
                y1="30"
                x2={x}
                y2="410"
                stroke="#1C1C1C"
                strokeWidth="1"
              />
            ))}
            <ellipse
              cx="480"
              cy="220"
              rx="430"
              ry="195"
              fill="none"
              stroke="#2B2B2B"
              strokeWidth="1"
            />

            {/* Coastline outlines in deep blue */}
            {CONTINENT_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="rgba(0, 115, 245, 0.08)"
                stroke="#0073F5"
                strokeOpacity="0.45"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
            ))}

            {/* Backbone arcs */}
            {BACKBONE_LINKS.map(([a, b]) => {
              const p1 = getRegionInfo(a).coords;
              const p2 = getRegionInfo(b).coords;
              const midX = (p1.x + p2.x) / 2;
              const midY = Math.min(p1.y, p2.y) - 36;
              return (
                <path
                  key={`${a}-${b}`}
                  d={`M${p1.x},${p1.y} Q${midX},${midY} ${p2.x},${p2.y}`}
                  fill="none"
                  stroke="#66AEFF"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Region Node Markers */}
            {regionEntries.map((r) => {
              const isSelected = r.code === selected.code;
              const hasWorkload = r.total > 0;
              return (
                <g
                  key={r.code}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedCode(r.code)}
                >
                  {isSelected && (
                    <circle
                      cx={r.coords.x}
                      cy={r.coords.y}
                      r="16"
                      fill="rgba(0, 115, 245, 0.18)"
                      stroke="#66AEFF"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={r.coords.x}
                    cy={r.coords.y}
                    r={hasWorkload ? 7 : 5}
                    fill={isSelected ? "#66AEFF" : "#0073F5"}
                    stroke="#000000"
                    strokeWidth="2"
                  />
                  <text
                    x={r.coords.x + 12}
                    y={r.coords.y + 4}
                    fill={isSelected ? "#FFFFFF" : "#A3A3A3"}
                    fontSize="11"
                    fontFamily="Roboto, sans-serif"
                  >
                    {r.code} ({r.total})
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="map-legend-footer">
            <span>Blue outlines: Managed availability regions</span>
            <span>Dashed arcs: Inter-zone control replication</span>
          </div>
        </div>

        {/* Right: Pinned Stats Card */}
        <aside className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="t-meta" style={{ color: "var(--color-text-muted)" }}>
                Selected Region
              </span>
              <span className="chip-lilac">{selected.code}</span>
            </div>

            <div className="t-display" style={{ marginTop: 10 }}>
              {selected.total}
            </div>
            <div className="t-body" style={{ fontSize: 14, marginTop: 4 }}>
              {selected.label} · {selected.running} running
            </div>

            <div style={{ marginTop: 18 }}>
              <span className="t-meta" style={{ color: "var(--color-text-muted)" }}>
                Zone Breakdown
              </span>
              <div className="flag-cluster" style={{ marginTop: 10 }}>
                {regionEntries.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    className="flag-chip"
                    onClick={() => setSelectedCode(r.code)}
                    style={{
                      borderColor:
                        r.code === selected.code ? "var(--color-action)" : "var(--color-border)",
                    }}
                  >
                    <FlagIcon code={r.flagCode} label={r.country} />
                    <span>{r.code}</span>
                    <span className="flag-chip-count">{r.total}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: "1px solid var(--color-border)",
              paddingTop: 16,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
            }}
          >
            <div>
              <div className="summary-stat-label">Nominal Latency</div>
              <div className="summary-stat-value">{selected.latencyMs} ms</div>
            </div>
            <div>
              <div className="summary-stat-label">Compute Subnets</div>
              <div className="summary-stat-value">{selected.subnets}</div>
            </div>
            <div>
              <div className="summary-stat-label">vCPU Headroom</div>
              <div className="summary-stat-value">
                {Math.max(0, usage.max_vcpu - usage.total_vcpu)} vCPU
              </div>
            </div>
            <div>
              <div className="summary-stat-label">RAM Headroom</div>
              <div className="summary-stat-value">
                {Math.max(0, usage.max_ram_gb - usage.total_ram_gb)} GB
              </div>
            </div>
          </div>

          <button
            type="button"
            className="utility-btn utility-btn-primary"
            style={{ justifyContent: "space-between", width: "100%", height: 36 }}
            onClick={() => onInspectRegion(selected.code)}
          >
            <span>Filter Instances in {selected.code}</span>
            <ArrowRight size={14} />
          </button>
        </aside>
      </div>
    </section>
  );
}

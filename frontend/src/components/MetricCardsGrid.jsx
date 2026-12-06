import React, { useMemo, useState } from "react";
import { InfoMarker } from "./Icons";
import { buildSeries, getRangeLabels } from "../utils/networkData";

const RANGES = ["1H", "24H", "7D", "30D"];

function SvgChart({
  primary,
  secondary,
  filled = false,
  mapGrid = false,
  unit = "",
  range = "24H",
}) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const width = 340;
  const height = 132;
  const padX = 8;
  const padY = 12;

  const allValues = secondary ? [...primary, ...secondary] : primary;
  const rawMax = Math.max(...allValues, 1);
  const rawMin = Math.min(...allValues, 0);
  const span = Math.max(rawMax - rawMin, 0.1);

  const mapPoint = (val, idx, total) => {
    const x = padX + (idx / Math.max(1, total - 1)) * (width - padX * 2);
    const norm = (val - rawMin) / span;
    const y = height - padY - norm * (height - padY * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  };

  const primaryCoords = primary.map((v, i) => mapPoint(v, i, primary.length));
  const primaryPath = primaryCoords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");

  const areaPath = `${primaryPath} L${primaryCoords[primaryCoords.length - 1][0]},${
    height - padY
  } L${primaryCoords[0][0]},${height - padY} Z`;

  const secondaryCoords = secondary
    ? secondary.map((v, i) => mapPoint(v, i, secondary.length))
    : null;
  const secondaryPath = secondaryCoords
    ? secondaryCoords
        .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`)
        .join(" ")
    : "";

  const labels = getRangeLabels(range);
  const activeIdx = hoverIndex !== null ? hoverIndex : primary.length - 1;
  const activeCoord = primaryCoords[activeIdx] || primaryCoords[0];
  const activeVal = primary[activeIdx];

  return (
    <div>
      <div style={{ position: "relative" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "132px", display: "block", overflow: "visible" }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Subtle map-like dot matrix backdrop for regional load card */}
          {mapGrid &&
            Array.from({ length: 8 }).map((_, row) =>
              Array.from({ length: 18 }).map((__, col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={14 + col * 18.5}
                  cy={14 + row * 15}
                  r="1"
                  fill="#2B2B2B"
                />
              ))
            )}

          {/* Horizontal hairline grid */}
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = padY + ratio * (height - padY * 2);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#2B2B2B"
                strokeWidth="1"
                strokeDasharray={mapGrid ? "2 3" : undefined}
              />
            );
          })}

          {filled && (
            <path d={areaPath} fill="rgba(0, 115, 245, 0.16)" stroke="none" />
          )}

          {secondary && (
            <path
              d={secondaryPath}
              fill="none"
              stroke="#66AEFF"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              strokeLinecap="round"
            />
          )}

          <path
            d={primaryPath}
            fill="none"
            stroke="#0073F5"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Hover vertical hairline & dot */}
          {activeCoord && (
            <>
              <line
                x1={activeCoord[0]}
                y1={padY}
                x2={activeCoord[0]}
                y2={height - padY}
                stroke="#333333"
                strokeWidth="1"
              />
              <circle
                cx={activeCoord[0]}
                cy={activeCoord[1]}
                r="3.5"
                fill="#0073F5"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </>
          )}

          {/* Invisible hit zones for smooth inspection */}
          {primaryCoords.map(([x], idx) => (
            <rect
              key={idx}
              x={x - width / (primary.length * 2)}
              y={0}
              width={width / primary.length}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIndex(idx)}
            />
          ))}
        </svg>

        <div
          className="t-micro"
          style={{
            position: "absolute",
            top: 2,
            right: 4,
            color: "var(--color-text-muted)",
            backgroundColor: "rgba(22, 22, 22, 0.9)",
            padding: "2px 6px",
            borderRadius: "4px",
            border: "1px solid var(--color-border)",
          }}
        >
          {activeVal}
          {unit}
        </div>
      </div>

      <div
        className="t-micro"
        style={{
          display: "flex",
          justifyContent: "space-between",
          color: "var(--color-text-muted)",
          marginTop: 4,
        }}
      >
        {labels.map((lbl) => (
          <span key={lbl}>{lbl}</span>
        ))}
      </div>
    </div>
  );
}

function MetricCard({
  title,
  tooltip,
  headline,
  subtext,
  primary,
  secondary,
  legend,
  filled,
  mapGrid,
  unit,
  defaultRange = "24H",
}) {
  const [range, setRange] = useState(defaultRange);
  const seriesA = useMemo(() => buildSeries(primary.base, range, primary.variance, primary.seed), [
    primary.base,
    range,
    primary.variance,
    primary.seed,
  ]);
  const seriesB = useMemo(
    () => (secondary ? buildSeries(secondary.base, range, secondary.variance, secondary.seed) : null),
    [secondary, range]
  );

  return (
    <article className="metric-card">
      <div className="metric-card-header">
        <h3 className="t-card-title">{title}</h3>
        <InfoMarker label={`${title} info`} description={tooltip} />
      </div>

      <div className="metric-card-headline">
        <div>
          <div className="metric-value">{headline}</div>
          <div className="metric-sub" style={{ marginTop: 4 }}>
            {subtext}
          </div>
        </div>
        {legend && (
          <div className="metric-legend">
            {legend.map((item) => (
              <span key={item.label} className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: item.color }} />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <SvgChart
        primary={seriesA}
        secondary={seriesB}
        filled={filled}
        mapGrid={mapGrid}
        unit={unit}
        range={range}
      />

      <div className="metric-card-footer">
        <div className="segmented" role="group" aria-label={`${title} time range`}>
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={`segmented-btn ${range === r ? "active" : ""}`}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
        <span className="t-micro" style={{ color: "var(--color-text-muted)" }}>
          {range} window
        </span>
      </div>
    </article>
  );
}

export default function MetricCardsGrid({ instances, usage, plansById }) {
  const runningInstances = instances.filter((vm) => vm.status === "RUNNING");
  const activeZones = new Set(
    instances.filter((vm) => vm.status !== "TERMINATED").map((vm) => vm.region)
  ).size;

  const hourlyBurn = runningInstances.reduce((sum, vm) => {
    const plan = plansById[vm.plan_id];
    const price = plan ? Number(plan.price_per_hour) : 0.035;
    return sum + price;
  }, 0);

  const cpuPct = Math.round((usage.total_vcpu / Math.max(1, usage.max_vcpu)) * 100);
  const ramPct = Math.round((usage.total_ram_gb / Math.max(1, usage.max_ram_gb)) * 100);

  const cards = [
    {
      title: "Compute Power",
      tooltip: "Total vCPU cores allocated across non-terminated virtual machine instances.",
      headline: `${usage.total_vcpu} vCPU`,
      subtext: `${cpuPct}% of ${usage.max_vcpu} vCPU tenant ceiling`,
      primary: { base: Math.max(1, usage.total_vcpu), variance: 0.18, seed: 2 },
      unit: " vCPU",
    },
    {
      title: "Memory Allocation",
      tooltip: "Committed RAM footprint paired against the tenant memory quota limit.",
      headline: `${usage.total_ram_gb} GB`,
      subtext: `${ramPct}% of ${usage.max_ram_gb} GB limit`,
      primary: { base: Math.max(2, usage.total_ram_gb), variance: 0.15, seed: 5 },
      secondary: { base: usage.max_ram_gb, variance: 0.02, seed: 1 },
      legend: [
        { label: "Used", color: "#0073F5" },
        { label: "Ceiling", color: "#66AEFF" },
      ],
      unit: " GB",
    },
    {
      title: "Regional Load",
      tooltip: "Active compute density across geographic availability zones.",
      headline: `${activeZones} Zones`,
      subtext: `${runningInstances.length} running workloads online`,
      primary: { base: Math.max(12, runningInstances.length * 18), variance: 0.22, seed: 7 },
      filled: true,
      mapGrid: true,
      unit: "%",
    },
    {
      title: "Lifecycle Ops",
      tooltip: "Asynchronous provisioning, start, stop, and restart transitions dispatched via Celery.",
      headline: `${instances.length} Managed`,
      subtext: "Idempotent 202 Accepted job queue",
      primary: { base: Math.max(4, instances.length * 3), variance: 0.28, seed: 4 },
      unit: " ops",
    },
    {
      title: "Control Plane Latency",
      tooltip: "FastAPI request handling latency paired with worker dispatch overhead.",
      headline: "24 ms",
      subtext: "p95 REST vs. Celery queue dispatch",
      primary: { base: 24, variance: 0.2, seed: 9 },
      secondary: { base: 14, variance: 0.16, seed: 3 },
      legend: [
        { label: "API p95", color: "#0073F5" },
        { label: "Queue", color: "#66AEFF" },
      ],
      unit: " ms",
    },
    {
      title: "Hourly Burn Rate",
      tooltip: "Estimated hourly compute spend computed from active instance plans.",
      headline: `$${hourlyBurn.toFixed(3)} / hr`,
      subtext: `$${(hourlyBurn * 24).toFixed(2)} projected daily`,
      primary: { base: Math.max(0.035, hourlyBurn), variance: 0.12, seed: 6 },
      filled: true,
      unit: " $/h",
    },
  ];

  return (
    <section aria-label="Infrastructure telemetry metrics">
      <div className="section-header">
        <div className="section-title-group">
          <h2 className="t-card-title">Network &amp; Compute Telemetry</h2>
          <InfoMarker
            label="Telemetry overview"
            description="Time-windowed operational metrics derived from live account usage, instance state, and plan pricing."
          />
        </div>
        <span className="t-micro" style={{ color: "var(--color-text-muted)" }}>
          SOURCE: /api/v1/account/usage · /api/v1/instances · /api/v1/plans
        </span>
      </div>

      <div className="metrics-grid">
        {cards.map((card) => (
          <MetricCard key={card.title} {...card} />
        ))}
      </div>
    </section>
  );
}

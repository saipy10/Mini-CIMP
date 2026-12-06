import React from "react";
import { Plus, RefreshCw, Terminal } from "lucide-react";
import { FlagIcon, InfoMarker } from "./Icons";
import { PRIMARY_REGIONS, getRegionInfo } from "../utils/networkData";

export default function HeroSummary({
  instances,
  usage,
  isAuthenticated,
  loading,
  onRefresh,
  onToggleLaunch,
  launchOpen,
  onOpenAuth,
  onSelectRegion,
}) {
  const activeCount = instances.filter(
    (vm) => vm.status !== "TERMINATED"
  ).length;
  const runningCount = instances.filter((vm) => vm.status === "RUNNING").length;

  const regionCounts = PRIMARY_REGIONS.map((code) => {
    const info = getRegionInfo(code);
    const count = instances.filter(
      (vm) => vm.region === code && vm.status !== "TERMINATED"
    ).length;
    return { ...info, count };
  });

  const vcpuRatio = `${usage.total_vcpu} / ${usage.max_vcpu}`;
  const ramRatio = `${usage.total_ram_gb} / ${usage.max_ram_gb} GB`;
  const instanceRatio = `${usage.instance_count} / ${usage.max_instances}`;

  return (
    <section className="hero-grid" aria-label="Control plane summary">
      <div className="hero-lead">
        <div>
          <div className="hero-kicker">
            <span className="dot dot-action" />
            <span>
              {isAuthenticated
                ? "Authenticated Control Plane · Live Telemetry"
                : "Read-Only Telemetry Preview · Sign In to Provision"}
            </span>
          </div>
          <h1 className="t-display" style={{ marginTop: 10 }}>
            Cloud Control Plane
          </h1>
          <p className="t-body" style={{ marginTop: 12, maxWidth: 620 }}>
            Orchestrate virtual compute instances, regional capacity, and
            asynchronous lifecycle jobs across managed availability zones with
            deterministic state transitions and per-tenant quota enforcement.
          </p>
        </div>

        <div className="hero-actions">
          {isAuthenticated ? (
            <button
              type="button"
              className="utility-btn utility-btn-primary"
              onClick={onToggleLaunch}
            >
              <Plus size={14} />
              <span>{launchOpen ? "Close Provisioner" : "Provision Instance"}</span>
            </button>
          ) : (
            <button
              type="button"
              className="utility-btn utility-btn-primary"
              onClick={onOpenAuth}
            >
              <Terminal size={14} />
              <span>Authenticate Operator</span>
            </button>
          )}

          <button
            type="button"
            className="utility-btn"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? "spin" : ""} />
            <span>{loading ? "Syncing…" : "Sync State"}</span>
          </button>
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-top">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span className="t-meta" style={{ color: "var(--color-text-muted)" }}>
                Active Compute Nodes
              </span>
              <InfoMarker
                label="Active compute nodes information"
                description="Total non-terminated virtual machine instances across all managed availability zones."
              />
            </div>
            <div className="t-display" style={{ color: "var(--color-text)" }}>
              {activeCount}
            </div>
            <div className="t-micro" style={{ color: "var(--color-action-soft)", marginTop: 6 }}>
              {runningCount} RUNNING · {Math.max(0, activeCount - runningCount)} TRANSITION / STOPPED
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <span className="t-meta" style={{ color: "var(--color-text-muted)" }}>
              Regional Footprint
            </span>
            <div className="flag-cluster" style={{ marginTop: 10, justifyContent: "flex-end" }}>
              {regionCounts.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  className="flag-chip"
                  onClick={() => onSelectRegion?.(r.code)}
                  title={`${r.label}: ${r.count} active instance(s)`}
                >
                  <FlagIcon code={r.flagCode} label={r.country} />
                  <span>{r.code}</span>
                  <span className="flag-chip-count">{r.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="summary-metrics-row">
          <div>
            <div className="summary-stat-label">Instances</div>
            <div className="summary-stat-value">{instanceRatio}</div>
          </div>
          <div>
            <div className="summary-stat-label">vCPU Allocation</div>
            <div className="summary-stat-value">{vcpuRatio}</div>
          </div>
          <div>
            <div className="summary-stat-label">Memory Quota</div>
            <div className="summary-stat-value">{ramRatio}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

import React from "react";
import { X } from "lucide-react";
import { FlagIcon } from "./Icons";
import { getRegionInfo } from "../utils/networkData";

export default function InstanceDetailModal({
  instance,
  plan,
  recentJobs,
  isAuthenticated,
  onClose,
  onAction,
}) {
  if (!instance) return null;
  const regionInfo = getRegionInfo(instance.region);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="instance-detail-title">
      <div className="modal-panel modal-panel--wide">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h2 id="instance-detail-title" className="t-card-title">
                {instance.name}
              </h2>
              <span className="chip-lilac">{instance.status}</span>
            </div>
            <div className="mono t-micro" style={{ color: "var(--color-text-muted)", marginTop: 4 }}>
              ID: {instance.id}
            </div>
          </div>
          <button type="button" className="utility-btn" onClick={onClose} aria-label="Close inspector">
            <X size={14} />
          </button>
        </div>

        <div
          className="card-strong"
          style={{
            padding: 16,
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 14,
            marginBottom: 18,
          }}
        >
          <div>
            <div className="summary-stat-label">Region</div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14 }}>
              <FlagIcon code={regionInfo.flagCode} label={regionInfo.country} />
              <span>{instance.region}</span>
            </div>
          </div>
          <div>
            <div className="summary-stat-label">IPv4 Address</div>
            <div className="mono" style={{ fontSize: 13 }}>
              {instance.ip_address || "Unassigned"}
            </div>
          </div>
          <div>
            <div className="summary-stat-label">Provider ID</div>
            <div className="mono" style={{ fontSize: 13 }}>
              {instance.provider_id || "Pending"}
            </div>
          </div>
          <div>
            <div className="summary-stat-label">Image</div>
            <div style={{ fontSize: 14 }}>{instance.image}</div>
          </div>
          <div>
            <div className="summary-stat-label">Compute Plan</div>
            <div style={{ fontSize: 14 }}>
              {plan ? `${plan.name} (${plan.vcpu} vCPU / ${plan.ram_gb} GB)` : instance.plan_name || "standard-2"}
            </div>
          </div>
          <div>
            <div className="summary-stat-label">State Version</div>
            <div className="mono" style={{ fontSize: 13 }}>
              v{instance.version ?? 1}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <div className="t-meta" style={{ color: "var(--color-text-muted)", marginBottom: 8 }}>
            Recent Lifecycle Jobs
          </div>
          {recentJobs.length === 0 ? (
            <div className="t-micro" style={{ color: "var(--color-text-muted)" }}>
              No jobs recorded in this browser session for this instance yet.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    backgroundColor: "var(--color-surface-strong)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "6px",
                    fontSize: 12,
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 500 }}>{job.operation}</span>
                    <span className="mono" style={{ color: "var(--color-text-muted)", marginLeft: 10 }}>
                      {job.id.slice(0, 8)}…
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {job.error_message && (
                      <span style={{ color: "var(--color-danger)" }}>{job.error_message}</span>
                    )}
                    <span className="chip-lilac">{job.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {isAuthenticated && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            {instance.status === "STOPPED" && (
              <button
                type="button"
                className="utility-btn utility-btn-primary"
                onClick={() => onAction(instance.id, "start")}
              >
                Start Instance
              </button>
            )}
            {instance.status === "RUNNING" && (
              <>
                <button
                  type="button"
                  className="utility-btn"
                  onClick={() => onAction(instance.id, "stop")}
                >
                  Stop Instance
                </button>
                <button
                  type="button"
                  className="utility-btn utility-btn-primary"
                  onClick={() => onAction(instance.id, "restart")}
                >
                  Restart
                </button>
              </>
            )}
            {instance.status !== "TERMINATED" && instance.status !== "TERMINATING" && (
              <button
                type="button"
                className="utility-btn utility-btn-danger"
                onClick={() => onAction(instance.id, "terminate")}
              >
                Terminate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

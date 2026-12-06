import React, { useMemo, useState } from "react";
import { FlagIcon, InfoMarker } from "./Icons";
import { formatShortId, formatTimestamp, getRegionInfo } from "../utils/networkData";

const STATUS_STYLE_MAP = {
  RUNNING: { cls: "state-tag--running", dot: "dot-soft", label: "RUNNING" },
  PROVISIONING: { cls: "state-tag--transition", dot: "dot-action", label: "PROVISIONING" },
  PENDING: { cls: "state-tag--transition", dot: "dot-action", label: "PENDING" },
  STARTING: { cls: "state-tag--transition", dot: "dot-action", label: "STARTING" },
  STOPPING: { cls: "state-tag--stopped", dot: "dot-muted", label: "STOPPING" },
  STOPPED: { cls: "state-tag--stopped", dot: "dot-muted", label: "STOPPED" },
  TERMINATING: { cls: "state-tag--danger", dot: "dot-danger", label: "TERMINATING" },
  TERMINATED: { cls: "state-tag--stopped", dot: "dot-muted", label: "TERMINATED" },
  FAILED: { cls: "state-tag--danger", dot: "dot-danger", label: "FAILED" },
};

const STATE_FILTERS = ["ALL", "RUNNING", "STOPPED", "TRANSITION", "TERMINATED"];

export default function InstancesTable({
  instances,
  plansById,
  usage,
  searchQuery,
  regionFilter,
  onRegionFilterChange,
  isAuthenticated,
  onAction,
  onInspect,
}) {
  const [stateFilter, setStateFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return instances.filter((vm) => {
      if (regionFilter !== "ALL" && vm.region !== regionFilter) return false;
      if (stateFilter === "RUNNING" && vm.status !== "RUNNING") return false;
      if (stateFilter === "STOPPED" && vm.status !== "STOPPED") return false;
      if (stateFilter === "TERMINATED" && vm.status !== "TERMINATED") return false;
      if (
        stateFilter === "TRANSITION" &&
        !["PENDING", "PROVISIONING", "STARTING", "STOPPING", "TERMINATING"].includes(vm.status)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        vm.name.toLowerCase().includes(q) ||
        String(vm.id).toLowerCase().includes(q) ||
        vm.region.toLowerCase().includes(q) ||
        vm.image.toLowerCase().includes(q) ||
        (vm.ip_address || "").toLowerCase().includes(q)
      );
    });
  }, [instances, searchQuery, regionFilter, stateFilter]);

  async function triggerAction(vmId, action) {
    setBusyId(vmId);
    try {
      await onAction(vmId, action);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="table-shell" aria-label="Managed compute instances">
      <div className="table-toolbar">
        <div className="section-title-group">
          <h2 className="t-card-title">Compute Instances</h2>
          <span className="chip-lilac tabular-nums">
            {filtered.length} / {instances.length}
          </span>
          <InfoMarker
            label="Compute instances table info"
            description="Subnet-style operational ledger of provisioned VM instances, regional placement, state machine status, and quota load."
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <select
            className="field-select"
            style={{ height: 30, fontSize: 12 }}
            value={regionFilter}
            onChange={(e) => onRegionFilterChange(e.target.value)}
            aria-label="Filter by region"
          >
            <option value="ALL">All Regions</option>
            <option value="ap-south">ap-south</option>
            <option value="us-east">us-east</option>
            <option value="eu-west">eu-west</option>
          </select>

          <div className="segmented" role="tablist" aria-label="Filter by instance state">
            {STATE_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={stateFilter === f}
                className={`segmented-btn ${stateFilter === f ? "active" : ""}`}
                onClick={() => setStateFilter(f)}
              >
                {f === "ALL" ? "All" : f === "TRANSITION" ? "Active Ops" : f[0] + f.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="table-scroll">
        <table className="ops-table">
          <thead>
            <tr>
              <th>
                <span className="th-inner">
                  <span>Instance ID / Name</span>
                  <InfoMarker
                    label="Instance ID column"
                    description="Unique instance UUID prefix paired with its operator-assigned hostname."
                  />
                </span>
              </th>
              <th>
                <span className="th-inner">
                  <span>Region</span>
                  <InfoMarker
                    label="Region column"
                    description="Availability zone and country presence for compute placement."
                  />
                </span>
              </th>
              <th>
                <span className="th-inner">
                  <span>Plan</span>
                  <InfoMarker
                    label="Plan column"
                    description="Hardware profile defining vCPU, RAM, and NVMe disk allocation."
                  />
                </span>
              </th>
              <th>Image</th>
              <th>IPv4</th>
              <th>
                <span className="th-inner">
                  <span>State</span>
                  <InfoMarker
                    label="State column"
                    description="Controlled lifecycle state enforced by InstanceStateMachine."
                  />
                </span>
              </th>
              <th>
                <span className="th-inner">
                  <span>Quota Load</span>
                  <InfoMarker
                    label="Quota Load column"
                    description="Percentage of account vCPU quota consumed by this instance."
                  />
                </span>
              </th>
              <th>Updated</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ padding: "40px 16px", textAlign: "center", color: "var(--color-text-muted)" }}>
                  {instances.length === 0
                    ? "No instances provisioned yet. Use Provision Instance above to launch your first VM."
                    : "No instances match the active filters."}
                </td>
              </tr>
            ) : (
              filtered.map((vm) => {
                const regionInfo = getRegionInfo(vm.region);
                const planObj = plansById[vm.plan_id];
                const vcpuCount = planObj?.vcpu ?? vm.vcpu ?? 2;
                const ramGb = planObj?.ram_gb ?? vm.ram_gb ?? 4;
                const planLabel = planObj?.name || vm.plan_name || "standard-2";
                const quotaPct =
                  vm.status === "TERMINATED"
                    ? 0
                    : Math.min(100, Math.round((vcpuCount / Math.max(1, usage.max_vcpu)) * 100));
                const st = STATUS_STYLE_MAP[vm.status] || STATUS_STYLE_MAP.STOPPED;
                const isDanger = vm.status === "FAILED" || vm.status === "TERMINATING";

                return (
                  <tr key={vm.id}>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <button
                          type="button"
                          onClick={() => onInspect(vm)}
                          style={{
                            background: "transparent",
                            border: "none",
                            padding: 0,
                            textAlign: "left",
                            color: "var(--color-text)",
                            fontWeight: 500,
                          }}
                        >
                          {vm.name}
                        </button>
                        <span className="mono t-micro" style={{ color: "var(--color-text-muted)" }}>
                          {formatShortId(vm.id)}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <FlagIcon code={regionInfo.flagCode} label={regionInfo.country} />
                        <span>{vm.region}</span>
                      </div>
                    </td>

                    <td>
                      <span className="chip-lilac">
                        {planLabel} · {vcpuCount}C/{ramGb}G
                      </span>
                    </td>

                    <td style={{ color: "var(--color-text-muted)" }}>{vm.image}</td>

                    <td className="mono t-micro" style={{ color: vm.ip_address ? "var(--color-text)" : "var(--color-text-muted)" }}>
                      {vm.ip_address || "—"}
                    </td>

                    <td>
                      <span className={`state-tag ${st.cls}`}>
                        <span className={`dot ${st.dot}`} />
                        <span>{st.label}</span>
                      </span>
                    </td>

                    <td>
                      <div className="load-cell">
                        <div className="load-meta">
                          <span>{vcpuCount} vCPU</span>
                          <span>{quotaPct}%</span>
                        </div>
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${isDanger ? "progress-fill--danger" : vm.status === "RUNNING" ? "" : "progress-fill--soft"}`}
                            style={{ width: `${quotaPct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="t-micro" style={{ color: "var(--color-text-muted)" }}>
                      {formatTimestamp(vm.updated_at)}
                    </td>

                    <td style={{ textAlign: "right" }}>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="row-btn"
                          onClick={() => onInspect(vm)}
                        >
                          Inspect
                        </button>
                        {isAuthenticated && vm.status === "STOPPED" && (
                          <button
                            type="button"
                            className="row-btn row-btn--primary"
                            disabled={busyId === vm.id}
                            onClick={() => triggerAction(vm.id, "start")}
                          >
                            Start
                          </button>
                        )}
                        {isAuthenticated && vm.status === "RUNNING" && (
                          <>
                            <button
                              type="button"
                              className="row-btn"
                              disabled={busyId === vm.id}
                              onClick={() => triggerAction(vm.id, "stop")}
                            >
                              Stop
                            </button>
                            <button
                              type="button"
                              className="row-btn row-btn--primary"
                              disabled={busyId === vm.id}
                              onClick={() => triggerAction(vm.id, "restart")}
                            >
                              Restart
                            </button>
                          </>
                        )}
                        {isAuthenticated &&
                          vm.status !== "TERMINATED" &&
                          vm.status !== "TERMINATING" && (
                            <button
                              type="button"
                              className="row-btn row-btn--danger"
                              disabled={busyId === vm.id}
                              onClick={() => triggerAction(vm.id, "terminate")}
                            >
                              Terminate
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

import React, { useState } from "react";
import { Copy, Check, KeyRound, ExternalLink } from "lucide-react";
import { backendUrl } from "../api/client";
import { InfoMarker } from "./Icons";

export default function AccessKeysView({
  usage,
  plans,
  healthState,
  isAuthenticated,
  onCreateApiKey,
  onOpenAuth,
}) {
  const [keyName, setKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState(null);
  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!keyName.trim() || creating) return;
    setCreating(true);
    try {
      const res = await onCreateApiKey(keyName.trim());
      if (res) {
        setCreatedKey(res);
        setKeyName("");
      }
    } finally {
      setCreating(false);
    }
  }

  function handleCopy() {
    if (!createdKey?.key) return;
    navigator.clipboard?.writeText(createdKey.key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const quotaRows = [
    { label: "Instances", used: usage.instance_count, max: usage.max_instances, unit: "" },
    { label: "vCPU Cores", used: usage.total_vcpu, max: usage.max_vcpu, unit: " vCPU" },
    { label: "Memory", used: usage.total_ram_gb, max: usage.max_ram_gb, unit: " GB" },
  ];

  return (
    <div style={{ display: "grid", gap: "var(--space-6)" }}>
      {/* Top 2-column grid: Quotas & API Keys */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "var(--space-6)",
        }}
      >
        <section className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h2 className="t-card-title">Tenant Quota Envelope</h2>
            <InfoMarker
              label="Tenant quota info"
              description="Hard resource ceilings enforced per user before queuing provisioning jobs."
            />
          </div>

          <div style={{ display: "grid", gap: 16 }}>
            {quotaRows.map((q) => {
              const pct = Math.min(100, Math.round((q.used / Math.max(1, q.max)) * 100));
              const isCritical = pct >= 90;
              return (
                <div key={q.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                    <span style={{ color: "var(--color-text-muted)" }}>{q.label}</span>
                    <span className="tabular-nums">
                      {q.used} / {q.max}
                      {q.unit} ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track" style={{ height: 6 }}>
                    <div
                      className={`progress-fill ${isCritical ? "progress-fill--danger" : ""}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 24,
              paddingTop: 16,
              borderTop: "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div className="t-meta" style={{ color: "var(--color-text-muted)" }}>
                Readiness Probe
              </div>
              <div className="t-micro" style={{ marginTop: 4 }}>
                {healthState.detail}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <a href={backendUrl("/metrics")} target="_blank" rel="noreferrer" className="utility-btn">
                <span>Prometheus</span>
                <ExternalLink size={12} />
              </a>
              <a href={backendUrl("/redoc")} target="_blank" rel="noreferrer" className="utility-btn">
                <span>ReDoc</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </section>

        <section className="card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h2 className="t-card-title">Programmatic API Keys</h2>
            <InfoMarker
              label="Programmatic API keys info"
              description="Generate X-API-Key credentials for CLI automation and CI/CD provisioning."
            />
          </div>

          {!isAuthenticated ? (
            <div className="card-strong" style={{ padding: 20 }}>
              <p className="t-body" style={{ fontSize: 14, marginBottom: 14 }}>
                Sign in with an operator account to issue scoped <code className="mono">X-API-Key</code> tokens.
              </p>
              <button type="button" className="utility-btn utility-btn-primary" onClick={onOpenAuth}>
                <KeyRound size={14} />
                <span>Sign In to Issue Keys</span>
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10 }}>
                <input
                  type="text"
                  className="field-input"
                  style={{ flex: 1 }}
                  required
                  maxLength={100}
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="ci-deploy-runner"
                />
                <button
                  type="submit"
                  className="utility-btn utility-btn-primary"
                  style={{ height: 36 }}
                  disabled={creating}
                >
                  <KeyRound size={14} />
                  <span>{creating ? "Generating…" : "Create Key"}</span>
                </button>
              </form>

              {createdKey && (
                <div
                  className="card-strong"
                  style={{
                    marginTop: 16,
                    padding: 14,
                    borderColor: "var(--color-action)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span className="t-meta" style={{ color: "var(--color-action-soft)" }}>
                      Key Created · {createdKey.name} (shown once)
                    </span>
                    <button type="button" className="row-btn" onClick={handleCopy}>
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                      <span style={{ marginLeft: 4 }}>{copied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <code className="mono t-micro" style={{ wordBreak: "break-all", color: "var(--color-text)" }}>
                    {createdKey.key}
                  </code>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Plans Catalog Table */}
      <section className="table-shell" style={{ marginBottom: 0 }}>
        <div className="table-toolbar">
          <div className="section-title-group">
            <h2 className="t-card-title">Compute Plan Catalog</h2>
            <span className="chip-lilac">{plans.length} profiles</span>
          </div>
          <span className="t-micro" style={{ color: "var(--color-text-muted)" }}>
            GET /api/v1/plans
          </span>
        </div>
        <div className="table-scroll">
          <table className="ops-table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>vCPU</th>
                <th>Memory</th>
                <th>NVMe Disk</th>
                <th>Hourly Rate</th>
                <th>Monthly Est. (730h)</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id || p.name}>
                  <td>
                    <span className="chip-lilac">{p.name}</span>
                  </td>
                  <td className="tabular-nums">{p.vcpu} vCPU</td>
                  <td className="tabular-nums">{p.ram_gb} GB</td>
                  <td className="tabular-nums">{p.disk_gb} GB</td>
                  <td className="mono t-micro">${Number(p.price_per_hour).toFixed(4)} / hr</td>
                  <td className="mono t-micro" style={{ color: "var(--color-action-soft)" }}>
                    ${(Number(p.price_per_hour) * 730).toFixed(2)} / mo
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

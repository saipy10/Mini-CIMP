import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { IMAGE_OPTIONS, PRIMARY_REGIONS, getRegionInfo } from "../utils/networkData";

export default function LaunchPanel({ plans, onCreateInstance, onClose }) {
  const [name, setName] = useState("");
  const [region, setRegion] = useState(PRIMARY_REGIONS[0]);
  const [plan, setPlan] = useState(plans[0]?.name || "standard-2");
  const [image, setImage] = useState(IMAGE_OPTIONS[0]);
  const [submitting, setSubmitting] = useState(false);

  const effectivePlan =
    plans.some((p) => p.name === plan) ? plan : plans[0]?.name || "standard-2";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onCreateInstance({
        name: name.trim(),
        region,
        plan: effectivePlan,
        image,
      });
      if (ok) {
        setName("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" style={{ marginBottom: "var(--space-6)" }} aria-label="Provision new instance">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "var(--space-4)",
        }}
      >
        <div>
          <h2 className="t-card-title">Provision Virtual Machine</h2>
          <p className="t-micro" style={{ color: "var(--color-text-muted)", marginTop: 4 }}>
            Dispatches an idempotent 202 Accepted job to the Celery provisioning worker.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="utility-btn"
            onClick={onClose}
            aria-label="Close provision panel"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field-group">
          <label className="field-label" htmlFor="vm-name-input">
            Instance Name
          </label>
          <input
            id="vm-name-input"
            type="text"
            className="field-input"
            required
            maxLength={128}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="edge-worker-01"
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="vm-region-select">
            Region
          </label>
          <select
            id="vm-region-select"
            className="field-select"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            {PRIMARY_REGIONS.map((code) => {
              const info = getRegionInfo(code);
              return (
                <option key={code} value={code}>
                  {code} — {info.country}
                </option>
              );
            })}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="vm-plan-select">
            Compute Plan
          </label>
          <select
            id="vm-plan-select"
            className="field-select"
            value={effectivePlan}
            onChange={(e) => setPlan(e.target.value)}
          >
            {plans.map((p) => (
              <option key={p.id || p.name} value={p.name}>
                {p.name} ({p.vcpu} vCPU · {p.ram_gb} GB · ${Number(p.price_per_hour).toFixed(3)}/h)
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="vm-image-select">
            Base Image
          </label>
          <select
            id="vm-image-select"
            className="field-select"
            value={image}
            onChange={(e) => setImage(e.target.value)}
          >
            {IMAGE_OPTIONS.map((img) => (
              <option key={img} value={img}>
                {img}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="utility-btn utility-btn-primary"
          style={{ height: 36, padding: "0 18px", justifyContent: "center" }}
          disabled={submitting}
        >
          <Plus size={14} />
          <span>{submitting ? "Queuing…" : "Provision VM"}</span>
        </button>
      </form>
    </section>
  );
}

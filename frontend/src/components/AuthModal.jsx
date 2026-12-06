import React, { useState } from "react";
import { X } from "lucide-react";

export default function AuthModal({ isOpen, onClose, onAuthenticate }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onAuthenticate(mode, email.trim(), password);
      setPassword("");
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-panel">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div>
            <h2 id="auth-modal-title" className="t-card-title">
              Operator Authentication
            </h2>
            <p className="t-micro" style={{ color: "var(--color-text-muted)", marginTop: 4 }}>
              JWT session against /api/v1/auth
            </p>
          </div>
          <button type="button" className="utility-btn" onClick={onClose} aria-label="Close sign in dialog">
            <X size={14} />
          </button>
        </div>

        <div className="segmented" style={{ width: "100%", marginBottom: 18 }}>
          <button
            type="button"
            className={`segmented-btn ${mode === "login" ? "active" : ""}`}
            style={{ flex: 1, padding: "7px 12px" }}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === "register" ? "active" : ""}`}
            style={{ flex: 1, padding: "7px 12px" }}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="alert-banner alert-banner--error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Operator Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@minicimp.local"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="auth-password">
              Password {mode === "register" ? "(min 8 characters)" : ""}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="utility-btn utility-btn-primary"
            style={{ height: 38, justifyContent: "center", marginTop: 4 }}
            disabled={submitting}
          >
            {submitting
              ? "Authenticating…"
              : mode === "login"
                ? "Sign In"
                : "Register & Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

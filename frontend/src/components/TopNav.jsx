import React, { useEffect, useRef } from "react";
import { Search, ExternalLink, LogOut, UserCheck, ShieldAlert } from "lucide-react";
import { backendUrl } from "../api/client";
import { BrandMark } from "./Icons";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "instances", label: "Instances" },
  { id: "topology", label: "Topology" },
  { id: "access", label: "Access & Keys" },
];

export default function TopNav({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  healthState,
  isAuthenticated,
  userEmail,
  onOpenAuth,
  onLogout,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const healthDotClass =
    healthState.status === "ok"
      ? "dot-action"
      : healthState.status === "checking" || healthState.status === "degraded"
        ? "dot-muted"
        : "dot-danger";

  const healthLabel =
    healthState.status === "ok"
      ? "API Online"
      : healthState.status === "degraded"
        ? "DB Offline"
        : healthState.status === "checking"
          ? "Checking"
          : "API Offline";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <a
            href="#overview"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              onTabChange("overview");
            }}
          >
            <BrandMark />
            <span>Mini CIMP</span>
          </a>

          <nav className="nav-links" aria-label="Primary dashboard sections">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${activeTab === item.id ? "active" : ""}`}
                onClick={() => onTabChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="topbar-right">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              ref={inputRef}
              type="text"
              className="search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter instances, ID, region…"
              aria-label="Filter instances, ID, or region"
            />
            <span className="search-kbd">/</span>
          </div>

          <div className="health-pill" title={`Control plane readiness: ${healthState.detail}`}>
            <span className={`dot ${healthDotClass}`} />
            <span>{healthLabel}</span>
          </div>

          <a
            href={backendUrl("/docs")}
            target="_blank"
            rel="noreferrer"
            className="utility-btn"
            title="Open FastAPI Swagger documentation"
          >
            <span>Docs</span>
            <ExternalLink size={12} />
          </a>

          {isAuthenticated ? (
            <button
              type="button"
              className="utility-btn"
              onClick={onLogout}
              title={userEmail ? `Signed in as ${userEmail}` : "Sign out"}
            >
              <UserCheck size={14} color="#66AEFF" />
              <span style={{ maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis" }}>
                {userEmail || "Operator"}
              </span>
              <LogOut size={13} color="#A3A3A3" />
            </button>
          ) : (
            <button
              type="button"
              className="utility-btn utility-btn-primary"
              onClick={onOpenAuth}
            >
              <ShieldAlert size={14} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function BrandMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" stroke="#2B2B2B" strokeWidth="1.5" fill="#161616" />
      <path
        d="M7.2 12C7.2 9.9 8.8 8.4 10.7 8.4C12.2 8.4 13.3 9.4 14.3 11L15.1 12.3C15.9 13.6 16.7 14.3 17.7 14.3C18.9 14.3 19.8 13.4 19.8 12C19.8 10.6 18.9 9.7 17.7 9.7C16.7 9.7 15.9 10.4 15.1 11.7"
        stroke="#0073F5"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="12" r="2.2" stroke="#FFFFFF" strokeWidth="1.6" />
    </svg>
  );
}

export function FlagIcon({ code, label }) {
  const title = label || code;
  if (code === "US") {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
        <rect width="16" height="11" rx="1.5" fill="#1b3b6f" />
        <rect x="6" y="0" width="10" height="1.8" fill="#b22234" />
        <rect x="6" y="3.6" width="10" height="1.8" fill="#b22234" />
        <rect x="0" y="7.2" width="16" height="1.8" fill="#b22234" />
        <rect x="6" y="1.8" width="10" height="1.8" fill="#e5e7eb" />
        <rect x="6" y="5.4" width="10" height="1.8" fill="#e5e7eb" />
        <rect x="0" y="9" width="16" height="2" rx="0.5" fill="#e5e7eb" />
      </svg>
    );
  }
  if (code === "IN") {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
        <rect width="16" height="3.7" rx="0.5" fill="#e07a2e" />
        <rect y="3.7" width="16" height="3.6" fill="#f3f4f6" />
        <rect y="7.3" width="16" height="3.7" rx="0.5" fill="#1f7a4c" />
        <circle cx="8" cy="5.5" r="1.2" fill="#0073F5" />
      </svg>
    );
  }
  if (code === "IE") {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
        <rect width="5.3" height="11" rx="0.5" fill="#169b62" />
        <rect x="5.3" width="5.4" height="11" fill="#f3f4f6" />
        <rect x="10.7" width="5.3" height="11" rx="0.5" fill="#ff883e" />
      </svg>
    );
  }
  if (code === "DE") {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
        <rect width="16" height="3.7" fill="#111111" />
        <rect y="3.7" width="16" height="3.6" fill="#dd0000" />
        <rect y="7.3" width="16" height="3.7" fill="#ffce00" />
      </svg>
    );
  }
  if (code === "JP") {
    return (
      <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
        <rect width="16" height="11" rx="1.5" fill="#f3f4f6" />
        <circle cx="8" cy="5.5" r="2.7" fill="#bc002d" />
      </svg>
    );
  }
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" aria-label={title} role="img">
      <rect width="16" height="11" rx="1.5" fill="#2B2B2B" />
      <circle cx="8" cy="5.5" r="2.4" stroke="#66AEFF" strokeWidth="1" fill="none" />
    </svg>
  );
}

export function InfoMarker({ label, description }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open || !btnRef.current) return;

    const updatePosition = () => {
      if (!btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      const width = 220;
      const margin = 8;
      const left = Math.min(
        Math.max(rect.left + rect.width / 2, width / 2 + margin),
        window.innerWidth - width / 2 - margin
      );
      const showBelow = rect.top < 110;
      setCoords({
        left,
        top: showBelow ? rect.bottom + 8 : rect.top - 8,
        showBelow,
      });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open]);

  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <button
        ref={btnRef}
        type="button"
        className="info-marker"
        aria-label={label}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
      >
        i
      </button>
      {open &&
        coords &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              transform: coords.showBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
              width: "220px",
              padding: "8px 10px",
              backgroundColor: "#161616",
              border: "1px solid #333333",
              borderRadius: "6px",
              color: "#FFFFFF",
              fontSize: "12px",
              lineHeight: "1.4",
              fontWeight: 400,
              textTransform: "none",
              whiteSpace: "normal",
              zIndex: 1000,
              pointerEvents: "none",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.45)",
            }}
          >
            {description}
          </span>,
          document.body
        )}
    </span>
  );
}

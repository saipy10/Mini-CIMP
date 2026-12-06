export const REGION_META = {
  "us-east": {
    code: "us-east",
    label: "US East (Virginia)",
    country: "United States",
    flagCode: "US",
    coords: { x: 258, y: 162 },
    subnets: 4,
    latencyMs: 18,
  },
  "eu-west": {
    code: "eu-west",
    label: "EU West (Dublin)",
    country: "Ireland",
    flagCode: "IE",
    coords: { x: 462, y: 124 },
    subnets: 3,
    latencyMs: 26,
  },
  "ap-south": {
    code: "ap-south",
    label: "AP South (Mumbai)",
    country: "India",
    flagCode: "IN",
    coords: { x: 678, y: 204 },
    subnets: 3,
    latencyMs: 31,
  },
  "eu-central": {
    code: "eu-central",
    label: "EU Central (Frankfurt)",
    country: "Germany",
    flagCode: "DE",
    coords: { x: 506, y: 132 },
    subnets: 2,
    latencyMs: 22,
  },
  "ap-northeast": {
    code: "ap-northeast",
    label: "AP Northeast (Tokyo)",
    country: "Japan",
    flagCode: "JP",
    coords: { x: 828, y: 166 },
    subnets: 2,
    latencyMs: 38,
  },
};

export const PRIMARY_REGIONS = ["ap-south", "us-east", "eu-west"];

export const IMAGE_OPTIONS = [
  "ubuntu-24.04",
  "debian-12",
  "alpine-3.20",
];

export const FALLBACK_PLANS = [
  { id: "fallback-1", name: "micro-1", vcpu: 1, ram_gb: 2, disk_gb: 20, price_per_hour: "0.0150" },
  { id: "fallback-2", name: "standard-2", vcpu: 2, ram_gb: 4, disk_gb: 40, price_per_hour: "0.0350" },
  { id: "fallback-3", name: "compute-4", vcpu: 4, ram_gb: 8, disk_gb: 80, price_per_hour: "0.0700" },
  { id: "fallback-4", name: "memory-8", vcpu: 8, ram_gb: 32, disk_gb: 160, price_per_hour: "0.1450" },
];

export function getRegionInfo(region) {
  return (
    REGION_META[region] || {
      code: region,
      label: region,
      country: region,
      flagCode: "UN",
      coords: { x: 500, y: 180 },
      subnets: 1,
      latencyMs: 35,
    }
  );
}

export function formatShortId(id) {
  if (!id) return "—";
  const parts = String(id).split("-");
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 6)}…${parts[parts.length - 1].slice(-4)}`;
  }
  return String(id).slice(0, 10);
}

export function formatTimestamp(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "—";
  }
}

export function buildSeries(baseValue, range, variance = 0.14, seed = 1) {
  const counts = { "1H": 18, "24H": 24, "7D": 21, "30D": 30 };
  const n = counts[range] || 24;
  const safeBase = Math.max(0, Number(baseValue) || 0);
  const points = [];
  for (let i = 0; i < n; i++) {
    const wave =
      Math.sin((i + seed * 3) * 0.55) * 0.55 +
      Math.cos((i + seed) * 0.31) * 0.45;
    const trend = (i / Math.max(1, n - 1) - 0.5) * 0.25;
    const factor = 1 + (wave * variance) + (trend * variance);
    const val = i === n - 1 ? safeBase : Math.max(0, safeBase * factor);
    points.push(Number(val.toFixed(2)));
  }
  return points;
}

export function getRangeLabels(range) {
  if (range === "1H") return ["-60m", "-45m", "-30m", "-15m", "Now"];
  if (range === "24H") return ["00:00", "06:00", "12:00", "18:00", "Now"];
  if (range === "7D") return ["-6d", "-4d", "-2d", "-1d", "Today"];
  return ["-30d", "-21d", "-14d", "-7d", "Today"];
}

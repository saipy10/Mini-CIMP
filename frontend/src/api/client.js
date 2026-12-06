const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const TOKEN_KEY = "minicimp_token";
const EMAIL_KEY = "minicimp_user_email";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setSession(token, email) {
  localStorage.setItem(TOKEN_KEY, token);
  if (email) {
    localStorage.setItem(EMAIL_KEY, email);
  }
}

export function getUserEmail() {
  return localStorage.getItem(EMAIL_KEY) || "";
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token && !headers.Authorization && !headers["X-API-Key"]) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    const err = new Error(payload.detail || "Authentication required.");
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    const detail =
      typeof payload.detail === "string"
        ? payload.detail
        : Array.isArray(payload.detail)
          ? payload.detail.map((d) => d.msg).join(", ")
          : `Request failed (${response.status})`;
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  return payload;
}

export const api = {
  health: () => apiRequest("/health"),
  ready: () => apiRequest("/ready"),
  register: (email, password) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email, password) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  createApiKey: (name) =>
    apiRequest("/auth/api-keys", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  getPlans: () => apiRequest("/plans"),
  getUsage: () => apiRequest("/account/usage"),
  listInstances: (params = {}) => {
    const search = new URLSearchParams();
    if (params.limit) search.set("limit", String(params.limit));
    if (params.offset) search.set("offset", String(params.offset));
    if (params.status) search.set("status", params.status);
    if (params.region) search.set("region", params.region);
    const qs = search.toString();
    return apiRequest(`/instances${qs ? `?${qs}` : ""}`);
  },
  getInstance: (id) => apiRequest(`/instances/${id}`),
  createInstance: (data) =>
    apiRequest("/instances", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify(data),
    }),
  instanceAction: (id, action) => {
    if (action === "terminate") {
      return apiRequest(`/instances/${id}`, { method: "DELETE" });
    }
    return apiRequest(`/instances/${id}/${action}`, { method: "POST" });
  },
  getJob: (jobId) => apiRequest(`/jobs/${jobId}`),
};

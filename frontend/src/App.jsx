import React, { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { api, clearSession, getToken, getUserEmail, setSession } from "./api/client";
import TopNav from "./components/TopNav";
import HeroSummary from "./components/HeroSummary";
import LaunchPanel from "./components/LaunchPanel";
import InstancesTable from "./components/InstancesTable";
import MetricCardsGrid from "./components/MetricCardsGrid";
import TopologyPanel from "./components/TopologyPanel";
import AccessKeysView from "./components/AccessKeysView";
import AuthModal from "./components/AuthModal";
import InstanceDetailModal from "./components/InstanceDetailModal";
import { FALLBACK_PLANS } from "./utils/networkData";

const PREVIEW_INSTANCES = [
  {
    id: "7f4a21c0-9b3e-4d1a-8e20-112233445501",
    plan_id: "fallback-3",
    plan_name: "compute-4",
    vcpu: 4,
    ram_gb: 8,
    name: "edge-ingress-mum-01",
    region: "ap-south",
    image: "ubuntu-24.04",
    status: "RUNNING",
    provider_id: "mock-vm-ap-01",
    ip_address: "10.24.18.104",
    version: 3,
    updated_at: new Date().toISOString(),
  },
  {
    id: "3c8e9012-4a5b-4c6d-9f11-889900112202",
    plan_id: "fallback-2",
    plan_name: "standard-2",
    vcpu: 2,
    ram_gb: 4,
    name: "api-worker-iad-02",
    region: "us-east",
    image: "debian-12",
    status: "RUNNING",
    provider_id: "mock-vm-us-02",
    ip_address: "10.12.44.19",
    version: 2,
    updated_at: new Date().toISOString(),
  },
  {
    id: "9a1d55e8-2f7c-4b8e-a101-556677889903",
    plan_id: "fallback-2",
    plan_name: "standard-2",
    vcpu: 2,
    ram_gb: 4,
    name: "cache-relay-dub-01",
    region: "eu-west",
    image: "alpine-3.20",
    status: "PROVISIONING",
    provider_id: null,
    ip_address: null,
    version: 1,
    updated_at: new Date().toISOString(),
  },
  {
    id: "5b2c771a-6d4e-4119-b202-445566778804",
    plan_id: "fallback-1",
    plan_name: "micro-1",
    vcpu: 1,
    ram_gb: 2,
    name: "batch-runner-iad-03",
    region: "us-east",
    image: "ubuntu-24.04",
    status: "STOPPED",
    provider_id: "mock-vm-us-03",
    ip_address: "10.12.44.87",
    version: 4,
    updated_at: new Date().toISOString(),
  },
];

const DEFAULT_USAGE = {
  instance_count: 4,
  max_instances: 5,
  total_vcpu: 9,
  max_vcpu: 16,
  total_ram_gb: 18,
  max_ram_gb: 32,
};

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [launchOpen, setLaunchOpen] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getToken()));
  const [userEmail, setUserEmail] = useState(() => getUserEmail());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [instances, setInstances] = useState(PREVIEW_INSTANCES);
  const [usage, setUsage] = useState(DEFAULT_USAGE);
  const [healthState, setHealthState] = useState({ status: "checking", detail: "Connecting…" });

  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const [jobsByInstance, setJobsByInstance] = useState({});
  const [inspectedId, setInspectedId] = useState(null);

  const plansById = useMemo(() => {
    const map = {};
    for (const p of plans) {
      map[p.id] = p;
    }
    return map;
  }, [plans]);

  const showNotice = useCallback((message, type = "info") => {
    setBanner({ message, type });
  }, []);

  const refreshHealthAndPlans = useCallback(async () => {
    try {
      const h = await api.health();
      let detail = `status=${h.status}`;
      let statusValue = "ok";
      try {
        const r = await api.ready();
        detail = `db=${r.database}, redis=${r.redis}`;
      } catch (readyErr) {
        statusValue = "degraded";
        detail = readyErr?.message
          ? `DB unavailable: ${readyErr.message}`
          : "health=ok (database readiness degraded)";
      }
      setHealthState({ status: statusValue, detail });
    } catch {
      setHealthState({ status: "offline", detail: "Backend unreachable" });
    }

    try {
      const fetchedPlans = await api.getPlans();
      if (Array.isArray(fetchedPlans) && fetchedPlans.length > 0) {
        setPlans(fetchedPlans);
      }
    } catch {
      // Keep fallback plans when backend is offline or unseeded
    }
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setIsAuthenticated(false);
    setUserEmail("");
    setInstances(PREVIEW_INSTANCES);
    setUsage(DEFAULT_USAGE);
    setLaunchOpen(false);
  }, []);

  const refreshLiveControlPlane = useCallback(async () => {
    if (!getToken()) return;
    setLoading(true);
    try {
      const [nextUsage, nextInstances] = await Promise.all([
        api.getUsage(),
        api.listInstances({ limit: 100 }),
      ]);
      setUsage(nextUsage);
      setInstances(nextInstances);
    } catch (err) {
      if (err.status === 401) {
        handleLogout();
        showNotice("Session expired. Please sign in again.", "error");
      } else {
        showNotice(err.message || "Failed to synchronize control plane.", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [handleLogout, showNotice]);

  useEffect(() => {
    refreshHealthAndPlans();
    if (isAuthenticated) {
      refreshLiveControlPlane();
    }
  }, [isAuthenticated, refreshHealthAndPlans, refreshLiveControlPlane]);

  useEffect(() => {
    if (healthState.status !== "offline" && healthState.status !== "degraded") {
      return undefined;
    }
    const retryTimer = setInterval(() => {
      refreshHealthAndPlans();
    }, 10000);
    return () => clearInterval(retryTimer);
  }, [healthState.status, refreshHealthAndPlans]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const timer = setInterval(() => {
      refreshLiveControlPlane();
    }, 3500);
    return () => clearInterval(timer);
  }, [isAuthenticated, refreshLiveControlPlane]);

  async function handleAuthenticate(mode, email, password) {
    if (mode === "register") {
      await api.register(email, password);
    }
    const tokenRes = await api.login(email, password);
    setSession(tokenRes.access_token, email);
    setUserEmail(email);
    setIsAuthenticated(true);
    showNotice(
      mode === "register"
        ? `Registered and signed in as ${email}.`
        : `Authenticated as ${email}.`,
      "info"
    );
  }

  function recordJob(instanceId, jobId, operation) {
    if (!jobId) return;
    setJobsByInstance((prev) => {
      const existing = prev[instanceId] || [];
      return {
        ...prev,
        [instanceId]: [
          { id: jobId, operation, status: "QUEUED", error_message: null },
          ...existing,
        ].slice(0, 6),
      };
    });

    // Poll the dispatched job status a few times
    let attempts = 0;
    const poll = setInterval(async () => {
      attempts += 1;
      try {
        const job = await api.getJob(jobId);
        setJobsByInstance((prev) => {
          const list = prev[instanceId] || [];
          return {
            ...prev,
            [instanceId]: list.map((item) => (item.id === jobId ? job : item)),
          };
        });
        if (job.status === "COMPLETED" || job.status === "FAILED" || attempts >= 10) {
          clearInterval(poll);
        }
      } catch {
        clearInterval(poll);
      }
    }, 1500);
  }

  async function handleCreateInstance(payload) {
    try {
      const res = await api.createInstance(payload);
      recordJob(res.instance_id, res.job_id, "PROVISION");
      showNotice(`${res.message} (Job ${res.job_id.slice(0, 8)}…)`, "info");
      await refreshLiveControlPlane();
      return true;
    } catch (err) {
      showNotice(err.message || "Failed to provision instance.", "error");
      return false;
    }
  }

  async function handleInstanceAction(instanceId, action) {
    try {
      const res = await api.instanceAction(instanceId, action);
      recordJob(instanceId, res.job_id, action.toUpperCase());
      showNotice(res.message, "info");
      await refreshLiveControlPlane();
    } catch (err) {
      showNotice(err.message || `Action ${action} failed.`, "error");
    }
  }

  async function handleCreateApiKey(name) {
    try {
      const res = await api.createApiKey(name);
      showNotice(`API key "${res.name}" generated.`, "info");
      return res;
    } catch (err) {
      showNotice(err.message || "Failed to create API key.", "error");
      return null;
    }
  }

  const inspectedInstance = useMemo(
    () => instances.find((vm) => vm.id === inspectedId) || null,
    [instances, inspectedId]
  );

  function handleRegionJump(regionCode) {
    setRegionFilter(regionCode);
    setActiveTab("instances");
  }

  return (
    <div className="app-shell">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        healthState={healthState}
        isAuthenticated={isAuthenticated}
        userEmail={userEmail}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="main-container">
        {banner && (
          <div
            className={`alert-banner ${
              banner.type === "error" ? "alert-banner--error" : "alert-banner--info"
            }`}
            role="status"
          >
            <span>{banner.message}</span>
            <button
              type="button"
              className="row-btn"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {activeTab === "overview" && (
          <>
            <HeroSummary
              instances={instances}
              usage={usage}
              isAuthenticated={isAuthenticated}
              loading={loading}
              onRefresh={() => {
                refreshHealthAndPlans();
                if (isAuthenticated) refreshLiveControlPlane();
              }}
              onToggleLaunch={() => setLaunchOpen((v) => !v)}
              launchOpen={launchOpen}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSelectRegion={(code) => {
                setRegionFilter(code);
              }}
            />

            {isAuthenticated && launchOpen && (
              <LaunchPanel
                plans={plans}
                onCreateInstance={handleCreateInstance}
                onClose={() => setLaunchOpen(false)}
              />
            )}

            <InstancesTable
              instances={instances}
              plansById={plansById}
              usage={usage}
              searchQuery={searchQuery}
              regionFilter={regionFilter}
              onRegionFilterChange={setRegionFilter}
              isAuthenticated={isAuthenticated}
              onAction={handleInstanceAction}
              onInspect={(vm) => setInspectedId(vm.id)}
            />

            <MetricCardsGrid
              instances={instances}
              usage={usage}
              plansById={plansById}
            />
          </>
        )}

        {activeTab === "instances" && (
          <>
            {isAuthenticated ? (
              <LaunchPanel plans={plans} onCreateInstance={handleCreateInstance} />
            ) : (
              <div className="card" style={{ marginBottom: "var(--space-6)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <h2 className="t-card-title">Operator Session Required</h2>
                  <p className="t-body" style={{ fontSize: 14, marginTop: 4 }}>
                    Authenticate to provision new VMs or trigger lifecycle transitions against PostgreSQL and Celery workers.
                  </p>
                </div>
                <button
                  type="button"
                  className="utility-btn utility-btn-primary"
                  onClick={() => setAuthModalOpen(true)}
                >
                  Sign In / Register
                </button>
              </div>
            )}

            <InstancesTable
              instances={instances}
              plansById={plansById}
              usage={usage}
              searchQuery={searchQuery}
              regionFilter={regionFilter}
              onRegionFilterChange={setRegionFilter}
              isAuthenticated={isAuthenticated}
              onAction={handleInstanceAction}
              onInspect={(vm) => setInspectedId(vm.id)}
            />
          </>
        )}

        {activeTab === "topology" && (
          <TopologyPanel
            instances={instances}
            usage={usage}
            onInspectRegion={handleRegionJump}
          />
        )}

        {activeTab === "access" && (
          <AccessKeysView
            usage={usage}
            plans={plans}
            healthState={healthState}
            isAuthenticated={isAuthenticated}
            onCreateApiKey={handleCreateApiKey}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticate={handleAuthenticate}
      />

      <InstanceDetailModal
        instance={inspectedInstance}
        plan={inspectedInstance ? plansById[inspectedInstance.plan_id] : null}
        recentJobs={inspectedInstance ? jobsByInstance[inspectedInstance.id] || [] : []}
        isAuthenticated={isAuthenticated}
        onClose={() => setInspectedId(null)}
        onAction={handleInstanceAction}
      />
    </div>
  );
}

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  History,
  MessageSquare,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import {
  WorkspaceDropdown,
  WorkspaceNavTabs,
} from "@/components/common/WorkspaceNav";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { buttonClasses } from "@/components/ui/Button";
import {
  getAdminOverview,
  listAdminModels,
  listAdminProviders,
  listAdminUsers,
  listAuditLogs,
  updateAdminModel,
  updateAdminProvider,
} from "@/services/adminService";
import { ApiError } from "@/services/api";
import type {
  AdminModel,
  AdminModelUpdate,
  AdminOverviewResponse,
  AdminProvider,
  AdminProviderUpdate,
  AdminUserSummary,
  AuditLogItem,
  ProviderStatus,
} from "@/types/admin";

type AdminTab = "providers" | "models" | "users" | "audit";

const STATUS_OPTIONS: readonly ProviderStatus[] = [
  "operational",
  "degraded",
  "rate_limited",
  "quota_exhausted",
  "unavailable",
  "unknown",
];

function ToggleSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[2px] border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)]"
          : "border-[var(--border-hairline)] bg-[var(--bg-rail)]"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-[1px] transition-transform duration-150 ${
          checked
            ? "translate-x-4 bg-[var(--btn-primary-text)]"
            : "translate-x-0.5 bg-[var(--text-muted)]"
        }`}
      />
    </button>
  );
}

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("providers");
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [models, setModels] = useState<AdminModel[]>([]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const [ovRes, provRes, modRes, usrRes, audRes] = await Promise.all([
        getAdminOverview(),
        listAdminProviders(),
        listAdminModels(),
        listAdminUsers(100),
        listAuditLogs(50),
      ]);
      setOverview(ovRes);
      setProviders(provRes);
      setModels(modRes);
      setUsers(usrRes);
      setAuditLogs(audRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
      } else {
        setError(
          err instanceof Error ? err.message : "Failed to load admin console.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const refreshAuditsAndOverview = useCallback(async () => {
    try {
      const [ovRes, audRes] = await Promise.all([
        getAdminOverview(),
        listAuditLogs(50),
      ]);
      setOverview(ovRes);
      setAuditLogs(audRes);
    } catch {
      // Non-fatal background refresh
    }
  }, []);

  const handleUpdateProvider = async (
    providerId: string,
    payload: AdminProviderUpdate,
  ) => {
    setBusyId(providerId);
    setError(null);
    setSavedBanner(null);
    try {
      const updated = await updateAdminProvider(providerId, payload);
      setProviders((prev) =>
        prev.map((p) => (p.id === providerId ? updated : p)),
      );
      setSavedBanner(`Updated provider "${updated.name}".`);
      await refreshAuditsAndOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update provider.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateModel = async (
    modelId: string,
    payload: AdminModelUpdate,
  ) => {
    setBusyId(modelId);
    setError(null);
    setSavedBanner(null);
    try {
      const updated = await updateAdminModel(modelId, payload);
      setModels((prev) => prev.map((m) => (m.id === modelId ? updated : m)));
      setSavedBanner(`Updated model "${updated.display_name}".`);
      await refreshAuditsAndOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update model.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        m.display_name.toLowerCase().includes(q) ||
        m.provider_id.toLowerCase().includes(q),
    );
  }, [models, modelSearch]);

  if (forbidden) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 text-[var(--text-primary)]">
        <div className="corner-brackets w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 text-[var(--accent-error)]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl text-[var(--text-primary)]">
            403 — Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            The backend rejected this request because your account does not hold
            the admin role.
          </p>
          <Link
            to="/chat"
            className={buttonClasses({
              variant: "primary",
              brackets: true,
              className: "mt-6",
            })}
          >
            Back to Chat
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <Link to="/chat" aria-label="OmniChat Workspace">
            <OmniChatLogo size="sm" subtitle="Admin" />
          </Link>

          <WorkspaceNavTabs />

          <div className="flex items-center gap-2">
            <ThemeToggle iconOnly className="h-8 w-8" />

            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <WorkspaceDropdown isAdmin label="Navigate" />
            <UserAccountMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedBanner && (
          <div className="flex items-center gap-2 rounded-[2px] border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 p-3 text-xs text-[var(--accent-sage)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        {/* Overview KPI Grid */}
        {overview && (
          <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total Users",
                value: overview.total_users,
                icon: Users,
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Total Conversations",
                value: overview.total_conversations,
                icon: MessageSquare,
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Total Documents",
                value: overview.total_documents,
                icon: FileText,
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Requests (30d)",
                value: overview.total_requests_30d,
                icon: Activity,
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Recoveries (30d)",
                value: overview.recovery_events_30d,
                icon: RefreshCw,
                tone: "text-[var(--text-secondary)]",
              },
              {
                label: "Errors (30d)",
                value: overview.error_events_30d,
                icon: AlertCircle,
                tone: "text-[var(--accent-error)]",
              },
              {
                label: "Active Providers",
                value: overview.active_providers,
                icon: Server,
                tone: "text-[var(--accent-sage)]",
              },
              {
                label: "Active Models",
                value: overview.active_models,
                icon: Cpu,
                tone: "text-[var(--accent-sage)]",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <span>{kpi.label}</span>
                    <Icon className={`h-3.5 w-3.5 ${kpi.tone}`} />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                    {kpi.value.toLocaleString()}
                  </p>
                </div>
              );
            })}
          </section>
        )}

        {/* Tabbed Controls */}
        <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] pb-3.5">
            {(
              [
                {
                  id: "providers",
                  label: `Providers (${providers.length})`,
                  icon: Server,
                },
                {
                  id: "models",
                  label: `Models (${models.length})`,
                  icon: Database,
                },
                {
                  id: "users",
                  label: `Users (${users.length})`,
                  icon: Users,
                },
                {
                  id: "audit",
                  label: `Audit Logs (${auditLogs.length})`,
                  icon: History,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors duration-150 ${
                    active
                      ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {loading && providers.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Loading platform registry...
            </div>
          ) : (
            <>
              {/* Providers Tab */}
              {activeTab === "providers" && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                        <th className="py-2.5 pr-4 font-semibold">Provider</th>
                        <th className="py-2.5 pr-4 font-semibold">Mode</th>
                        <th className="py-2.5 pr-4 font-semibold">Base URL</th>
                        <th className="py-2.5 pr-4 font-semibold">Enabled</th>
                        <th className="py-2.5 font-semibold">Health Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {providers.map((p) => (
                        <tr key={p.id} className="hover:bg-[var(--bg-rail)]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[var(--text-primary)]">
                              {p.name}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--text-muted)]">
                              {p.id}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant="neutral">{p.access_mode}</Badge>
                          </td>
                          <td className="py-3 pr-4 font-mono text-[11px] text-[var(--text-secondary)]">
                            {p.base_url ?? "—"}
                          </td>
                          <td className="py-3 pr-4">
                            <ToggleSwitch
                              checked={p.is_enabled}
                              disabled={busyId === p.id}
                              label={`Toggle ${p.name} enabled`}
                              onChange={(next) =>
                                void handleUpdateProvider(p.id, {
                                  is_enabled: next,
                                })
                              }
                            />
                          </td>
                          <td className="py-3">
                            <select
                              aria-label={`Status for ${p.name}`}
                              value={p.status}
                              disabled={busyId === p.id}
                              onChange={(e) =>
                                void handleUpdateProvider(p.id, {
                                  status: e.target.value as ProviderStatus,
                                })
                              }
                              className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[11px] uppercase text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none disabled:opacity-50"
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Models Tab */}
              {activeTab === "models" && (
                <div className="space-y-4">
                  <div className="relative max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder="Search models by ID or provider..."
                      className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                          <th className="py-2.5 pr-4 font-semibold">Model</th>
                          <th className="py-2.5 pr-4 font-semibold">
                            Provider / Mode
                          </th>
                          <th className="py-2.5 pr-4 font-semibold">Enabled</th>
                          <th className="py-2.5 pr-4 font-semibold">
                            Free Tier
                          </th>
                          <th className="py-2.5 font-semibold">
                            Health Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredModels.map((m) => (
                          <tr key={m.id} className="hover:bg-[var(--bg-rail)]/60">
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-[var(--text-primary)]">
                                {m.display_name}
                              </div>
                              <div className="font-mono text-[11px] text-[var(--text-muted)]">
                                {m.id}
                              </div>
                            </td>
                            <td className="py-3 pr-4 font-mono text-[11px] uppercase text-[var(--text-primary)]">
                              {m.provider_id} ·{" "}
                              <span className="text-[var(--text-secondary)]">
                                {m.access_mode}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              <ToggleSwitch
                                checked={m.is_enabled}
                                disabled={busyId === m.id}
                                label={`Toggle ${m.display_name} enabled`}
                                onChange={(next) =>
                                  void handleUpdateModel(m.id, {
                                    is_enabled: next,
                                  })
                                }
                              />
                            </td>
                            <td className="py-3 pr-4">
                              <ToggleSwitch
                                checked={m.is_free_tier_eligible}
                                disabled={busyId === m.id}
                                label={`Toggle ${m.display_name} free tier`}
                                onChange={(next) =>
                                  void handleUpdateModel(m.id, {
                                    is_free_tier_eligible: next,
                                  })
                                }
                              />
                            </td>
                            <td className="py-3">
                              <select
                                aria-label={`Status for ${m.display_name}`}
                                value={m.status}
                                disabled={busyId === m.id}
                                onChange={(e) =>
                                  void handleUpdateModel(m.id, {
                                    status: e.target.value as ProviderStatus,
                                  })
                                }
                                className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[11px] uppercase text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none disabled:opacity-50"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Users Tab */}
              {activeTab === "users" && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                        <th className="py-2.5 pr-4 font-semibold">User</th>
                        <th className="py-2.5 pr-4 font-semibold">Role</th>
                        <th className="py-2.5 pr-4 font-semibold">Mode</th>
                        <th className="py-2.5 pr-4 font-semibold">
                          Onboarding
                        </th>
                        <th className="py-2.5 text-right font-semibold">
                          Joined
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-[var(--bg-rail)]/60">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[var(--text-primary)]">
                              {u.display_name || "—"}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                              {u.email ?? u.id}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={u.role === "admin" ? "ink" : "neutral"}
                            >
                              {u.role}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                            {u.selected_mode ?? "—"}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[11px] uppercase">
                            {u.onboarding_completed ? (
                              <span className="text-[var(--accent-sage)]">Completed</span>
                            ) : (
                              <span className="text-[var(--text-muted)]">Pending</span>
                            )}
                          </td>
                          <td className="py-3 text-right font-mono text-[11px] text-[var(--text-secondary)]">
                            {new Date(u.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Audit Logs Tab */}
              {activeTab === "audit" && (
                <div className="overflow-x-auto">
                  {auditLogs.length === 0 ? (
                    <p className="py-8 text-center font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      No administrative audit events recorded yet.
                    </p>
                  ) : (
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                          <th className="py-2.5 pr-4 font-semibold">Action</th>
                          <th className="py-2.5 pr-4 font-semibold">Target</th>
                          <th className="py-2.5 pr-4 font-semibold">Summary</th>
                          <th className="py-2.5 text-right font-semibold">
                            Timestamp
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[var(--bg-rail)]/60">
                            <td className="py-3 pr-4 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                              {log.action}
                            </td>
                            <td className="py-3 pr-4 text-[var(--text-secondary)]">
                              {log.target_type ? `${log.target_type}: ` : ""}
                              <span className="font-mono text-[11px] text-[var(--text-primary)]">
                                {log.target_id ?? "—"}
                              </span>
                            </td>
                            <td className="py-3 pr-4 font-mono text-[11px] text-[var(--text-secondary)]">
                              {JSON.stringify(log.metadata)}
                            </td>
                            <td className="py-3 text-right font-mono text-[11px] text-[var(--text-secondary)]">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

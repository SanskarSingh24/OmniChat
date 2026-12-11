import {
  Activity,
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  Clock,
  Coins,
  MessageSquare,
  RefreshCcw,
  RefreshCw,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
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
import { useAuth } from "@/contexts/AuthContext";
import { useCountUp } from "@/hooks/useCountUp";
import { getMyAnalytics } from "@/services/analyticsService";
import type {
  DailyUsagePoint,
  UserAnalyticsSummaryResponse,
} from "@/types/analytics";

type TimeframeDays = 7 | 30 | 90;
type SortKey = "requests" | "total_tokens" | "avg_latency_ms" | "model_id";

function formatNumber(n: number): string {
  return n.toLocaleString();
}

function AnimatedMetric({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const animated = useCountUp(value, 600);
  const formatted =
    decimals > 0
      ? animated.toFixed(decimals)
      : formatNumber(Math.round(animated));
  return (
    <>
      {formatted}
      {suffix}
    </>
  );
}

function DailyActivityChart({ series }: { series: DailyUsagePoint[] }) {
  const [hoveredPoint, setHoveredPoint] = useState<DailyUsagePoint | null>(
    null,
  );

  if (series.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
        No daily activity recorded in this window.
      </div>
    );
  }

  const maxRequests = Math.max(1, ...series.map((d) => d.requests));
  const svgWidth = Math.max(480, series.length * 28);
  const svgHeight = 190;
  const chartBottom = 160;
  const chartTop = 16;
  const usableHeight = chartBottom - chartTop;
  const slotWidth = svgWidth / series.length;
  const barWidth = Math.min(22, Math.max(8, slotWidth * 0.55));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <div className="flex items-center gap-4 uppercase tracking-[0.05em] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[1px] bg-[var(--text-primary)]" />
            Requests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[1px] bg-[var(--accent-error)]" />
            Errors
          </span>
        </div>

        {hoveredPoint ? (
          <div className="flex flex-wrap items-center gap-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1 text-[11px] text-[var(--text-primary)]">
            <span className="font-semibold">{hoveredPoint.date}</span>
            <span>Requests: {formatNumber(hoveredPoint.requests)}</span>
            <span>Tokens: {formatNumber(hoveredPoint.tokens)}</span>
            <span className="text-[var(--accent-error)]">
              Errors: {formatNumber(hoveredPoint.errors)}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-[var(--text-muted)]">
            Hover any bar for daily breakdown
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-48 w-full min-w-[420px]"
          role="img"
          aria-label="Daily usage requests and errors bar chart"
        >
          {/* Baseline */}
          <line
            x1={0}
            y1={chartBottom}
            x2={svgWidth}
            y2={chartBottom}
            stroke="var(--border-hairline)"
            strokeWidth={1}
          />

          {series.map((point, idx) => {
            const totalH = Math.max(
              point.requests > 0 ? 4 : 0,
              (point.requests / maxRequests) * usableHeight,
            );
            const errorH =
              point.errors > 0
                ? Math.max(3, (point.errors / maxRequests) * usableHeight)
                : 0;
            const x = idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = chartBottom - totalH;
            const isHovered = hoveredPoint?.date === point.date;

            const showLabel =
              series.length <= 14 ||
              idx === 0 ||
              idx === series.length - 1 ||
              idx % Math.ceil(series.length / 7) === 0;

            return (
              <g
                key={point.date}
                onMouseEnter={() => setHoveredPoint(point)}
                onMouseLeave={() => setHoveredPoint(null)}
                className="cursor-pointer"
              >
                <rect
                  x={idx * slotWidth}
                  y={0}
                  width={slotWidth}
                  height={svgHeight}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={totalH}
                  rx={1}
                  fill={isHovered ? "var(--text-secondary)" : "var(--text-primary)"}
                  className="animate-chart-bar"
                  style={
                    {
                      "--motion-delay": `${Math.min(idx * 20, 320)}ms`,
                      transformBox: "fill-box",
                      transformOrigin: "bottom",
                    } as CSSProperties
                  }
                />
                {errorH > 0 && (
                  <rect
                    x={x}
                    y={chartBottom - errorH}
                    width={barWidth}
                    height={Math.min(errorH, totalH)}
                    rx={1}
                    fill="var(--accent-error)"
                    className="animate-chart-bar"
                    style={
                      {
                        "--motion-delay": `${Math.min(idx * 20 + 60, 380)}ms`,
                        transformBox: "fill-box",
                        transformOrigin: "bottom",
                      } as CSSProperties
                    }
                  />
                )}
                {showLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={svgHeight - 8}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize={10}
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {point.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { profile } = useAuth();
  const [days, setDays] = useState<TimeframeDays>(30);
  const [data, setData] = useState<UserAnalyticsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("requests");
  const [sortAsc, setSortAsc] = useState(false);

  const loadAnalytics = useCallback(async (windowDays: TimeframeDays) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMyAnalytics(windowDays);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load usage analytics.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(days);
  }, [days, loadAnalytics]);

  const sortedModels = useMemo(() => {
    if (!data) return [];
    const copy = [...data.by_model];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "model_id") {
        cmp = a.model_id.localeCompare(b.model_id);
      } else if (sortKey === "avg_latency_ms") {
        cmp = (a.avg_latency_ms ?? 0) - (b.avg_latency_ms ?? 0);
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [data, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const totalTokens =
    (data?.total_prompt_tokens ?? 0) + (data?.total_completion_tokens ?? 0);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link to="/chat" aria-label="OmniChat Workspace">
            <OmniChatLogo size="sm" subtitle="Analytics" />
          </Link>

          <WorkspaceNavTabs />

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 font-mono text-[11px]">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`rounded-[2px] px-2.5 py-1 font-medium uppercase transition-colors duration-150 ${
                    days === d
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            <ThemeToggle iconOnly className="h-8 w-8" />

            <button
              type="button"
              onClick={() => void loadAnalytics(days)}
              disabled={loading}
              aria-label="Refresh analytics"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <WorkspaceDropdown
              isAdmin={profile?.role === "admin"}
              label="Navigate"
            />
            <UserAccountMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !data ? (
          <div className="py-16 text-center font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Loading your usage metrics...
          </div>
        ) : data && data.total_requests === 0 ? (
          <div className="corner-brackets mx-auto mt-10 max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <BarChart3 className="mx-auto h-8 w-8 text-[var(--text-primary)]" />
            <h2 className="mt-4 font-serif text-2xl text-[var(--text-primary)]">
              No usage data in the last {days} days
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Start chatting with cloud models in OmniChat to see token usage,
              latency trends, and smart recovery insights here.
            </p>
            <Link
              to="/chat"
              className={buttonClasses({
                variant: "primary",
                size: "md",
                brackets: true,
                className: "mt-5",
              })}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Open Chat Workspace
            </Link>
          </div>
        ) : data ? (
          <>
            {/* KPI Cards Row */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <span>Total Requests</span>
                  <Activity className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedMetric value={data.total_requests} />
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  Last {data.days} days
                </p>
              </div>

              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <span>Success Rate</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedMetric
                    value={data.success_rate}
                    decimals={1}
                    suffix="%"
                  />
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[var(--accent-error)]">
                  {data.error_count} errors
                </p>
              </div>

              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <span>Avg Latency</span>
                  <Clock className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  {data.avg_latency_ms !== null ? (
                    <AnimatedMetric value={data.avg_latency_ms} suffix=" ms" />
                  ) : (
                    "—"
                  )}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  End-to-end cloud stream
                </p>
              </div>

              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <span>Total Tokens</span>
                  <Coins className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedMetric value={totalTokens} />
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  {formatNumber(data.total_prompt_tokens)} in ·{" "}
                  {formatNumber(data.total_completion_tokens)} out
                </p>
              </div>

              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <span>Recoveries</span>
                  <RefreshCcw className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedMetric value={data.recovery_count} />
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  Auto-recovered streams
                </p>
              </div>
            </section>

            {/* Daily Activity Chart */}
            <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="mb-3 font-serif text-xl text-[var(--text-primary)]">
                Daily Activity (UTC)
              </h2>
              <DailyActivityChart series={data.daily_series} />
            </section>

            {/* Model Breakdown Table */}
            <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="mb-3 font-serif text-xl text-[var(--text-primary)]">
                Usage by Model
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                      <th className="py-2.5 pr-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleSort("model_id")}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                        >
                          Model
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-2.5 pr-4 font-semibold">Provider</th>
                      <th className="py-2.5 pr-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleSort("requests")}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                        >
                          Requests
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-2.5 pr-4 font-semibold">
                        Success / Rec / Err
                      </th>
                      <th className="py-2.5 pr-4 font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleSort("avg_latency_ms")}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                        >
                          Avg Latency
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-2.5 text-right font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleSort("total_tokens")}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                        >
                          Total Tokens
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {sortedModels.map((m) => (
                      <tr
                        key={`${m.provider_id}:${m.model_id}`}
                        className="hover:bg-[var(--bg-rail)]/60"
                      >
                        <td className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                          {m.model_id}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                          {m.provider_id}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[var(--text-primary)]">
                          {formatNumber(m.requests)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          <span className="text-[var(--accent-sage)]">
                            {m.success_count}
                          </span>{" "}
                          /{" "}
                          <span className="text-[var(--text-secondary)]">
                            {m.recovered_count}
                          </span>{" "}
                          /{" "}
                          <span className="text-[var(--accent-error)]">
                            {m.error_count}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[var(--text-secondary)]">
                          {m.avg_latency_ms !== null
                            ? `${Math.round(m.avg_latency_ms)} ms`
                            : "—"}
                        </td>
                        <td className="py-2.5 text-right font-mono text-[var(--text-primary)]">
                          {formatNumber(m.total_tokens)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Logs Table */}
            <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="mb-3 font-serif text-xl text-[var(--text-primary)]">
                Recent Activity (Latest {data.recent_logs.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                      <th className="py-2.5 pr-4 font-semibold">Status</th>
                      <th className="py-2.5 pr-4 font-semibold">Model</th>
                      <th className="py-2.5 pr-4 font-semibold">Latency</th>
                      <th className="py-2.5 pr-4 font-semibold">Tokens</th>
                      <th className="py-2.5 text-right font-semibold">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {data.recent_logs.map((log) => {
                      const tokens =
                        (log.prompt_tokens ?? 0) + (log.completion_tokens ?? 0);
                      return (
                        <tr key={log.id} className="hover:bg-[var(--bg-rail)]/60">
                          <td className="py-2.5 pr-4">
                            {log.status === "success" && (
                              <Badge variant="success">success</Badge>
                            )}
                            {log.status === "recovered" && (
                              <Badge variant="neutral">
                                recovered →{" "}
                                {log.recovered_to_model_id ?? "fallback"}
                              </Badge>
                            )}
                            {log.status === "error" && (
                              <Badge variant="error">
                                error ({log.error_category ?? "failed"})
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                            {log.model_id ?? "—"}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[var(--text-secondary)]">
                            {log.latency_ms !== null
                              ? `${log.latency_ms} ms`
                              : "—"}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[var(--text-secondary)]">
                            {tokens > 0 ? formatNumber(tokens) : "—"}
                          </td>
                          <td className="py-2.5 text-right font-mono text-[11px] text-[var(--text-secondary)]">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getApiHealth } from "@/services/api";

type BadgeStatus = "connecting" | "connected" | "offline";

export function ApiStatusBadge() {
  const [status, setStatus] = useState<BadgeStatus>("connecting");
  const [version, setVersion] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = useCallback(async (manual = false) => {
    if (manual) {
      setIsRefreshing(true);
    }
    setStatus("connecting");
    try {
      const data = await getApiHealth();
      setVersion(data.version);
      setStatus("connected");
    } catch {
      setVersion("");
      setStatus("offline");
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const statusConfig = {
    connecting: {
      dotClass: "bg-[#8A847A] animate-pulse",
      textClass: "text-[#5C5A54]",
      borderClass: "border-[#DAD6CC] bg-[#EFECE5]",
      label: "Connecting",
    },
    connected: {
      dotClass: "bg-[#2D5A43]",
      textClass: "text-[#2D5A43]",
      borderClass: "border-[#2D5A43]/30 bg-[#EAF0EC]",
      label: `API v${version}`,
    },
    offline: {
      dotClass: "bg-[#A63A2B]",
      textClass: "text-[#A63A2B]",
      borderClass: "border-[#A63A2B]/35 bg-[#FAF9F5]",
      label: "API Offline",
    },
  }[status];

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.04em] transition-colors duration-150 ${statusConfig.borderClass}`}
      aria-live="polite"
    >
      <span
        className={`h-1.5 w-1.5 rounded-[1px] ${statusConfig.dotClass}`}
        aria-hidden="true"
      />
      <span className={statusConfig.textClass}>{statusConfig.label}</span>
      <button
        type="button"
        onClick={() => void checkHealth(true)}
        disabled={status === "connecting" || isRefreshing}
        title="Refresh API status"
        aria-label="Refresh API status"
        className="ml-0.5 rounded-[2px] p-0.5 text-[#5C5A54] transition-colors duration-150 hover:bg-[#EFECE5] hover:text-[#111110] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw
          className={`h-3 w-3 ${isRefreshing || status === "connecting" ? "animate-spin" : ""}`}
        />
      </button>
    </div>
  );
}

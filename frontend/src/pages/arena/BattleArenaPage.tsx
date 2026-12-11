import {
  AlertCircle,
  Bot,
  Check,
  Clock,
  Columns3,
  Copy,
  KeyRound,
  LayoutGrid,
  Mic,
  MicOff,
  Plus,
  RefreshCcw,
  RotateCcw,
  Send,
  Square,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { MarkdownMessage } from "@/components/chat/MarkdownMessage";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import {
  WorkspaceDropdown,
  WorkspaceNavTabs,
} from "@/components/common/WorkspaceNav";
import { ApiKeysModal } from "@/components/models/ApiKeysModal";
import {
  UnifiedModelSelector,
  mergeUnifiedModels,
} from "@/components/models/UnifiedModelSelector";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { buttonClasses } from "@/components/ui/Button";
import { VoiceWaveform } from "@/components/ui/VoiceWaveform";
import { useAuth } from "@/contexts/AuthContext";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { streamCloudChat } from "@/services/chatStreamService";
import { listApiKeys } from "@/services/keyService";
import { listAssistants } from "@/services/libraryService";
import { getModels, getProviders } from "@/services/modelService";
import {
  discoverLocalOllamaModels,
  streamLocalOllamaChat,
  type OllamaDiscoveryResult,
} from "@/services/ollamaService";
import type { ChatMessage } from "@/types/chat";
import type { CustomAssistant } from "@/types/library";
import type {
  ApiKeyMetadata,
  ModelInfo,
  ProviderInfo,
} from "@/types/models";

export type ArenaLaneStatus =
  | "idle"
  | "streaming"
  | "completed"
  | "stopped"
  | "error";

export interface ArenaLane {
  id: string;
  selectedModel: ModelInfo | null;
  output: string;
  isStreaming: boolean;
  error: string | null;
  ttftMs: number | null;
  totalMs: number | null;
  status: ArenaLaneStatus;
  recoveredFrom?: string;
  recoveryReason?: string;
}

interface ArenaRoundLaneResult {
  laneId: string;
  laneNumber: number;
  modelId: string;
  providerId: string;
  displayName: string;
  output: string;
  isStreaming: boolean;
  error: string | null;
  ttftMs: number | null;
  totalMs: number | null;
  status: ArenaLaneStatus;
  recoveredFrom?: string;
  recoveryReason?: string;
}

interface ArenaRound {
  id: string;
  prompt: string;
  results: ArenaRoundLaneResult[];
  winnerLaneId?: string | "tie" | null;
}

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatLaneLabel(index: number): string {
  return `LANE ${String(index + 1).padStart(2, "0")}`;
}

function createEmptyLane(selectedModel: ModelInfo | null = null): ArenaLane {
  return {
    id: makeId(),
    selectedModel,
    output: "",
    isStreaming: false,
    error: null,
    ttftMs: null,
    totalMs: null,
    status: "idle",
  };
}

function pickNextDistinctModel(
  unifiedModels: ModelInfo[],
  existingLanes: ArenaLane[],
): ModelInfo | null {
  if (unifiedModels.length === 0) return null;
  const usedIds = new Set(
    existingLanes
      .map((l) => l.selectedModel?.id)
      .filter((id): id is string => Boolean(id)),
  );
  const readyUnused = unifiedModels.find(
    (m) => !m.requires_user_key && !usedIds.has(m.id),
  );
  if (readyUnused) return readyUnused;

  const anyUnused = unifiedModels.find((m) => !usedIds.has(m.id));
  if (anyUnused) return anyUnused;

  const readyFallback = unifiedModels.find((m) => !m.requires_user_key);
  return readyFallback ?? unifiedModels[existingLanes.length % unifiedModels.length];
}

function getResponsiveGridClass(
  count: number,
  horizontalScroll: boolean,
): string {
  if (count >= 4 && horizontalScroll) {
    return "flex gap-4 overflow-x-auto pb-2";
  }
  if (count <= 2) {
    return "grid grid-cols-1 gap-4 lg:grid-cols-2";
  }
  return "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";
}

export function BattleArenaPage() {
  const { profile } = useAuth();
  const enableLocalModels = profile?.enabled_modes.includes("local") ?? false;

  const [backendModels, setBackendModels] = useState<ModelInfo[]>([]);
  const [ollamaModels, setOllamaModels] = useState<ModelInfo[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyMetadata[]>([]);
  const [assistants, setAssistants] = useState<CustomAssistant[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [lanes, setLanes] = useState<ArenaLane[]>(() => [
    createEmptyLane(null),
    createEmptyLane(null),
  ]);
  const [horizontalScrollMode, setHorizontalScrollMode] = useState(false);
  const [selectedAssistantId, setSelectedAssistantId] = useState("");
  const [apiKeysOpen, setApiKeysOpen] = useState(false);

  const [rounds, setRounds] = useState<ArenaRound[]>([]);
  const [input, setInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Independent AbortControllers per lane ID
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    isSupported: voiceSupported,
    isListening,
    error: voiceError,
    stopListening,
    toggleListening,
  } = useVoiceInput({
    onTranscript: (transcript) => {
      setInput((prev) =>
        prev.trim() ? `${prev.trimEnd()} ${transcript}` : transcript,
      );
    },
  });

  const unifiedModels = useMemo(
    () => mergeUnifiedModels(backendModels, ollamaModels, enableLocalModels),
    [backendModels, ollamaModels, enableLocalModels],
  );

  const activeAssistant = useMemo(
    () => assistants.find((a) => a.id === selectedAssistantId) ?? null,
    [assistants, selectedAssistantId],
  );

  const loadArenaData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [modelsRes, providersRes, keysRes, assistantsRes, ollamaRes] =
        await Promise.all([
          getModels().catch(() => [] as ModelInfo[]),
          getProviders().catch(() => [] as ProviderInfo[]),
          listApiKeys().catch(() => [] as ApiKeyMetadata[]),
          listAssistants().catch(() => [] as CustomAssistant[]),
          enableLocalModels
            ? discoverLocalOllamaModels()
            : Promise.resolve<OllamaDiscoveryResult>({
                connected: false,
                models: [],
              }),
        ]);
      setBackendModels(modelsRes);
      setProviders(providersRes);
      setApiKeys(keysRes);
      setAssistants(assistantsRes);
      setOllamaModels(ollamaRes.models);
    } finally {
      setRefreshing(false);
    }
  }, [enableLocalModels]);

  useEffect(() => {
    void loadArenaData();
  }, [loadArenaData]);

  // Abort all active lane streams cleanly on unmount
  useEffect(() => {
    const controllers = abortControllersRef.current;
    return () => {
      controllers.forEach((ctrl) => ctrl.abort());
      controllers.clear();
    };
  }, []);

  // Auto-populate or refresh selectedModel references when unifiedModels update
  useEffect(() => {
    if (unifiedModels.length === 0) return;

    setLanes((prev) => {
      let changed = false;
      const assignedIds = new Set<string>();

      const next = prev.map((lane) => {
        if (lane.selectedModel) {
          const freshMatch = unifiedModels.find(
            (m) => m.id === lane.selectedModel?.id,
          );
          if (freshMatch) {
            assignedIds.add(freshMatch.id);
            if (freshMatch !== lane.selectedModel) {
              changed = true;
              return { ...lane, selectedModel: freshMatch };
            }
            return lane;
          }
        }

        // Needs initial selection or fallback because prior model disappeared
        changed = true;
        const distinctReady = unifiedModels.find(
          (m) => !m.requires_user_key && !assignedIds.has(m.id),
        );
        const distinctAny = unifiedModels.find((m) => !assignedIds.has(m.id));
        const fallback =
          distinctReady ??
          distinctAny ??
          unifiedModels.find((m) => !m.requires_user_key) ??
          unifiedModels[0];

        if (fallback) {
          assignedIds.add(fallback.id);
        }
        return { ...lane, selectedModel: fallback ?? null };
      });

      return changed ? next : prev;
    });
  }, [unifiedModels]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [rounds]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const anyStreaming = useMemo(
    () =>
      lanes.some((l) => l.isStreaming) ||
      rounds.some((r) => r.results.some((res) => res.isStreaming)),
    [lanes, rounds],
  );

  const stopLane = useCallback((laneId: string) => {
    const controller = abortControllersRef.current.get(laneId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(laneId);
    }

    setLanes((prev) =>
      prev.map((lane) =>
        lane.id === laneId && lane.isStreaming
          ? { ...lane, isStreaming: false, status: "stopped" }
          : lane,
      ),
    );

    setRounds((prev) =>
      prev.map((round, idx) => {
        if (idx !== prev.length - 1) return round;
        return {
          ...round,
          results: round.results.map((res) =>
            res.laneId === laneId && res.isStreaming
              ? { ...res, isStreaming: false, status: "stopped" }
              : res,
          ),
        };
      }),
    );
  }, []);

  const stopAll = useCallback(() => {
    abortControllersRef.current.forEach((ctrl) => ctrl.abort());
    abortControllersRef.current.clear();

    setLanes((prev) =>
      prev.map((lane) =>
        lane.isStreaming
          ? { ...lane, isStreaming: false, status: "stopped" }
          : lane,
      ),
    );

    setRounds((prev) =>
      prev.map((round) => ({
        ...round,
        results: round.results.map((res) =>
          res.isStreaming
            ? { ...res, isStreaming: false, status: "stopped" }
            : res,
        ),
      })),
    );
  }, []);

  const handleClearAll = () => {
    stopAll();
    setRounds([]);
    setLanes((prev) =>
      prev.map((lane) => ({
        ...lane,
        output: "",
        isStreaming: false,
        error: null,
        ttftMs: null,
        totalMs: null,
        status: "idle",
        recoveredFrom: undefined,
        recoveryReason: undefined,
      })),
    );
  };

  const handleAddLane = () => {
    setLanes((prev) => {
      const nextModel = pickNextDistinctModel(unifiedModels, prev);
      return [...prev, createEmptyLane(nextModel)];
    });
  };

  const handleRemoveLane = (laneId: string) => {
    if (lanes.length <= 2) return;
    stopLane(laneId);
    setLanes((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((l) => l.id !== laneId);
    });
  };

  const handleSelectLaneModel = (laneId: string, model: ModelInfo) => {
    setLanes((prev) =>
      prev.map((lane) =>
        lane.id === laneId ? { ...lane, selectedModel: model } : lane,
      ),
    );
  };

  const handleVote = (roundId: string, winnerLaneId: string | "tie") => {
    setRounds((prev) =>
      prev.map((r) => (r.id === roundId ? { ...r, winnerLaneId } : r)),
    );
  };

  const handleCopyOutput = async (key: string, text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const runLaneStream = async (
    laneId: string,
    roundId: string,
    model: ModelInfo | null,
    history: Pick<ChatMessage, "role" | "content">[],
  ) => {
    const patchState = (
      updater: (current: {
        modelId: string;
        providerId: string;
        output: string;
        isStreaming: boolean;
        error: string | null;
        ttftMs: number | null;
        totalMs: number | null;
        status: ArenaLaneStatus;
        recoveredFrom?: string;
        recoveryReason?: string;
      }) => {
        modelId: string;
        providerId: string;
        output: string;
        isStreaming: boolean;
        error: string | null;
        ttftMs: number | null;
        totalMs: number | null;
        status: ArenaLaneStatus;
        recoveredFrom?: string;
        recoveryReason?: string;
      },
    ) => {
      setRounds((prev) =>
        prev.map((round) =>
          round.id !== roundId
            ? round
            : {
                ...round,
                results: round.results.map((res) =>
                  res.laneId === laneId ? { ...res, ...updater(res) } : res,
                ),
              },
        ),
      );

      setLanes((prev) =>
        prev.map((lane) => {
          if (lane.id !== laneId) return lane;
          const next = updater({
            modelId: lane.selectedModel?.id ?? "unselected",
            providerId: lane.selectedModel?.provider_id ?? "",
            output: lane.output,
            isStreaming: lane.isStreaming,
            error: lane.error,
            ttftMs: lane.ttftMs,
            totalMs: lane.totalMs,
            status: lane.status,
            recoveredFrom: lane.recoveredFrom,
            recoveryReason: lane.recoveryReason,
          });
          return {
            ...lane,
            output: next.output,
            isStreaming: next.isStreaming,
            error: next.error,
            ttftMs: next.ttftMs,
            totalMs: next.totalMs,
            status: next.status,
            recoveredFrom: next.recoveredFrom,
            recoveryReason: next.recoveryReason,
          };
        }),
      );
    };

    if (!model) {
      patchState((s) => ({
        ...s,
        isStreaming: false,
        status: "error",
        error: "No model selected for this lane.",
      }));
      return;
    }

    if (model.requires_user_key) {
      patchState((s) => ({
        ...s,
        isStreaming: false,
        status: "error",
        error: `API key required for ${model.display_name}. Open Power Mode to configure.`,
      }));
      return;
    }

    const controller = new AbortController();
    abortControllersRef.current.set(laneId, controller);

    const startedAt = performance.now();
    let ttftCaptured: number | null = null;
    let hadError = false;

    const onDelta = (chunk: string) => {
      if (ttftCaptured === null && chunk.length > 0) {
        ttftCaptured = Math.round(performance.now() - startedAt);
      }
      patchState((s) => ({
        ...s,
        ttftMs: s.ttftMs ?? ttftCaptured,
        output: s.output + chunk,
      }));
    };

    try {
      if (model.access_mode === "local") {
        // Direct browser-to-Ollama streaming — strictly zero silent cloud fallback
        await streamLocalOllamaChat({
          model: model.provider_model_id,
          messages: history,
          signal: controller.signal,
          onDelta,
          onDone: () => {},
          onError: (msg) => {
            hadError = true;
            patchState((s) => ({
              ...s,
              error: msg,
              isStreaming: false,
              status: "error",
            }));
          },
        });
      } else {
        await streamCloudChat({
          model_id: model.id,
          messages: history,
          signal: controller.signal,
          onMeta: (meta) => {
            patchState((s) => ({
              ...s,
              modelId: meta.model_id,
              providerId: meta.provider_id,
            }));
          },
          onRecovery: (rec) => {
            patchState((s) => ({
              ...s,
              modelId: rec.to_model_id,
              providerId: rec.to_provider_id,
              recoveredFrom: rec.from_model_id,
              recoveryReason: rec.category || rec.reason,
            }));
          },
          onDelta,
          onDone: () => {},
          onError: (msg) => {
            hadError = true;
            patchState((s) => ({
              ...s,
              error: msg,
              isStreaming: false,
              status: "error",
            }));
          },
        });
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        hadError = true;
        patchState((s) => ({
          ...s,
          error:
            err instanceof Error ? err.message : "Streaming request failed.",
          isStreaming: false,
          status: "error",
        }));
      }
    } finally {
      if (abortControllersRef.current.get(laneId) === controller) {
        abortControllersRef.current.delete(laneId);
      }
      const totalMs = Math.round(performance.now() - startedAt);
      const wasAborted = controller.signal.aborted;
      patchState((s) => ({
        ...s,
        isStreaming: false,
        totalMs: s.totalMs ?? totalMs,
        status:
          hadError || s.status === "error"
            ? "error"
            : wasAborted
              ? "stopped"
              : "completed",
      }));
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || anyStreaming) return;
    if (isListening) stopListening();

    const activeLanes = lanes;
    const roundId = makeId();

    const buildLaneHistory = (
      laneId: string,
    ): Pick<ChatMessage, "role" | "content">[] => {
      const msgs: Pick<ChatMessage, "role" | "content">[] = [];
      if (activeAssistant) {
        msgs.push({ role: "system", content: activeAssistant.system_prompt });
      }
      for (const r of rounds) {
        msgs.push({ role: "user", content: r.prompt });
        const prevResult = r.results.find((res) => res.laneId === laneId);
        if (prevResult?.output.trim()) {
          msgs.push({ role: "assistant", content: prevResult.output });
        }
      }
      msgs.push({ role: "user", content: trimmed });
      return msgs;
    };

    const initialResults: ArenaRoundLaneResult[] = activeLanes.map(
      (lane, idx) => ({
        laneId: lane.id,
        laneNumber: idx + 1,
        modelId: lane.selectedModel?.id ?? "unselected",
        providerId: lane.selectedModel?.provider_id ?? "",
        displayName: lane.selectedModel?.display_name ?? formatLaneLabel(idx),
        output: "",
        isStreaming: true,
        error: null,
        ttftMs: null,
        totalMs: null,
        status: "streaming",
      }),
    );

    const newRound: ArenaRound = {
      id: roundId,
      prompt: trimmed,
      results: initialResults,
    };

    setLanes((prev) =>
      prev.map((lane) => ({
        ...lane,
        output: "",
        isStreaming: true,
        error: null,
        ttftMs: null,
        totalMs: null,
        status: "streaming",
        recoveredFrom: undefined,
        recoveryReason: undefined,
      })),
    );
    setRounds((prev) => [...prev, newRound]);
    setInput("");

    await Promise.allSettled(
      activeLanes.map((lane) =>
        runLaneStream(
          lane.id,
          roundId,
          lane.selectedModel,
          buildLaneHistory(lane.id),
        ),
      ),
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const laneLayoutClass = getResponsiveGridClass(
    lanes.length,
    horizontalScrollMode,
  );

  return (
    <div className="flex h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Arena Bar */}
      <header className="sticky top-0 z-30 h-14 shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 sm:px-6">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/chat" aria-label="OmniChat Workspace">
              <OmniChatLogo size="sm" subtitle="Arena" />
            </Link>
          </div>

          <WorkspaceNavTabs />

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle iconOnly className="h-8 w-8" />

            <WorkspaceDropdown
              isAdmin={profile?.role === "admin"}
              label="Navigate"
            />
            <UserAccountMenu />
          </div>
        </div>
      </header>

      {/* Main Scrollable Arena Area */}
      <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Arena Toolbar & Dynamic Lane Selectors */}
          <section className="space-y-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
                  {lanes.length} MODELS ACTIVE
                </span>

                {assistants.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Bot className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    <select
                      aria-label="Arena system assistant"
                      value={selectedAssistantId}
                      onChange={(e) => setSelectedAssistantId(e.target.value)}
                      className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="">No System Assistant</option>
                      {assistants.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {lanes.length >= 4 && (
                  <button
                    type="button"
                    onClick={() => setHorizontalScrollMode((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    {horizontalScrollMode ? (
                      <>
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Grid View
                      </>
                    ) : (
                      <>
                        <Columns3 className="h-3.5 w-3.5" />
                        Scroll Compare
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setApiKeysOpen(true)}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Power Mode</span>
                </button>

                {rounds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAddLane}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  ADD MODEL
                </button>
              </div>
            </div>

            {/* Dynamic N-Model Lane Selectors */}
            <div className={laneLayoutClass}>
              {lanes.map((lane, idx) => (
                <div
                  key={lane.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 ${
                    lanes.length >= 4 && horizontalScrollMode
                      ? "min-w-[360px] flex-1 shrink-0"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Badge variant={idx === 0 ? "ink" : "paper"}>
                      {formatLaneLabel(idx)}
                    </Badge>
                    {lane.isStreaming && (
                      <span
                        title="Streaming"
                        className="h-2 w-2 rounded-full bg-[var(--accent-sage)] animate-pulse"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <UnifiedModelSelector
                      backendModels={backendModels}
                      ollamaModels={ollamaModels}
                      enableLocalModels={enableLocalModels}
                      selectedModelId={lane.selectedModel?.id ?? ""}
                      onSelectModel={(m) => handleSelectLaneModel(lane.id, m)}
                      onOpenApiKeys={() => setApiKeysOpen(true)}
                      onRefresh={() => void loadArenaData()}
                      refreshing={refreshing}
                    />

                    {lanes.length > 2 && (
                      <button
                        type="button"
                        disabled={lane.isStreaming}
                        onClick={() => handleRemoveLane(lane.id)}
                        title={
                          lane.isStreaming
                            ? "Stop streaming before removing lane"
                            : `Remove ${formatLaneLabel(idx)}`
                        }
                        aria-label={`Remove ${formatLaneLabel(idx)}`}
                        className="rounded-[2px] p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--accent-error)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Rounds Output Area */}
          {rounds.length === 0 ? (
            <div className="corner-brackets mx-auto mt-6 max-w-2xl rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
                <Swords className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
                Compare Models Side by Side
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Pick {lanes.length} or more models—cloud or running on your
                computer—and send one prompt to see speed and answer quality
                together. Click <span className="font-mono">+ ADD MODEL</span>{" "}
                above to add another lane.
              </p>
            </div>
          ) : (
            rounds.map((round, roundIdx) => {
              const isLatest = roundIdx === rounds.length - 1;
              const isTwoLaneRound = round.results.length === 2;
              const roundLayoutClass = getResponsiveGridClass(
                round.results.length,
                horizontalScrollMode,
              );

              const winningResult =
                round.winnerLaneId && round.winnerLaneId !== "tie"
                  ? round.results.find((res) => res.laneId === round.winnerLaneId)
                  : null;

              return (
                <section
                  key={round.id}
                  className="animate-message-in space-y-4 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
                >
                  {/* Prompt Header + Round Vote Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        Round {String(roundIdx + 1).padStart(2, "0")} Prompt ·{" "}
                        {round.results.length} Lanes
                      </span>
                      <p className="mt-1 whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-[var(--text-primary)]">
                        {round.prompt}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {round.winnerLaneId === "tie" ? (
                        <Badge variant="success" className="mr-1">
                          <Trophy className="h-3 w-3" />
                          Tie
                        </Badge>
                      ) : winningResult ? (
                        <Badge variant="success" className="mr-1">
                          <Trophy className="h-3 w-3" />
                          Winner: {winningResult.displayName}
                        </Badge>
                      ) : null}

                      {isTwoLaneRound ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleVote(round.id, round.results[0].laneId)
                            }
                            className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors duration-150 ${
                              round.winnerLaneId === round.results[0].laneId
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[#FAF9F5]"
                                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            01 Wins
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVote(round.id, "tie")}
                            className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors duration-150 ${
                              round.winnerLaneId === "tie"
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[#FAF9F5]"
                                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            Tie
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleVote(round.id, round.results[1].laneId)
                            }
                            className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors duration-150 ${
                              round.winnerLaneId === round.results[1].laneId
                                ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[#FAF9F5]"
                                : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            02 Wins
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleVote(round.id, "tie")}
                          className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] transition-colors duration-150 ${
                            round.winnerLaneId === "tie"
                              ? "border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[#FAF9F5]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          Tie
                        </button>
                      )}
                    </div>
                  </div>

                  {/* N Isolated Model Cards */}
                  <div className={roundLayoutClass}>
                    {round.results.map((res, laneIdx) => {
                      const isWinner = round.winnerLaneId === res.laneId;
                      const copyToken = `${round.id}-${res.laneId}`;
                      const isCopied = copiedKey === copyToken;
                      const canPickWinner = !res.isStreaming && !res.error;

                      return (
                        <div
                          key={res.laneId}
                          className={`flex flex-col rounded-[2px] border bg-[var(--bg-canvas)] p-4 transition-[border-color,box-shadow] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isWinner
                              ? "border-[var(--border-hairline)] border-t-2 border-t-[var(--text-primary)]"
                              : "border-[var(--border-hairline)]"
                          } ${
                            round.results.length >= 4 && horizontalScrollMode
                              ? "min-w-[360px] flex-1 shrink-0"
                              : ""
                          }`}
                        >
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <Badge variant={laneIdx === 0 ? "ink" : "paper"}>
                                {formatLaneLabel(laneIdx)}
                              </Badge>
                              <span
                                title={res.modelId}
                                className="truncate font-mono text-[11px] font-medium text-[var(--text-primary)]"
                              >
                                {res.displayName || res.modelId}
                              </span>
                              {res.isStreaming && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-sage)] animate-pulse" />
                              )}
                              {isWinner && (
                                <span className="animate-toast-in inline-flex items-center gap-1 rounded-[2px] bg-[var(--accent-sage-tint)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--accent-sage)]">
                                  <Trophy className="h-2.5 w-2.5" />
                                  WINNER
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                              {res.ttftMs !== null && (
                                <span
                                  title="Time to First Token"
                                  className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5"
                                >
                                  <Zap className="h-3 w-3 text-[var(--text-primary)]" />
                                  TTFT {res.ttftMs} MS
                                </span>
                              )}
                              {res.totalMs !== null && (
                                <span
                                  title="Total Latency"
                                  className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5"
                                >
                                  <Clock className="h-3 w-3 text-[var(--text-secondary)]" />
                                  {res.totalMs} MS
                                </span>
                              )}

                              {res.output.trim() && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyOutput(copyToken, res.output)
                                  }
                                  className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="h-2.5 w-2.5 text-[var(--accent-sage)]" />
                                      COPIED
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-2.5 w-2.5" />
                                      COPY
                                    </>
                                  )}
                                </button>
                              )}

                              {!isTwoLaneRound && canPickWinner && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVote(round.id, res.laneId)
                                  }
                                  className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                    isWinner
                                      ? "border-[var(--accent-sage)] bg-[var(--accent-sage-tint)] text-[var(--accent-sage)]"
                                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                                  }`}
                                >
                                  <Trophy className="h-2.5 w-2.5" />
                                  {isWinner ? "WINNER" : "PICK WINNER"}
                                </button>
                              )}

                              {isLatest && res.isStreaming && (
                                <button
                                  type="button"
                                  onClick={() => stopLane(res.laneId)}
                                  className="inline-flex items-center gap-1 rounded-[2px] bg-[var(--accent-error)] px-2 py-0.5 text-[10px] font-semibold text-[#FAF9F5] hover:opacity-90"
                                >
                                  <Square className="h-2.5 w-2.5 fill-current" />
                                  STOP
                                </button>
                              )}
                            </div>
                          </div>

                          {res.recoveredFrom && (
                            <div className="mb-2.5 inline-flex items-center gap-1 self-start rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                              <RefreshCcw className="h-2.5 w-2.5" />
                              Recovered: {res.recoveredFrom} -&gt; {res.modelId}{" "}
                              ({res.recoveryReason})
                            </div>
                          )}

                          {res.error ? (
                            <div
                              role="alert"
                              className="flex items-start gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
                            >
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{res.error}</span>
                            </div>
                          ) : res.output ? (
                            <MarkdownMessage content={res.output} />
                          ) : res.isStreaming ? (
                            <TypingIndicator label="Streaming response..." />
                          ) : (
                            <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                              Stream stopped before output.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}

          {voiceError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{voiceError}</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </main>

      {/* Shared Arena Composer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-end gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-float)] transition-colors duration-150 focus-within:border-[var(--text-primary)]">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Send a prompt to all ${lanes.length} models simultaneously... (Enter to send, Shift+Enter for newline)`}
              className="max-h-40 flex-1 resize-none bg-transparent px-2.5 py-1 text-[15px] leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />

            <button
              type="button"
              onClick={toggleListening}
              disabled={!voiceSupported || anyStreaming}
              title={
                !voiceSupported
                  ? "Voice input is not supported in this browser"
                  : isListening
                    ? "Stop voice dictation"
                    : "Start voice dictation"
              }
              aria-label={
                isListening ? "Stop voice input" : "Start voice input"
              }
              className={`relative inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[2px] border px-2 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
                isListening
                  ? "border-[var(--accent-terracotta)] bg-[var(--bg-surface)] text-[var(--accent-terracotta)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isListening ? (
                <>
                  <VoiceWaveform active={isListening} />
                  <MicOff className="h-3.5 w-3.5" />
                </>
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
            </button>

            {anyStreaming ? (
              <button
                type="button"
                onClick={stopAll}
                className={buttonClasses({ variant: "danger", size: "sm" })}
              >
                <Square className="h-3 w-3 fill-current" />
                Stop All
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!input.trim()}
                className={buttonClasses({
                  variant: "primary",
                  size: "sm",
                  brackets: true,
                })}
              >
                <Swords className="h-3 w-3" />
                Battle
                <Send className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </footer>

      <ApiKeysModal
        isOpen={apiKeysOpen}
        onClose={() => setApiKeysOpen(false)}
        providers={providers}
        keys={apiKeys}
        enableLocalSection={enableLocalModels}
        onUpdated={loadArenaData}
      />
    </div>
  );
}

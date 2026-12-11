import {
  Check,
  ChevronDown,
  Cloud,
  Cpu,
  KeyRound,
  RefreshCw,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import type { ModelInfo } from "@/types/models";

interface UnifiedModelSelectorProps {
  backendModels: ModelInfo[];
  ollamaModels: ModelInfo[];
  enableLocalModels: boolean;
  selectedModelId: string;
  onSelectModel: (model: ModelInfo) => void;
  onOpenApiKeys: () => void;
  onRefresh: () => void;
  refreshing?: boolean;
  placement?: "bottom" | "top";
  variant?: "default" | "composer";
}

const PROVIDER_LABELS: Record<string, string> = {
  ollama: "Ollama",
  gemini: "Google Gemini",
  groq: "Groq",
  openrouter: "OpenRouter",
  mistral: "Mistral AI",
  nvidia: "NVIDIA NIM",
  cohere: "Cohere",
};

const PROVIDER_SHORT_TAGS: Record<string, string> = {
  ollama: "LOCAL",
  gemini: "GEMINI",
  groq: "GROQ",
  openrouter: "OPENROUTER",
  mistral: "MISTRAL",
  nvidia: "NVIDIA",
  cohere: "COHERE",
};

export function mergeUnifiedModels(
  backendModels: ModelInfo[],
  ollamaModels: ModelInfo[],
  enableLocalModels: boolean,
): ModelInfo[] {
  const installedMap = new Map<string, ModelInfo>();
  if (enableLocalModels) {
    for (const m of ollamaModels) {
      installedMap.set(m.provider_model_id, m);
    }
  }

  const seenLocalProviderModelIds = new Set<string>();
  const unified: ModelInfo[] = [];

  for (const model of backendModels) {
    if (model.access_mode === "local") {
      if (!enableLocalModels) continue;
      const isInstalled = installedMap.has(model.provider_model_id);
      seenLocalProviderModelIds.add(model.provider_model_id);
      unified.push({
        ...model,
        is_installed_locally: isInstalled,
      });
    } else {
      unified.push(model);
    }
  }

  if (enableLocalModels) {
    for (const localModel of ollamaModels) {
      if (!seenLocalProviderModelIds.has(localModel.provider_model_id)) {
        seenLocalProviderModelIds.add(localModel.provider_model_id);
        unified.push({
          ...localModel,
          is_installed_locally: true,
        });
      }
    }
  }

  return unified;
}

export function UnifiedModelSelector({
  backendModels,
  ollamaModels,
  enableLocalModels,
  selectedModelId,
  onSelectModel,
  onOpenApiKeys,
  onRefresh,
  refreshing = false,
  placement = "bottom",
  variant = "default",
}: UnifiedModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [switchFlash, setSwitchFlash] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevModelIdRef = useRef<string>(selectedModelId);

  useEffect(() => {
    if (
      prevModelIdRef.current &&
      selectedModelId &&
      prevModelIdRef.current !== selectedModelId
    ) {
      setSwitchFlash(true);
      const timer = window.setTimeout(() => setSwitchFlash(false), 450);
      prevModelIdRef.current = selectedModelId;
      return () => window.clearTimeout(timer);
    }
    prevModelIdRef.current = selectedModelId;
  }, [selectedModelId]);

  const models = useMemo(
    () => mergeUnifiedModels(backendModels, ollamaModels, enableLocalModels),
    [backendModels, ollamaModels, enableLocalModels],
  );

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0] ?? null,
    [models, selectedModelId],
  );

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.display_name.toLowerCase().includes(q) ||
        m.provider_id.toLowerCase().includes(q) ||
        m.provider_model_id.toLowerCase().includes(q),
    );
  }, [models, query]);

  const localModels = useMemo(
    () => filteredModels.filter((m) => m.access_mode === "local"),
    [filteredModels],
  );
  const cloudModels = useMemo(
    () => filteredModels.filter((m) => m.access_mode !== "local"),
    [filteredModels],
  );

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeProviderTag = selectedModel
    ? (PROVIDER_SHORT_TAGS[selectedModel.provider_id] ??
      selectedModel.provider_id.toUpperCase())
    : null;

  const isSelectedHealthy = Boolean(
    selectedModel &&
      (selectedModel.is_installed_locally ||
        (selectedModel.access_mode === "cloud" &&
          !selectedModel.requires_user_key)),
  );

  const renderModelRow = (model: ModelInfo) => {
    const isSelected = model.id === selectedModel?.id;
    const providerLabel =
      PROVIDER_LABELS[model.provider_id] ?? model.provider_id;
    const shortTag =
      PROVIDER_SHORT_TAGS[model.provider_id] ??
      model.provider_id.toUpperCase();

    return (
      <div
        key={model.id}
        className={`flex items-center justify-between gap-2 rounded-[2px] px-2.5 py-2 transition-colors duration-150 ${
          isSelected ? "bg-[var(--bg-hover)]" : "hover:bg-[var(--bg-hover)]"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectModel(model);
            setOpen(false);
          }}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
            {isSelected ? (
              <Check className="h-3.5 w-3.5 text-[var(--text-primary)]" />
            ) : null}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {model.display_name}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              {providerLabel}
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {model.is_installed_locally && (
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--accent-sage)]/30 bg-[var(--accent-sage-tint)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--accent-sage)]">
              <span
                className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-sage)]"
                aria-hidden="true"
              />
              Installed
            </span>
          )}

          <span
            className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] ${
              model.access_mode === "local"
                ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            }`}
          >
            {shortTag}
          </span>

          {model.requires_user_key && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onOpenApiKeys();
              }}
              className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--accent-error)] transition-colors duration-150 hover:bg-[var(--accent-error)] hover:text-[#FAF9F5]"
            >
              <KeyRound className="h-2.5 w-2.5" />
              Key Required
            </button>
          )}
        </div>
      </div>
    );
  };

  const isTop = placement === "top";
  const isComposer = variant === "composer";

  return (
    <div ref={containerRef} className="relative flex min-w-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={
          isComposer
            ? `inline-flex h-8 min-w-0 max-w-[140px] items-center justify-between gap-1.5 rounded-[2px] px-2 text-left text-xs font-medium text-[var(--text-primary)] transition-[background-color,color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--bg-hover)] sm:max-w-[210px] ${
                switchFlash ? "animate-model-switch" : ""
              }`
            : `inline-flex min-w-0 max-w-[235px] items-center justify-between gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] transition-[background-color,border-color,color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--text-primary)] sm:min-w-[220px] sm:max-w-[330px] ${
                switchFlash ? "animate-model-switch" : ""
              }`
        }
      >
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {isComposer ? (
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-[1px] ${
                isSelectedHealthy
                  ? "bg-[var(--accent-sage)]"
                  : "bg-[var(--text-muted)]"
              }`}
              aria-hidden="true"
            />
          ) : selectedModel?.access_mode === "local" ? (
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--text-primary)]" />
          ) : (
            <Cloud className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
          )}

          {!isComposer && activeProviderTag && (
            <span className="hidden shrink-0 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--text-secondary)] sm:inline-flex sm:items-center sm:gap-1">
              {isSelectedHealthy && (
                <span
                  className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-sage)]"
                  aria-hidden="true"
                />
              )}
              {activeProviderTag}
            </span>
          )}

          <span className="truncate">
            {selectedModel ? selectedModel.display_name : "Select AI Model"}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {!isComposer && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          title="Refresh models and probe local Ollama"
          aria-label="Refresh models"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
      )}

      {open && (
        <div
          role="listbox"
          aria-label="Unified AI Models"
          className={`absolute z-40 w-[min(calc(100vw-2rem),400px)] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-float)] ${
            isTop
              ? "animate-popover-top origin-bottom-right bottom-full right-[-40px] mb-2 sm:right-0"
              : "animate-popover-bottom origin-top-left left-0 top-full mt-1.5"
          }`}
        >
          {/* Single unified search input — no Local/Instant tabs */}
          <div className="mb-2 flex items-center gap-1.5 border-b border-[var(--border-hairline)] pb-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all local & cloud models..."
                autoFocus
                className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
              />
            </div>

            {isComposer && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                title="Refresh models and probe local Ollama"
                aria-label="Refresh models"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
            )}
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-0.5">
            {filteredModels.length === 0 ? (
              <p className="px-3 py-6 text-center font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-muted)]">
                No matching models found.
              </p>
            ) : (
              <>
                {localModels.length > 0 && (
                  <div>
                    <div className="mb-1 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      Local / Ollama
                    </div>
                    <div className="space-y-0.5">
                      {localModels.map(renderModelRow)}
                    </div>
                  </div>
                )}

                {cloudModels.length > 0 && (
                  <div>
                    <div className="mb-1 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      Cloud
                    </div>
                    <div className="space-y-0.5">
                      {cloudModels.map(renderModelRow)}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

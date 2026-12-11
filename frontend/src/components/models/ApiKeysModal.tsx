import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Loader2,
  Lock,
  Trash2,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { deleteApiKey, saveApiKey } from "@/services/keyService";
import {
  discoverLocalOllamaModels,
  getOllamaBaseUrl,
  setOllamaBaseUrl,
} from "@/services/ollamaService";
import type {
  ApiKeyMetadata,
  BYOKProviderId,
  ProviderInfo,
} from "@/types/models";

interface ApiKeysModalProps {
  isOpen: boolean;
  onClose: () => void;
  providers: ProviderInfo[];
  keys: ApiKeyMetadata[];
  enableLocalSection: boolean;
  onUpdated: () => Promise<void>;
}

const BYOK_PROVIDERS: ReadonlyArray<{
  id: BYOKProviderId;
  label: string;
  placeholder: string;
}> = [
  {
    id: "openrouter",
    label: "OpenRouter",
    placeholder: "sk-or-v1-...",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    placeholder: "AIza...",
  },
  {
    id: "groq",
    label: "Groq",
    placeholder: "gsk_...",
  },
  {
    id: "mistral",
    label: "Mistral AI",
    placeholder: "Mistral API key...",
  },
  {
    id: "nvidia",
    label: "NVIDIA NIM",
    placeholder: "nvapi-...",
  },
  {
    id: "cohere",
    label: "Cohere",
    placeholder: "Cohere API key...",
  },
];

export function ApiKeysModal({
  isOpen,
  onClose,
  providers,
  keys,
  enableLocalSection,
  onUpdated,
}: ApiKeysModalProps) {
  const [inputs, setInputs] = useState<Record<BYOKProviderId, string>>({
    openrouter: "",
    gemini: "",
    groq: "",
    mistral: "",
    nvidia: "",
    cohere: "",
  });
  const [step, setStep] = useState<"intro" | "setup">("intro");
  const [showQuickLinks, setShowQuickLinks] = useState(false);
  const [busyProvider, setBusyProvider] = useState<BYOKProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Local Ollama configuration state
  const [ollamaUrl, setOllamaUrl] = useState<string>(() => getOllamaBaseUrl());
  const [testingOllama, setTestingOllama] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep("intro");
      setShowQuickLinks(false);
      setError(null);
      setSuccessMsg(null);
      setOllamaUrl(getOllamaBaseUrl());
      setOllamaStatus(null);
    }
  }, [isOpen]);

  const keyMap = new Map(keys.map((k) => [k.provider_id, k]));
  const providerMap = new Map(providers.map((p) => [p.id, p]));

  const handleSave = async (providerId: BYOKProviderId) => {
    const raw = inputs[providerId].trim();
    if (raw.length < 8) {
      setError("API key must be at least 8 characters long.");
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setBusyProvider(providerId);
    try {
      await saveApiKey(providerId, raw);
      setInputs((prev) => ({ ...prev, [providerId]: "" }));
      await onUpdated();
      setSuccessMsg(`Saved ${providerId} key securely.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save API key.",
      );
    } finally {
      setBusyProvider(null);
    }
  };

  const handleDelete = async (providerId: BYOKProviderId) => {
    setError(null);
    setSuccessMsg(null);
    setBusyProvider(providerId);
    try {
      await deleteApiKey(providerId);
      await onUpdated();
      setSuccessMsg(`Removed ${providerId} key.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove API key.",
      );
    } finally {
      setBusyProvider(null);
    }
  };

  const handleTestOllama = async () => {
    setTestingOllama(true);
    setOllamaStatus(null);
    try {
      const savedUrl = setOllamaBaseUrl(ollamaUrl);
      setOllamaUrl(savedUrl);
      const res = await discoverLocalOllamaModels(savedUrl);
      await onUpdated();
      if (res.connected) {
        setOllamaStatus({
          ok: true,
          message: `Connected! Detected ${res.models.length} local model${res.models.length === 1 ? "" : "s"}.`,
        });
      } else {
        setOllamaStatus({
          ok: false,
          message: res.error || "Could not connect to Ollama.",
        });
      }
    } finally {
      setTestingOllama(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Power Mode — Optional AI Key Setup"
      title="Power Mode"
      subtitle="Optional · Bring Your Own Key"
      headerAction={
        step === "setup" ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setStep("intro")}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            About Power Mode
          </Button>
        ) : (
          <Badge variant="neutral">Optional</Badge>
        )
      }
    >
      {step === "intro" ? (
        <div className="space-y-5">
          <div className="rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-rail)] p-4">
            <p className="font-serif text-lg text-[var(--text-primary)]">
              OmniChat already works out of the box
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              You don&apos;t need an API key to chat. Turn on Power Mode only if
              you want higher limits, faster speeds, or extra AI models using
              your own free account.
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-[var(--text-secondary)]">
            <li className="flex items-start gap-2.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
              <span>
                <strong className="text-[var(--text-primary)]">
                  Built-in free AI is already active:
                </strong>{" "}
                Chat right away with shared platform models or your own local
                Ollama models—no setup required.
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
              <span>
                <strong className="text-[var(--text-primary)]">
                  Higher limits &amp; more models:
                </strong>{" "}
                Adding a free key from Groq, Google Gemini, OpenRouter, Mistral
                AI, NVIDIA NIM, or Cohere lets you bypass shared daily limits
                and unlock more models.
              </span>
            </li>
            <li className="flex items-start gap-2.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
              <span>
                <strong className="text-[var(--text-primary)]">
                  Encrypted &amp; private:
                </strong>{" "}
                Keys are encrypted with AES-256-GCM on the server, never
                returned in plaintext, and never shared.
              </span>
            </li>
          </ul>

          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              How it works in 3 simple steps
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  01
                </span>
                <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  Create a free account
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Pick Groq, Google AI Studio, OpenRouter, or Mistral.
                </p>
              </div>
              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  02
                </span>
                <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  Copy your API key
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Generate a secret key on their free tier.
                </p>
              </div>
              <div className="corner-brackets rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  03
                </span>
                <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  Paste &amp; Save here
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Your extra models unlock automatically.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Maybe Later
            </Button>
            <Button
              variant="primary"
              brackets
              onClick={() => setStep("setup")}
            >
              Proceed to Power Mode
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-sage)]/35 bg-[var(--accent-sage)]/10 p-3 text-xs text-[var(--accent-sage)]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Keys are encrypted with <strong>AES-256-GCM</strong> on the
              server and are never returned in plaintext or written to logs.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-4 flex items-start gap-2 rounded-[2px] border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 p-3 text-xs text-[var(--accent-sage)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Cloud BYOK Providers */}
          <div className="mt-5 space-y-3">
            {BYOK_PROVIDERS.map((item) => {
              const userKey = keyMap.get(item.id);
              const provider = providerMap.get(item.id);
              const isBusy = busyProvider === item.id;

              let badgeText = "Not Configured";
              let badgeVariant: "neutral" | "success" | "paper" = "neutral";

              if (userKey && userKey.is_valid) {
                badgeText = `Saved (${userKey.key_hint ?? "configured"})`;
                badgeVariant = "success";
              } else if (provider?.has_platform_key) {
                badgeText = "Platform Key Active";
                badgeVariant = "paper";
              }

              return (
                <div
                  key={item.id}
                  className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <Badge variant={badgeVariant}>{badgeText}</Badge>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <Input
                      type="password"
                      value={inputs[item.id]}
                      onChange={(e) =>
                        setInputs((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        userKey
                          ? "Enter new key to replace..."
                          : item.placeholder
                      }
                      disabled={isBusy}
                      aria-label={`${item.label} API Key`}
                      className="flex-1 py-2 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleSave(item.id)}
                        disabled={isBusy || inputs[item.id].trim().length === 0}
                      >
                        {isBusy && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Save
                      </Button>
                      {userKey && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleDelete(item.id)}
                          disabled={isBusy}
                          title={`Remove ${item.label} key`}
                          aria-label={`Remove ${item.label} key`}
                          className="px-2.5 text-[var(--accent-error)] hover:border-[var(--accent-error)] hover:bg-[var(--accent-error)]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Collapsible free API key quick links */}
          <div className="mt-4 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)]">
            <button
              type="button"
              onClick={() => setShowQuickLinks((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-primary)]"
              aria-expanded={showQuickLinks}
            >
              <span>Need a free key? Quick links</span>
              {showQuickLinks ? (
                <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
              )}
            </button>

            {showQuickLinks && (
              <div className="space-y-2.5 border-t border-[var(--border-hairline)] px-4 py-3 text-xs">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Sign in to any provider below, create a free API key, and
                  paste it into the matching field above:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    {
                      name: "Groq",
                      host: "console.groq.com",
                      href: "https://console.groq.com/keys",
                    },
                    {
                      name: "Google Gemini",
                      host: "aistudio.google.com",
                      href: "https://aistudio.google.com/apikey",
                    },
                    {
                      name: "OpenRouter",
                      host: "openrouter.ai/keys",
                      href: "https://openrouter.ai/keys",
                    },
                    {
                      name: "Mistral AI",
                      host: "console.mistral.ai",
                      href: "https://console.mistral.ai/api-keys",
                    },
                    {
                      name: "NVIDIA NIM",
                      host: "build.nvidia.com",
                      href: "https://build.nvidia.com",
                    },
                    {
                      name: "Cohere",
                      host: "dashboard.cohere.com",
                      href: "https://dashboard.cohere.com/api-keys",
                    },
                  ].map((link) => (
                    <a
                      key={link.name}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)]"
                    >
                      <div>
                        <div className="text-xs font-semibold">{link.name}</div>
                        <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                          {link.host}
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Local Ollama Configuration */}
          {enableLocalSection && (
            <div className="mt-5 rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-rail)] p-4">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[var(--text-primary)]" />
                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                  Local Ollama Runtime
                </h3>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Requests go directly from your browser to your local Ollama
                server.
              </p>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Input
                  type="url"
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                  placeholder="http://localhost:11434"
                  aria-label="Ollama Base URL"
                  className="flex-1 py-2 text-xs"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleTestOllama()}
                  disabled={testingOllama}
                >
                  {testingOllama && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Test Connection
                </Button>
              </div>

              {ollamaStatus && (
                <p
                  className={`mt-2.5 font-mono text-[11px] ${
                    ollamaStatus.ok
                      ? "text-[var(--accent-sage)]"
                      : "text-[var(--accent-error)]"
                  }`}
                >
                  {ollamaStatus.message}
                </p>
              )}

              <p className="mt-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                Windows PowerShell CORS tip:{" "}
                <code className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[var(--text-primary)]">
                  setx OLLAMA_ORIGINS &quot;http://localhost:5173,https://*&quot;
                </code>{" "}
                then restart Ollama.
              </p>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

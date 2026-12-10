import type { ChatMessage } from "@/types/chat";
import type { ModelInfo } from "@/types/models";

const OLLAMA_STORAGE_KEY = "omnichat_ollama_url";
const DEFAULT_OLLAMA_URL = "http://localhost:11434";

function normalizeBaseUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  return trimmed || DEFAULT_OLLAMA_URL;
}

export function getOllamaBaseUrl(): string {
  try {
    const stored = window.localStorage.getItem(OLLAMA_STORAGE_KEY);
    return stored ? normalizeBaseUrl(stored) : DEFAULT_OLLAMA_URL;
  } catch {
    return DEFAULT_OLLAMA_URL;
  }
}

export function setOllamaBaseUrl(url: string): string {
  const normalized = normalizeBaseUrl(url);
  try {
    window.localStorage.setItem(OLLAMA_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
  return normalized;
}

export interface OllamaDiscoveryResult {
  connected: boolean;
  models: ModelInfo[];
  error?: string;
}

interface OllamaTagsResponse {
  models?: Array<{
    name?: string;
    model?: string;
  }>;
}

export async function discoverLocalOllamaModels(
  baseUrl?: string,
  timeoutMs = 2500,
): Promise<OllamaDiscoveryResult> {
  const resolvedBase = normalizeBaseUrl(baseUrl ?? getOllamaBaseUrl());
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${resolvedBase}/api/tags`, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      return {
        connected: false,
        models: [],
        error: `Ollama responded with HTTP ${response.status}. Verify \`ollama serve\` is running.`,
      };
    }

    const data = (await response.json()) as OllamaTagsResponse;
    const nowIso = new Date().toISOString();
    const models: ModelInfo[] = (data.models ?? [])
      .map((entry) => entry.name || entry.model || "")
      .filter((name): name is string => Boolean(name))
      .map((name) => ({
        id: `ollama/${name}`,
        provider_id: "ollama",
        provider_model_id: name,
        display_name: name,
        access_mode: "local",
        context_length: null,
        supports_streaming: true,
        supports_vision: false,
        supports_tools: false,
        is_free_tier_eligible: true,
        status: "operational",
        last_verified_at: nowIso,
        requires_user_key: false,
        is_installed_locally: true,
      }));

    return { connected: true, models };
  } catch {
    return {
      connected: false,
      models: [],
      error:
        `Could not connect to Ollama at ${resolvedBase}. Ensure \`ollama serve\` is running ` +
        `and \`OLLAMA_ORIGINS\` allows ${window.location.origin}.`,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export interface StreamLocalOllamaOptions {
  model: string;
  messages: Pick<ChatMessage, "role" | "content">[];
  baseUrl?: string;
  signal?: AbortSignal;
  onDelta: (content: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

interface OllamaChatChunk {
  message?: {
    role?: string;
    content?: string;
  };
  done?: boolean;
  error?: string;
}

export async function streamLocalOllamaChat(
  options: StreamLocalOllamaOptions,
): Promise<void> {
  const { model, messages, baseUrl, signal, onDelta, onDone, onError } =
    options;
  const resolvedBase = normalizeBaseUrl(baseUrl ?? getOllamaBaseUrl());

  let response: Response;
  try {
    response = await fetch(`${resolvedBase}/api/chat`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    onError(
      `Local Ollama at ${resolvedBase} is unreachable. Confirm \`ollama serve\` is running and OLLAMA_ORIGINS is configured. (No silent cloud fallback was performed.)`,
    );
    return;
  }

  if (!response.ok) {
    let detail = `Ollama returned HTTP ${response.status}.`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) {
        detail = errBody.error;
      }
    } catch {
      // Ignore parse error
    }
    onError(detail);
    return;
  }

  if (!response.body) {
    onError("Ollama returned an empty response stream.");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let doneCalled = false;

  const finishOnce = () => {
    if (!doneCalled) {
      doneCalled = true;
      onDone();
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        try {
          const parsed = JSON.parse(line) as OllamaChatChunk;
          if (parsed.error) {
            onError(parsed.error);
            return;
          }
          if (
            parsed.message &&
            typeof parsed.message.content === "string" &&
            parsed.message.content.length > 0
          ) {
            onDelta(parsed.message.content);
          }
          if (parsed.done === true) {
            finishOnce();
          }
        } catch {
          // Ignore malformed NDJSON line
        }
      }
    }

    const tail = (buffer + decoder.decode()).trim();
    if (tail) {
      try {
        const parsed = JSON.parse(tail) as OllamaChatChunk;
        if (parsed.error) {
          onError(parsed.error);
          return;
        }
        if (
          parsed.message &&
          typeof parsed.message.content === "string" &&
          parsed.message.content.length > 0
        ) {
          onDelta(parsed.message.content);
        }
      } catch {
        // Ignore trailing fragment
      }
    }

    finishOnce();
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    onError(
      err instanceof Error
        ? err.message
        : "Local Ollama stream interrupted unexpectedly.",
    );
  } finally {
    reader.releaseLock();
  }
}

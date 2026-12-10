import { API_BASE_URL } from "@/services/api";
import { supabase } from "@/services/supabase";
import type { ChatMessage } from "@/types/chat";
import type { CitationItem } from "@/types/documents";

export interface StreamMetaEvent {
  model_id: string;
  provider_id: string;
}

export interface StreamRecoveryEvent {
  from_model_id: string;
  to_model_id: string;
  to_provider_id: string;
  reason: string;
  category: string;
}

export interface StreamDoneEvent {
  model_id: string;
  provider_id: string;
  recovered: boolean;
  latency_ms: number;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  finish_reason: string | null;
}

export interface StreamCloudChatOptions {
  model_id: string;
  messages: Pick<ChatMessage, "role" | "content">[];
  temperature?: number;
  allow_recovery?: boolean;
  document_ids?: string[];
  rag_top_k?: number;
  signal?: AbortSignal;
  onMeta?: (meta: StreamMetaEvent) => void;
  onCitations?: (citations: CitationItem[]) => void;
  onRecovery?: (recovery: StreamRecoveryEvent) => void;
  onDelta: (content: string) => void;
  onDone?: (done: StreamDoneEvent) => void;
  onError: (message: string, code?: string) => void;
}

function dispatchSseBlock(
  rawBlock: string,
  callbacks: Pick<
    StreamCloudChatOptions,
    "onMeta" | "onCitations" | "onRecovery" | "onDelta" | "onDone" | "onError"
  >,
): void {
  const lines = rawBlock.split("\n");
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (dataLines.length === 0) return;
  const rawData = dataLines.join("\n");

  try {
    const parsed = JSON.parse(rawData) as Record<string, unknown>;
    switch (eventName) {
      case "meta":
        callbacks.onMeta?.(parsed as unknown as StreamMetaEvent);
        break;
      case "citations":
        callbacks.onCitations?.(
          Array.isArray(parsed.citations)
            ? (parsed.citations as CitationItem[])
            : [],
        );
        break;
      case "recovery":
        callbacks.onRecovery?.(parsed as unknown as StreamRecoveryEvent);
        break;
      case "delta":
        if (typeof parsed.content === "string" && parsed.content.length > 0) {
          callbacks.onDelta(parsed.content);
        }
        break;
      case "done":
        callbacks.onDone?.(parsed as unknown as StreamDoneEvent);
        break;
      case "error":
        callbacks.onError(
          typeof parsed.message === "string"
            ? parsed.message
            : "Cloud inference stream error.",
          typeof parsed.code === "string" ? parsed.code : "stream_error",
        );
        break;
      default:
        break;
    }
  } catch {
    // Ignore malformed JSON frames
  }
}

export async function streamCloudChat(
  options: StreamCloudChatOptions,
): Promise<void> {
  const {
    model_id,
    messages,
    temperature = 0.7,
    allow_recovery = true,
    document_ids,
    rag_top_k,
    signal,
    onMeta,
    onCitations,
    onRecovery,
    onDelta,
    onDone,
    onError,
  } = options;

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    onError("Authentication session expired. Please sign in again.", "unauthenticated");
    return;
  }

  const requestPayload: Record<string, unknown> = {
    model_id,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature,
    allow_recovery,
  };
  if (document_ids && document_ids.length > 0) {
    requestPayload.document_ids = document_ids;
    if (rag_top_k !== undefined) {
      requestPayload.rag_top_k = rag_top_k;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/chat/stream`, {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(requestPayload),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    onError(
      err instanceof Error ? err.message : "Failed to connect to OmniChat API.",
      "network_error",
    );
    return;
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code = "http_error";
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
        detail?: string | { error?: { code?: string; message?: string } };
      };
      if (body?.error?.message) {
        message = body.error.message;
        if (body.error.code) code = body.error.code;
      } else if (typeof body?.detail === "string") {
        message = body.detail;
      } else if (body?.detail && typeof body.detail === "object") {
        if (body.detail.error?.message) message = body.detail.error.message;
        if (body.detail.error?.code) code = body.detail.error.code;
      }
    } catch {
      // Ignore parse error on non-JSON error responses
    }
    onError(message, code);
    return;
  }

  if (!response.body) {
    onError("Streaming response body was empty.", "empty_stream");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
      let boundaryIdx = buffer.indexOf("\n\n");
      while (boundaryIdx !== -1) {
        const block = buffer.slice(0, boundaryIdx);
        buffer = buffer.slice(boundaryIdx + 2);
        if (block.trim()) {
          dispatchSseBlock(block, {
            onMeta,
            onCitations,
            onRecovery,
            onDelta,
            onDone,
            onError,
          });
        }
        boundaryIdx = buffer.indexOf("\n\n");
      }
    }

    buffer += decoder.decode().replace(/\r\n/g, "\n");
    if (buffer.trim()) {
      dispatchSseBlock(buffer, {
        onMeta,
        onCitations,
        onRecovery,
        onDelta,
        onDone,
        onError,
      });
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    onError(
      err instanceof Error ? err.message : "Stream interrupted unexpectedly.",
      "stream_interrupted",
    );
  } finally {
    reader.releaseLock();
  }
}

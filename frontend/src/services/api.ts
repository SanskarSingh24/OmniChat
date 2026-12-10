import { supabase } from "@/services/supabase";
import type { HealthResponse } from "@/types/health";

const DEFAULT_API_BASE_URL = import.meta.env.PROD
  ? "/api/v1"
  : "http://localhost:8000/api/v1";
const DEFAULT_TIMEOUT_MS = 10_000;

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = "api_error") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  accessToken?: string;
  auth?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    accessToken,
    auth = false,
    headers,
    signal,
    ...rest
  } = options;

  let resolvedToken = accessToken;
  if (!resolvedToken && auth) {
    const { data } = await supabase.auth.getSession();
    resolvedToken = data.session?.access_token;
    if (!resolvedToken) {
      throw new ApiError("Authentication required.", 401, "unauthenticated");
    }
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", () => controller.abort(), { once: true });
    }
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Accept")) {
    mergedHeaders.set("Accept", "application/json");
  }
  if (
    rest.body &&
    !(rest.body instanceof FormData) &&
    !mergedHeaders.has("Content-Type")
  ) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (resolvedToken && !mergedHeaders.has("Authorization")) {
    mergedHeaders.set("Authorization", `Bearer ${resolvedToken}`);
  }

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: mergedHeaders,
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      let code = "http_error";
      try {
        const body = (await response.json()) as {
          error?: { code?: string; message?: string };
          detail?:
            | string
            | { error?: { code?: string; message?: string } };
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
        // Ignore JSON parse errors on error bodies
      }
      throw new ApiError(message, response.status, code);
    }

    if (
      response.status === 204 ||
      response.headers.get("content-length") === "0"
    ) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("Request timed out", 408, "request_timeout");
    }
    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
      0,
      "network_error",
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function getApiHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}

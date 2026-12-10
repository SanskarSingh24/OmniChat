import { apiFetch } from "@/services/api";
import type { ModelInfo, ProviderInfo } from "@/types/models";

export async function getProviders(): Promise<ProviderInfo[]> {
  return apiFetch<ProviderInfo[]>("/providers", { auth: true });
}

export async function getModels(): Promise<ModelInfo[]> {
  return apiFetch<ModelInfo[]>("/models", { auth: true });
}

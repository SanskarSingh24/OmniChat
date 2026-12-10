import { apiFetch } from "@/services/api";
import type { ApiKeyMetadata, BYOKProviderId } from "@/types/models";

export async function listApiKeys(): Promise<ApiKeyMetadata[]> {
  return apiFetch<ApiKeyMetadata[]>("/keys", { auth: true });
}

export async function saveApiKey(
  providerId: BYOKProviderId,
  apiKey: string,
): Promise<ApiKeyMetadata> {
  return apiFetch<ApiKeyMetadata>(`/keys/${providerId}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify({ api_key: apiKey }),
  });
}

export async function deleteApiKey(providerId: BYOKProviderId): Promise<void> {
  await apiFetch<void>(`/keys/${providerId}`, {
    method: "DELETE",
    auth: true,
  });
}

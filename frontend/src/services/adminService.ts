import { apiFetch } from "@/services/api";
import type {
  AdminModel,
  AdminModelUpdate,
  AdminOverviewResponse,
  AdminProvider,
  AdminProviderUpdate,
  AdminUserSummary,
  AuditLogItem,
} from "@/types/admin";

export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  return apiFetch<AdminOverviewResponse>("/admin/overview", { auth: true });
}

export async function listAdminProviders(): Promise<AdminProvider[]> {
  return apiFetch<AdminProvider[]>("/admin/providers", { auth: true });
}

export async function updateAdminProvider(
  providerId: string,
  payload: AdminProviderUpdate,
): Promise<AdminProvider> {
  return apiFetch<AdminProvider>(
    `/admin/providers/${encodeURIComponent(providerId)}`,
    {
      method: "PATCH",
      auth: true,
      body: JSON.stringify(payload),
    },
  );
}

export async function listAdminModels(): Promise<AdminModel[]> {
  return apiFetch<AdminModel[]>("/admin/models", { auth: true });
}

export async function updateAdminModel(
  modelId: string,
  payload: AdminModelUpdate,
): Promise<AdminModel> {
  // Keep '/' unencoded so FastAPI's {model_id:path} matches cleanly
  return apiFetch<AdminModel>(`/admin/models/${modelId}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function listAdminUsers(
  limit = 100,
): Promise<AdminUserSummary[]> {
  return apiFetch<AdminUserSummary[]>(`/admin/users?limit=${limit}`, {
    auth: true,
  });
}

export async function listAuditLogs(limit = 50): Promise<AuditLogItem[]> {
  return apiFetch<AuditLogItem[]>(`/admin/audit-logs?limit=${limit}`, {
    auth: true,
  });
}

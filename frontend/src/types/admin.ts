export type ProviderStatus =
  | "operational"
  | "degraded"
  | "rate_limited"
  | "quota_exhausted"
  | "unavailable"
  | "unknown";

export interface AdminOverviewResponse {
  total_users: number;
  total_conversations: number;
  total_documents: number;
  total_requests_30d: number;
  recovery_events_30d: number;
  error_events_30d: number;
  active_providers: number;
  active_models: number;
}

export interface AdminProvider {
  id: string;
  name: string;
  access_mode: string;
  base_url: string | null;
  is_enabled: boolean;
  status: ProviderStatus;
  last_verified_at: string | null;
  created_at: string;
}

export interface AdminModel {
  id: string;
  provider_id: string;
  provider_model_id: string;
  display_name: string;
  access_mode: string;
  context_length: number | null;
  supports_streaming: boolean;
  supports_vision: boolean;
  supports_tools: boolean;
  is_free_tier_eligible: boolean;
  is_enabled: boolean;
  status: ProviderStatus;
  last_verified_at: string | null;
  created_at: string;
}

export interface AdminUserSummary {
  id: string;
  email: string | null;
  display_name: string | null;
  role: string;
  selected_mode: string | null;
  onboarding_completed: boolean;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminProviderUpdate {
  is_enabled?: boolean;
  status?: ProviderStatus;
}

export interface AdminModelUpdate {
  is_enabled?: boolean;
  status?: ProviderStatus;
  is_free_tier_eligible?: boolean;
}

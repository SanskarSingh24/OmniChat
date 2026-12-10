export interface ModelUsageBreakdown {
  model_id: string;
  provider_id: string;
  requests: number;
  success_count: number;
  recovered_count: number;
  error_count: number;
  avg_latency_ms: number | null;
  total_tokens: number;
}

export interface DailyUsagePoint {
  date: string;
  requests: number;
  tokens: number;
  errors: number;
}

export interface UsageLogItem {
  id: string;
  provider_id: string | null;
  model_id: string | null;
  access_mode: string | null;
  status: string;
  error_category: string | null;
  recovered_to_model_id: string | null;
  latency_ms: number | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  created_at: string;
}

export interface UserAnalyticsSummaryResponse {
  days: number;
  total_requests: number;
  success_rate: number;
  recovery_count: number;
  error_count: number;
  avg_latency_ms: number | null;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  by_model: ModelUsageBreakdown[];
  daily_series: DailyUsagePoint[];
  recent_logs: UsageLogItem[];
}

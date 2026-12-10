import { apiFetch } from "@/services/api";
import type { UserAnalyticsSummaryResponse } from "@/types/analytics";

export async function getMyAnalytics(
  days: 7 | 30 | 90 = 30,
): Promise<UserAnalyticsSummaryResponse> {
  return apiFetch<UserAnalyticsSummaryResponse>(
    `/analytics/me?days=${days}`,
    { auth: true },
  );
}

import { apiFetch } from "@/services/api";
import type {
  UserPreferences,
  UserPreferencesUpdate,
  UserProfile,
  UserProfileUpdate,
} from "@/types/user";

export async function getMyProfile(accessToken?: string): Promise<UserProfile> {
  return apiFetch<UserProfile>("/users/me", {
    auth: true,
    accessToken,
  });
}

export async function updateMyProfile(
  data: UserProfileUpdate,
  accessToken?: string,
): Promise<UserProfile> {
  return apiFetch<UserProfile>("/users/me", {
    method: "PATCH",
    auth: true,
    accessToken,
    body: JSON.stringify(data),
  });
}

export async function getMyPreferences(
  accessToken?: string,
): Promise<UserPreferences> {
  return apiFetch<UserPreferences>("/users/me/preferences", {
    auth: true,
    accessToken,
  });
}

export async function updateMyPreferences(
  data: UserPreferencesUpdate,
  accessToken?: string,
): Promise<UserPreferences> {
  return apiFetch<UserPreferences>("/users/me/preferences", {
    method: "PATCH",
    auth: true,
    accessToken,
    body: JSON.stringify(data),
  });
}

export type AiMode = "local" | "instant";
export type PrivacyMode = "local_only" | "synced";
export type UserRole = "user" | "admin";

export interface UserProfile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  selected_mode: AiMode | null;
  enabled_modes: AiMode[];
  default_model: string | null;
  privacy_mode: PrivacyMode;
  onboarding_completed: boolean;
  hide_getting_started_guide: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfileUpdate {
  display_name?: string | null;
  avatar_url?: string | null;
}

export interface UserPreferences {
  selected_mode: AiMode | null;
  enabled_modes: AiMode[];
  default_model: string | null;
  privacy_mode: PrivacyMode;
  onboarding_completed: boolean;
  hide_getting_started_guide: boolean;
}

export interface UserPreferencesUpdate {
  selected_mode?: AiMode | null;
  default_model?: string | null;
  privacy_mode?: PrivacyMode;
  onboarding_completed?: boolean;
  hide_getting_started_guide?: boolean;
}

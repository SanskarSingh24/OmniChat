export type AccessMode = "local" | "cloud";
export type BYOKProviderId =
  | "openrouter"
  | "gemini"
  | "groq"
  | "mistral"
  | "nvidia"
  | "cohere";

export interface ProviderInfo {
  id: string;
  name: string;
  access_mode: AccessMode;
  base_url: string | null;
  is_enabled: boolean;
  status: string;
  last_verified_at: string | null;
  has_user_key: boolean;
  has_platform_key: boolean;
}

export interface ModelInfo {
  id: string;
  provider_id: string;
  provider_model_id: string;
  display_name: string;
  access_mode: AccessMode;
  context_length: number | null;
  supports_streaming: boolean;
  supports_vision: boolean;
  supports_tools: boolean;
  is_free_tier_eligible: boolean;
  status: string;
  last_verified_at: string | null;
  requires_user_key: boolean;
  is_installed_locally?: boolean;
}

export interface ApiKeyMetadata {
  provider_id: BYOKProviderId;
  key_hint: string | null;
  is_valid: boolean;
  created_at: string;
  updated_at: string;
}

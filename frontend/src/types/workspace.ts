import type { ChatRole } from "@/types/chat";

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
}

export interface Conversation {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  active_model_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationCreate {
  title?: string;
  project_id?: string | null;
  active_model_id?: string | null;
}

export interface ConversationUpdate {
  title?: string;
  project_id?: string | null;
  active_model_id?: string | null;
}

export interface PersistedMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: ChatRole;
  content: string;
  model_id: string | null;
  provider_id: string | null;
  latency_ms: number | null;
  token_count: number | null;
  created_at: string;
}

export interface MessageCreate {
  role: ChatRole;
  content: string;
  model_id?: string | null;
  provider_id?: string | null;
  latency_ms?: number | null;
  token_count?: number | null;
}

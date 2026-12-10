import type { CitationItem } from "@/types/documents";

export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  model_id?: string;
  provider_id?: string;
  recovered_from?: string;
  recovery_reason?: string;
  citations?: CitationItem[];
  created_at: string;
}

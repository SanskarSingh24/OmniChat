export type DocumentStatus = "pending" | "processing" | "ready" | "failed";

export interface DocumentRecord {
  id: string;
  user_id: string;
  project_id: string | null;
  filename: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  status: DocumentStatus;
  error_message: string | null;
  chunk_count?: number | null;
  created_at: string;
  updated_at: string;
}

export interface CitationItem {
  index: number;
  chunk_id: string;
  document_id: string;
  filename: string;
  chunk_index: number;
  page: number | null;
  similarity: number;
  excerpt: string;
}

export interface RagContextResponse {
  system_prompt: string;
  citations: CitationItem[];
}

import { apiFetch } from "@/services/api";
import { supabase } from "@/services/supabase";
import type { DocumentRecord, RagContextResponse } from "@/types/documents";

export const MAX_DOCUMENT_BYTES = 52_428_800; // 50 MB
export const STORAGE_BUCKET = "user-documents";

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set<string>([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/csv",
  "text/plain",
]);

export const DOCUMENT_FILE_ACCEPT =
  ".pdf,.docx,.csv,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/csv,text/plain";

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".csv": "text/csv",
  ".txt": "text/plain",
};

export type UploadStage = "uploading" | "registering" | "processing";

export function resolveDocumentMimeType(file: File): string {
  if (file.type && ALLOWED_DOCUMENT_MIME_TYPES.has(file.type)) {
    return file.type;
  }
  const lowerName = file.name.toLowerCase();
  for (const [ext, mime] of Object.entries(EXTENSION_MIME_MAP)) {
    if (lowerName.endsWith(ext)) {
      return mime;
    }
  }
  return file.type || "";
}

function sanitizeFilename(filename: string): string {
  const cleaned = filename.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned || "document";
}

export async function listDocuments(
  projectId?: string,
): Promise<DocumentRecord[]> {
  const query = projectId
    ? `?project_id=${encodeURIComponent(projectId)}`
    : "";
  return apiFetch<DocumentRecord[]>(`/documents${query}`, { auth: true });
}

export function validateDocumentFile(file: File): string {
  if (file.size <= 0) {
    throw new Error("File is empty.");
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new Error("File exceeds the 50 MB maximum upload size.");
  }

  const mimeType = resolveDocumentMimeType(file);
  if (!ALLOWED_DOCUMENT_MIME_TYPES.has(mimeType)) {
    throw new Error(
      "Unsupported file type. Allowed formats: PDF, DOCX, CSV, and TXT.",
    );
  }
  return mimeType;
}

export async function uploadAndProcessDocument(
  file: File,
  userId: string,
  projectId?: string | null,
  onStage?: (stage: UploadStage) => void,
): Promise<DocumentRecord> {
  const mimeType = validateDocumentFile(file);

  const safeFilename = sanitizeFilename(file.name);
  const objectId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const storagePath = `${userId}/${objectId}/${safeFilename}`;

  // Step 1: Direct browser-to-Supabase Storage upload (bypasses Vercel 4.5 MB limit)
  onStage?.("uploading");
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "Failed to upload file to storage.");
  }

  // Step 2: Register metadata in FastAPI
  onStage?.("registering");
  let registered: DocumentRecord;
  try {
    registered = await apiFetch<DocumentRecord>("/documents", {
      method: "POST",
      auth: true,
      body: JSON.stringify({
        filename: file.name,
        mime_type: mimeType,
        file_size: file.size,
        storage_path: storagePath,
        project_id: projectId ?? null,
      }),
    });
  } catch (err) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storagePath])
      .catch(() => {});
    throw err;
  }

  // Step 3: Trigger backend parsing, chunking & pgvector embedding
  onStage?.("processing");
  return apiFetch<DocumentRecord>(`/documents/${registered.id}/process`, {
    method: "POST",
    auth: true,
    timeoutMs: 60_000,
  });
}

export async function retryProcessDocument(
  documentId: string,
): Promise<DocumentRecord> {
  return apiFetch<DocumentRecord>(`/documents/${documentId}/process`, {
    method: "POST",
    auth: true,
    timeoutMs: 60_000,
  });
}

export async function deleteDocument(documentId: string): Promise<void> {
  await apiFetch<void>(`/documents/${documentId}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function getRagContext(
  query: string,
  documentIds: string[],
  topK = 5,
): Promise<RagContextResponse> {
  return apiFetch<RagContextResponse>("/documents/context", {
    method: "POST",
    auth: true,
    body: JSON.stringify({
      query,
      document_ids: documentIds,
      top_k: topK,
    }),
  });
}

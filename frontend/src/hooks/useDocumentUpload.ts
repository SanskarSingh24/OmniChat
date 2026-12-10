import { useCallback, useState } from "react";

import {
  uploadAndProcessDocument,
  validateDocumentFile,
  type UploadStage,
} from "@/services/documentService";
import type { DocumentRecord } from "@/types/documents";

export interface DocumentUploadItem {
  localId: string;
  filename: string;
  stage: UploadStage | "error";
  error?: string;
  file: File;
}

interface UseDocumentUploadOptions {
  userId: string;
  projectId?: string | null;
  onSuccess?: (doc: DocumentRecord) => void;
  onFailure?: (filename: string, errorMessage: string) => void;
}

/**
 * Shared 3-step document upload & indexing hook reused by DocumentsPage,
 * ChatPage composer, and DocumentAttachModal.
 */
export function useDocumentUpload({
  userId,
  projectId = null,
  onSuccess,
  onFailure,
}: UseDocumentUploadOptions) {
  const [uploads, setUploads] = useState<DocumentUploadItem[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);

  const runSingleUpload = useCallback(
    async (file: File, localId: string) => {
      try {
        validateDocumentFile(file);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Invalid document file.";
        setLastError(`${file.name}: ${message}`);
        setUploads((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? { ...item, stage: "error", error: message }
              : item,
          ),
        );
        onFailure?.(file.name, message);
        return;
      }

      try {
        const result = await uploadAndProcessDocument(
          file,
          userId,
          projectId,
          (stage) => {
            setUploads((prev) =>
              prev.map((item) =>
                item.localId === localId ? { ...item, stage } : item,
              ),
            );
          },
        );
        setUploads((prev) => prev.filter((item) => item.localId !== localId));
        onSuccess?.(result);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : `Failed to upload ${file.name}.`;
        setLastError(`${file.name}: ${message}`);
        setUploads((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? { ...item, stage: "error", error: message }
              : item,
          ),
        );
        onFailure?.(file.name, message);
      }
    },
    [userId, projectId, onSuccess, onFailure],
  );

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      if (!userId) {
        setLastError("Authentication required to upload documents.");
        return;
      }
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      setLastError(null);
      const batch = fileArray.map((file) => ({
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        filename: file.name,
        stage: "uploading" as const,
        file,
      }));

      setUploads((prev) => [...prev, ...batch]);

      for (const item of batch) {
        await runSingleUpload(item.file, item.localId);
      }
    },
    [userId, runSingleUpload],
  );

  const retryUpload = useCallback(
    async (localId: string) => {
      const target = uploads.find((u) => u.localId === localId);
      if (!target) return;
      setLastError(null);
      setUploads((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? { ...item, stage: "uploading", error: undefined }
            : item,
        ),
      );
      await runSingleUpload(target.file, localId);
    },
    [uploads, runSingleUpload],
  );

  const dismissUpload = useCallback((localId: string) => {
    setUploads((prev) => prev.filter((item) => item.localId !== localId));
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const activeUploads = uploads.filter(
    (u): u is DocumentUploadItem & { stage: UploadStage } =>
      u.stage !== "error",
  );
  const failedUploads = uploads.filter(
    (u): u is DocumentUploadItem & { stage: "error" } => u.stage === "error",
  );

  return {
    uploads,
    activeUploads,
    failedUploads,
    lastError,
    uploadFiles,
    retryUpload,
    dismissUpload,
    clearError,
  };
}

import {
  AlertCircle,
  Check,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  Search,
  UploadCloud,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { UploadStageProgress } from "@/components/ui/UploadStageProgress";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { DOCUMENT_FILE_ACCEPT } from "@/services/documentService";
import type { DocumentRecord } from "@/types/documents";

interface DocumentAttachModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentRecord[];
  attachedIds: string[];
  onToggleDocument: (documentId: string) => void;
  onClearAll: () => void;
  userId?: string;
  projectId?: string | null;
  onDocumentUploaded?: (doc: DocumentRecord) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentAttachModal({
  isOpen,
  onClose,
  documents,
  attachedIds,
  onToggleDocument,
  onClearAll,
  userId = "",
  projectId = null,
  onDocumentUploaded,
}: DocumentAttachModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    activeUploads,
    failedUploads,
    lastError,
    uploadFiles,
    retryUpload,
    dismissUpload,
    clearError,
  } = useDocumentUpload({
    userId,
    projectId,
    onSuccess: (doc) => {
      onDocumentUploaded?.(doc);
    },
  });

  const readyDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (d.status !== "ready") return false;
      if (!q) return true;
      return d.filename.toLowerCase().includes(q);
    });
  }, [documents, searchQuery]);

  const attachedSet = new Set(attachedIds);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      void uploadFiles(event.dataTransfer.files);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Attach Documents for RAG"
      title="Attach Knowledge Documents"
      subtitle="Upload directly or select indexed documents for Cloud & Local Ollama RAG"
      maxWidthClass="max-w-xl"
    >
      {/* Compact Architectural Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-[2px] border border-dashed p-4 text-center transition-colors duration-150 ${
          isDragging
            ? "border-[var(--text-primary)] bg-[var(--bg-hover)]"
            : "border-[var(--bracket-mark)] bg-[var(--bg-rail)] hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={DOCUMENT_FILE_ACCEPT}
          onChange={(e) => {
            if (e.target.files) {
              void uploadFiles(e.target.files);
              e.target.value = "";
            }
          }}
          className="hidden"
        />
        <div className="flex flex-col items-center justify-center gap-1.5">
          <UploadCloud className="h-5 w-5 text-[var(--text-primary)]" />
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Drag &amp; drop files here, or click to browse
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
            PDF, DOCX, CSV, TXT · MAX 50 MB · AUTO-ATTACHED WHEN READY
          </p>
        </div>
      </div>

      {/* Inline Upload Progress & Error Feedback */}
      {(lastError || activeUploads.length > 0 || failedUploads.length > 0) && (
        <div className="mt-3 space-y-2">
          {lastError && (
            <div
              role="alert"
              className="animate-toast-in flex items-start justify-between gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-2.5 text-xs text-[var(--accent-error)]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{lastError}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss upload error"
                className="rounded-[2px] p-0.5 text-[var(--accent-error)] hover:bg-[var(--bg-surface)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeUploads.map((item) => (
            <div
              key={item.localId}
              className="animate-toast-in space-y-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--text-primary)]">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--text-secondary)]" />
                  <span className="truncate">{item.filename}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  {item.stage === "uploading"
                    ? "UPLOADING..."
                    : item.stage === "registering"
                      ? "REGISTERING..."
                      : "INDEXING..."}
                </span>
              </div>
              <UploadStageProgress stage={item.stage} />
            </div>
          ))}

          {failedUploads.map((item) => (
            <div
              key={item.localId}
              className="animate-toast-in flex items-center justify-between gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 px-3 py-2 text-xs text-[var(--accent-error)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">{item.filename}</span>
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void retryUpload(item.localId)}
                  className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent-error)] hover:bg-[var(--accent-error)] hover:text-[#FAF9F5]"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => dismissUpload(item.localId)}
                  aria-label={`Dismiss ${item.filename}`}
                  className="rounded-[2px] p-0.5 hover:bg-[var(--bg-surface)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Searchable & Selectable Previously Uploaded Documents */}
      <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            to="/documents"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
          >
            Open Documents Library
            <ExternalLink className="h-3 w-3" />
          </Link>
          {attachedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Clear ({attachedIds.length})
            </button>
          )}
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search indexed documents..."
            className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
          />
        </div>

        <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
          {readyDocs.length === 0 ? (
            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-6 text-center">
              <FileText className="mx-auto h-6 w-6 text-[var(--text-secondary)]" />
              <p className="mt-2 font-serif text-lg text-[var(--text-primary)]">
                {documents.some((d) => d.status === "ready")
                  ? "No matching documents"
                  : "No indexed documents ready yet"}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Drop a file above to upload &amp; index it directly into this
                chat.
              </p>
              <Link
                to="/documents"
                onClick={onClose}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "mt-3",
                })}
              >
                Manage in Documents Library
              </Link>
            </div>
          ) : (
            readyDocs.map((doc) => {
              const checked = attachedSet.has(doc.id);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onToggleDocument(doc.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[2px] border p-3 text-left transition-colors duration-150 ${
                    checked
                      ? "border-[var(--text-primary)] bg-[var(--bg-hover)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border ${
                        checked
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                          : "border-[var(--bracket-mark)] bg-[var(--bg-surface)]"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {doc.filename}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                        {formatFileSize(doc.file_size)}
                      </p>
                    </div>
                  </div>

                  <Badge variant="success" className="shrink-0">
                    Ready
                  </Badge>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-end border-t border-[var(--border-hairline)] pt-4">
        <Button variant="primary" brackets onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}

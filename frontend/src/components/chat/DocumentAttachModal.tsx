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
            ? "border-[#111110] bg-[#E6E1D6]"
            : "border-[#B8B3A8] bg-[#EFECE5] hover:border-[#111110] hover:bg-[#E6E1D6]"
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
          <UploadCloud className="h-5 w-5 text-[#111110]" />
          <p className="text-xs font-semibold text-[#111110]">
            Drag &amp; drop files here, or click to browse
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#5C5A54]">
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
              className="animate-toast-in flex items-start justify-between gap-2 rounded-[2px] border border-[#A63A2B]/40 bg-[#A63A2B]/10 p-2.5 text-xs text-[#A63A2B]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{lastError}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss upload error"
                className="rounded-[2px] p-0.5 text-[#A63A2B] hover:bg-[#FAF9F5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeUploads.map((item) => (
            <div
              key={item.localId}
              className="animate-toast-in space-y-2 rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-medium text-[#111110]">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#5C5A54]" />
                  <span className="truncate">{item.filename}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.05em] text-[#5C5A54]">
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
              className="animate-toast-in flex items-center justify-between gap-2 rounded-[2px] border border-[#A63A2B]/40 bg-[#A63A2B]/10 px-3 py-2 text-xs text-[#A63A2B]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">{item.filename}</span>
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void retryUpload(item.localId)}
                  className="inline-flex items-center gap-1 rounded-[2px] border border-[#A63A2B]/40 bg-[#FAF9F5] px-2 py-0.5 font-mono text-[10px] uppercase text-[#A63A2B] hover:bg-[#A63A2B] hover:text-[#FAF9F5]"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => dismissUpload(item.localId)}
                  aria-label={`Dismiss ${item.filename}`}
                  className="rounded-[2px] p-0.5 hover:bg-[#FAF9F5]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Searchable & Selectable Previously Uploaded Documents */}
      <div className="mt-4 border-t border-[#DAD6CC] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            to="/documents"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#111110] underline decoration-[#B8B3A8] underline-offset-4 hover:decoration-[#111110]"
          >
            Open Documents Library
            <ExternalLink className="h-3 w-3" />
          </Link>
          {attachedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#5C5A54] hover:text-[#111110]"
            >
              Clear ({attachedIds.length})
            </button>
          )}
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8A847A]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search indexed documents..."
            className="w-full rounded-[2px] border border-[#DAD6CC] bg-[#F5F3EE] py-1.5 pl-8 pr-3 text-xs text-[#111110] placeholder:text-[#8A847A] focus:border-[#111110] focus:outline-none"
          />
        </div>

        <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
          {readyDocs.length === 0 ? (
            <div className="rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] p-6 text-center">
              <FileText className="mx-auto h-6 w-6 text-[#5C5A54]" />
              <p className="mt-2 font-serif text-lg text-[#111110]">
                {documents.some((d) => d.status === "ready")
                  ? "No matching documents"
                  : "No indexed documents ready yet"}
              </p>
              <p className="mt-1 text-xs text-[#5C5A54]">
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
                      ? "border-[#111110] bg-[#E6E1D6]"
                      : "border-[#DAD6CC] bg-[#FAF9F5] hover:border-[#111110] hover:bg-[#E6E1D6]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border ${
                        checked
                          ? "border-[#111110] bg-[#111110] text-[#FAF9F5]"
                          : "border-[#B8B3A8] bg-[#FAF9F5]"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#111110]">
                        {doc.filename}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#5C5A54]">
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

      <div className="mt-5 flex justify-end border-t border-[#DAD6CC] pt-4">
        <Button variant="primary" brackets onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Folder,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import {
  WorkspaceDropdown,
  WorkspaceNavTabs,
} from "@/components/common/WorkspaceNav";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { buttonClasses } from "@/components/ui/Button";
import { UploadStageProgress } from "@/components/ui/UploadStageProgress";
import { useAuth } from "@/contexts/AuthContext";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import {
  DOCUMENT_FILE_ACCEPT,
  deleteDocument,
  listDocuments,
  retryProcessDocument,
  type UploadStage,
} from "@/services/documentService";
import { listProjects } from "@/services/workspaceService";
import type { DocumentRecord, DocumentStatus } from "@/types/documents";
import type { Project } from "@/types/workspace";

const STAGE_LABELS: Record<UploadStage, string> = {
  uploading: "Uploading to private storage...",
  registering: "Registering...",
  processing: "Parsing & indexing...",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatMimeLabel(mimeType: string): string {
  if (mimeType === "application/pdf") return "PDF";
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "DOCX";
  }
  if (mimeType === "text/csv") return "CSV";
  if (mimeType === "text/plain") return "TXT";
  return mimeType;
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  const config = {
    ready: {
      variant: "success" as const,
      icon: CheckCircle2,
      label: "Ready",
    },
    processing: {
      variant: "paper" as const,
      icon: Loader2,
      label: "Processing",
    },
    pending: {
      variant: "neutral" as const,
      icon: Clock,
      label: "Pending",
    },
    failed: {
      variant: "error" as const,
      icon: AlertCircle,
      label: "Failed",
    },
  }[status];

  const Icon = config.icon;
  return (
    <Badge variant={config.variant}>
      <Icon
        className={`h-3 w-3 ${status === "processing" ? "animate-spin" : ""}`}
      />
      {config.label}
    </Badge>
  );
}

export function DocumentsPage() {
  const { user, profile } = useAuth();
  const userId = profile?.id ?? user?.id ?? "";

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [uploadProjectId, setUploadProjectId] = useState<string>("");
  const [filterProjectId, setFilterProjectId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsRes, projectsRes] = await Promise.all([
        listDocuments(),
        listProjects().catch(() => [] as Project[]),
      ]);
      setDocuments(docsRes);
      setProjects(projectsRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load documents.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const { activeUploads, uploadFiles } = useDocumentUpload({
    userId,
    projectId: uploadProjectId || null,
    onSuccess: (result) => {
      setDocuments((prev) => [
        result,
        ...prev.filter((d) => d.id !== result.id),
      ]);
    },
    onFailure: (filename, message) => {
      setError(`${filename}: ${message}`);
      void loadData();
    },
  });

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filterProjectId !== "all") {
        if (filterProjectId === "none" && doc.project_id !== null) return false;
        if (
          filterProjectId !== "none" &&
          doc.project_id !== filterProjectId
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        doc.filename.toLowerCase().includes(q) ||
        formatMimeLabel(doc.mime_type).toLowerCase().includes(q)
      );
    });
  }, [documents, filterProjectId, searchQuery]);

  const handleFiles = async (files: FileList | File[]) => {
    setError(null);
    await uploadFiles(files);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 0) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const handleRetry = async (documentId: string) => {
    setRetryingId(documentId);
    setError(null);
    try {
      const updated = await retryProcessDocument(documentId);
      setDocuments((prev) =>
        prev.map((d) => (d.id === documentId ? updated : d)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reprocess document.",
      );
    } finally {
      setRetryingId(null);
    }
  };

  const handleDelete = async (documentId: string) => {
    setError(null);
    try {
      await deleteDocument(documentId);
      setDocuments((prev) => prev.filter((d) => d.id !== documentId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete document.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link to="/chat" aria-label="OmniChat Workspace">
            <OmniChatLogo size="sm" subtitle="Documents" />
          </Link>

          <WorkspaceNavTabs />

          <div className="flex items-center gap-2">
            <ThemeToggle iconOnly className="h-8 w-8" />

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <WorkspaceDropdown
              isAdmin={profile?.role === "admin"}
              label="Navigate"
            />
            <UserAccountMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="animate-toast-in flex items-start justify-between gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="text-[var(--accent-error)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Upload Zone */}
        <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
            <div>
              <h2 className="font-serif text-xl leading-none text-[var(--text-primary)]">
                Upload Document
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Supported formats: PDF, DOCX, CSV, TXT — up to 50 MB per file.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Folder className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <select
                aria-label="Assign uploaded document to project"
                value={uploadProjectId}
                onChange={(e) => setUploadProjectId(e.target.value)}
                className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
              >
                <option value="">No Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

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
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-[2px] border border-dashed p-8 text-center transition-colors duration-150 ${
              isDragging
                ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                : "border-[var(--bracket-mark)] bg-[var(--bg-rail)]/60 hover:border-[var(--text-primary)] hover:bg-[var(--bg-rail)]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={DOCUMENT_FILE_ACCEPT}
              onChange={(e) => {
                if (e.target.files) {
                  void handleFiles(e.target.files);
                  e.target.value = "";
                }
              }}
              className="hidden"
            />
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              Drag &amp; drop files here, or click to browse
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Files upload safely to your private storage so you can ask
              questions about them in chat.
            </p>
          </div>

          {/* Active Upload Progress */}
          {activeUploads.length > 0 && (
            <div className="mt-4 space-y-2">
              {activeUploads.map((item) => (
                <div
                  key={item.localId}
                  className="animate-toast-in space-y-2 rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-rail)] px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--text-primary)]" />
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {item.filename}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                      {STAGE_LABELS[item.stage]}
                    </span>
                  </div>
                  <UploadStageProgress stage={item.stage} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Filter & Document List */}
        <section className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents by name or type..."
                className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter documents by project"
                value={filterProjectId}
                onChange={(e) => setFilterProjectId(e.target.value)}
                className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
              >
                <option value="all">All Projects</option>
                <option value="none">No Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Loading your documents...
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-12 text-center">
              <FileText className="mx-auto h-7 w-7 text-[var(--text-secondary)]" />
              <p className="mt-3 font-serif text-xl text-[var(--text-primary)]">
                No documents found
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Upload a PDF, DOCX, CSV, or TXT document above to enable
                grounded RAG chat.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <th className="py-2.5 pr-4 font-semibold">Filename</th>
                    <th className="py-2.5 pr-4 font-semibold">Type</th>
                    <th className="py-2.5 pr-4 font-semibold">Size</th>
                    <th className="py-2.5 pr-4 font-semibold">Project</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 pr-4 font-semibold">Uploaded</th>
                    <th className="py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {filteredDocuments.map((doc) => {
                    const isRetrying = retryingId === doc.id;
                    const isConfirmDelete = confirmDeleteId === doc.id;

                    return (
                      <tr key={doc.id} className="hover:bg-[var(--bg-rail)]/60">
                        <td className="py-3 pr-4">
                          <div className="font-medium text-[var(--text-primary)]">
                            {doc.filename}
                          </div>
                          {doc.status === "failed" && doc.error_message && (
                            <p
                              className="mt-0.5 text-[11px] text-[var(--accent-error)]"
                              title={doc.error_message}
                            >
                              {doc.error_message}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="neutral">
                            {formatMimeLabel(doc.mime_type)}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 font-mono text-[var(--text-secondary)]">
                          {formatFileSize(doc.file_size)}
                        </td>
                        <td className="py-3 pr-4 text-[var(--text-secondary)]">
                          {doc.project_id
                            ? projectMap.get(doc.project_id) ?? "Project"
                            : "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={doc.status} />
                        </td>
                        <td className="py-3 pr-4 font-mono text-[var(--text-secondary)]">
                          {new Date(doc.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {(doc.status === "failed" ||
                              doc.status === "pending") && (
                              <button
                                type="button"
                                onClick={() => void handleRetry(doc.id)}
                                disabled={isRetrying}
                                className={buttonClasses({
                                  variant: "secondary",
                                  size: "sm",
                                })}
                              >
                                <RefreshCw
                                  className={`h-3 w-3 ${
                                    isRetrying ? "animate-spin" : ""
                                  }`}
                                />
                                Retry
                              </button>
                            )}

                            {isConfirmDelete ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(doc.id)}
                                  className="rounded-[2px] bg-[var(--accent-error)] px-2 py-1 font-mono text-[10px] font-semibold uppercase text-[#FAF9F5]"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-[2px] px-1.5 py-1 font-mono text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(doc.id)}
                                title={`Delete ${doc.filename}`}
                                aria-label={`Delete ${doc.filename}`}
                                className="rounded-[2px] border border-transparent p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-error)]/40 hover:bg-[var(--accent-error)]/10 hover:text-[var(--accent-error)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Loader2,
  Paperclip,
  Search,
} from "lucide-react";
import { Modal } from "../ui/Modal";
import { listMessages } from "../../services/workspaceService";
import type { ChatMessage } from "../../types/chat";
import type { DocumentRecord } from "../../types/documents";
import type { Conversation } from "../../types/workspace";

interface LibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentRecord[];
  attachedDocumentIds: string[];
  onToggleAttachDocument: (documentId: string) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  currentMessages: ChatMessage[];
  isLocalOnlyPrivacy: boolean;
  onSelectConversation: (conversationId: string) => void;
}

type LibraryTab = "documents" | "outputs";

interface GeneratedArtifact {
  id: string;
  filename: string;
  language: string;
  content: string;
  conversationId: string | null;
  conversationTitle: string;
  createdAt: string;
}

const LANG_EXTENSION_MAP: Record<string, string> = {
  python: "py",
  py: "py",
  typescript: "ts",
  ts: "ts",
  tsx: "tsx",
  javascript: "js",
  js: "js",
  jsx: "jsx",
  sql: "sql",
  json: "json",
  html: "html",
  css: "css",
  bash: "sh",
  sh: "sh",
  shell: "sh",
  powershell: "ps1",
  yaml: "yaml",
  yml: "yml",
  markdown: "md",
  md: "md",
  csv: "csv",
  rust: "rs",
  go: "go",
  java: "java",
  cpp: "cpp",
  c: "c",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatMimeShort(mime: string): string {
  if (mime === "application/pdf") return "PDF";
  if (mime.includes("wordprocessingml")) return "DOCX";
  if (mime === "text/csv") return "CSV";
  if (mime === "text/plain") return "TXT";
  return mime.split("/").pop()?.toUpperCase() || "FILE";
}

function formatShortDate(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function inferFilename(
  language: string,
  code: string,
  blockIndex: number
): string {
  const firstLine = code.split(/\r?\n/)[0]?.trim() || "";
  const commentMatch = firstLine.match(
    /^(?:\/\/|#|--|\/\*|<!--)\s*(?:file:\s*)?([a-zA-Z0-9_.\-/]+\.[a-zA-Z0-9]{1,8})/i
  );
  if (commentMatch && commentMatch[1]) {
    const basename = commentMatch[1].split("/").pop();
    if (basename) return basename;
  }

  const normalizedLang = language.trim().toLowerCase();
  const ext = LANG_EXTENSION_MAP[normalizedLang] || "txt";
  return `output-${blockIndex + 1}.${ext}`;
}

function extractArtifactsFromMessages(
  messages: Array<{
    id: string;
    role: string;
    content: string;
    created_at: string;
  }>,
  conversationId: string | null,
  conversationTitle: string
): GeneratedArtifact[] {
  const results: GeneratedArtifact[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)```/g;

  for (const msg of messages) {
    if (msg.role !== "assistant" || !msg.content.includes("```")) continue;
    let match: RegExpExecArray | null;
    let blockIndex = 0;
    fenceRegex.lastIndex = 0;

    while ((match = fenceRegex.exec(msg.content)) !== null) {
      const language = (match[1] || "text").trim().toLowerCase();
      const body = match[2]?.trimEnd() || "";
      if (!body.trim()) continue;

      results.push({
        id: `${msg.id}-${blockIndex}`,
        filename: inferFilename(language, body, blockIndex),
        language: language || "text",
        content: body,
        conversationId,
        conversationTitle,
        createdAt: msg.created_at,
      });
      blockIndex += 1;
    }
  }

  return results;
}

export const LibraryModal: React.FC<LibraryModalProps> = ({
  isOpen,
  onClose,
  documents,
  attachedDocumentIds,
  onToggleAttachDocument,
  conversations,
  activeConversationId,
  currentMessages,
  isLocalOnlyPrivacy,
  onSelectConversation,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<LibraryTab>("documents");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [persistedArtifacts, setPersistedArtifacts] = useState<
    GeneratedArtifact[]
  >([]);
  const [loadingOutputs, setLoadingOutputs] = useState(false);

  // Load real generated outputs from stored conversations when the Outputs tab is opened
  useEffect(() => {
    if (!isOpen || activeTab !== "outputs" || isLocalOnlyPrivacy) {
      return;
    }

    let cancelled = false;
    const recentConvs = conversations
      .filter((conv) => conv.id !== activeConversationId)
      .slice(0, 15);

    if (recentConvs.length === 0) {
      setPersistedArtifacts([]);
      setLoadingOutputs(false);
      return;
    }

    const loadOutputs = async () => {
      setLoadingOutputs(true);
      try {
        const fetched = await Promise.all(
          recentConvs.map(async (conv) => {
            try {
              const msgs = await listMessages(conv.id);
              return extractArtifactsFromMessages(msgs, conv.id, conv.title);
            } catch {
              return [] as GeneratedArtifact[];
            }
          })
        );
        if (!cancelled) {
          setPersistedArtifacts(fetched.flat());
        }
      } finally {
        if (!cancelled) {
          setLoadingOutputs(false);
        }
      }
    };

    void loadOutputs();
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    activeTab,
    isLocalOnlyPrivacy,
    conversations,
    activeConversationId,
  ]);

  const currentConversationTitle = useMemo(() => {
    if (!activeConversationId) return "Current Chat";
    return (
      conversations.find((c) => c.id === activeConversationId)?.title ||
      "Current Chat"
    );
  }, [activeConversationId, conversations]);

  const currentArtifacts = useMemo(() => {
    return extractArtifactsFromMessages(
      currentMessages,
      activeConversationId,
      currentConversationTitle
    );
  }, [currentMessages, activeConversationId, currentConversationTitle]);

  const allArtifacts = useMemo(() => {
    const combined = [...currentArtifacts, ...persistedArtifacts];
    combined.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return combined;
  }, [currentArtifacts, persistedArtifacts]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDocuments = useMemo(() => {
    if (!normalizedQuery) return documents;
    return documents.filter((doc) =>
      doc.filename.toLowerCase().includes(normalizedQuery)
    );
  }, [documents, normalizedQuery]);

  const filteredArtifacts = useMemo(() => {
    if (!normalizedQuery) return allArtifacts;
    return allArtifacts.filter(
      (item) =>
        item.filename.toLowerCase().includes(normalizedQuery) ||
        item.language.toLowerCase().includes(normalizedQuery) ||
        item.conversationTitle.toLowerCase().includes(normalizedQuery) ||
        item.content.toLowerCase().includes(normalizedQuery)
    );
  }, [allArtifacts, normalizedQuery]);

  const handleCopyArtifact = async (artifact: GeneratedArtifact) => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopiedId(artifact.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === artifact.id ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadArtifact = (artifact: GeneratedArtifact) => {
    const blob = new Blob([artifact.content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = artifact.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Workspace Library"
      title="Library"
      subtitle="Uploaded RAG documents and conversation-generated code outputs"
      maxWidthClass="max-w-3xl"
      headerAction={
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/documents");
          }}
          className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          Manage Documents
          <ArrowUpRight className="h-3 w-3" />
        </button>
      }
    >
      {/* Hairline Tabs + Search */}
      <div className="mb-4 flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`relative inline-flex items-center gap-1.5 pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors ${
              activeTab === "documents"
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Uploaded Documents
            <span className="rounded-[2px] bg-[var(--bg-rail)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
              {documents.length}
            </span>
            {activeTab === "documents" && (
              <span className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[var(--accent-terracotta)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("outputs")}
            className={`relative inline-flex items-center gap-1.5 pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors ${
              activeTab === "outputs"
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Generated Files & Outputs
            {allArtifacts.length > 0 && (
              <span className="rounded-[2px] bg-[var(--bg-rail)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                {allArtifacts.length}
              </span>
            )}
            {activeTab === "outputs" && (
              <span className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[var(--accent-terracotta)]" />
            )}
          </button>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === "documents"
                ? "Filter documents..."
                : "Filter generated files..."
            }
            className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Tab 1: Uploaded Documents */}
      {activeTab === "documents" ? (
        filteredDocuments.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-[var(--bracket-mark)] bg-[var(--bg-rail)]/60 px-6 py-10 text-center">
            <FolderOpen className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
            <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
              {documents.length === 0
                ? "No uploaded documents yet."
                : "No documents match your filter."}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Upload PDF, DOCX, CSV, or TXT files directly from the chat composer or Documents page.
            </p>
          </div>
        ) : (
          <div className="max-h-[55vh] divide-y divide-[var(--border-hairline)] overflow-y-auto rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            {filteredDocuments.map((doc) => {
              const isAttached = attachedDocumentIds.includes(doc.id);
              const isReady = doc.status === "ready";
              return (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--bg-hover)]/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {doc.filename}
                      </span>
                      <span className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                        {formatMimeShort(doc.mime_type)}
                      </span>
                      {doc.status === "ready" ? (
                        <span className="inline-flex items-center gap-1 rounded-[2px] bg-[var(--accent-sage-tint)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--accent-sage)]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
                          READY
                        </span>
                      ) : doc.status === "failed" ? (
                        <span className="rounded-[2px] bg-[var(--accent-error)]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--accent-error)]">
                          FAILED
                        </span>
                      ) : (
                        <span className="rounded-[2px] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                          {doc.status}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                      {formatFileSize(doc.file_size)}
                      {typeof doc.chunk_count === "number"
                        ? ` · ${doc.chunk_count} chunks`
                        : ""}
                      {doc.created_at
                        ? ` · Uploaded ${formatShortDate(doc.created_at)}`
                        : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!isReady}
                    onClick={() => onToggleAttachDocument(doc.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      isAttached
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <Paperclip className="h-3 w-3" />
                    {isAttached ? "Attached" : "Attach to Chat"}
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : loadingOutputs && allArtifacts.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-12 font-mono text-xs text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Scanning conversations for generated files...
        </div>
      ) : filteredArtifacts.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[var(--bracket-mark)] bg-[var(--bg-rail)]/60 px-6 py-10 text-center">
          <Code2 className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
          <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
            {allArtifacts.length === 0
              ? "Files and code outputs generated in your conversations will appear here."
              : "No generated outputs match your filter."}
          </p>
          {loadingOutputs && (
            <p className="mt-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
              Scanning remaining conversations...
            </p>
          )}
        </div>
      ) : (
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {loadingOutputs && (
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading more conversation outputs...
            </div>
          )}

          {filteredArtifacts.map((artifact) => {
            const isCopied = copiedId === artifact.id;
            const previewLines = artifact.content
              .split(/\r?\n/)
              .slice(0, 6)
              .join("\n");

            return (
              <div
                key={artifact.id}
                className="overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-rail)] px-3.5 py-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {artifact.filename}
                      </span>
                      <span className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                        {artifact.language}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                      From: {artifact.conversationTitle}
                      {artifact.createdAt
                        ? ` · ${formatShortDate(artifact.createdAt)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyArtifact(artifact)}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[var(--accent-sage)]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadArtifact(artifact)}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </button>

                    {artifact.conversationId && (
                      <button
                        type="button"
                        onClick={() => {
                          if (artifact.conversationId) {
                            onSelectConversation(artifact.conversationId);
                            onClose();
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
                      >
                        Open Chat
                      </button>
                    )}
                  </div>
                </div>

                <pre className="max-h-32 overflow-x-auto bg-[#141413] p-3 font-mono text-[11px] leading-relaxed text-[#FAF9F5]">
                  <code>{previewLines}</code>
                </pre>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
};

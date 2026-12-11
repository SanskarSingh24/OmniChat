import {
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Button } from "@/components/ui/Button";
import type { Conversation, Project } from "@/types/workspace";

interface WorkspaceSidebarProps {
  isOpen: boolean;
  onCollapseSidebar: () => void;
  onCloseMobile: () => void;
  projects: Project[];
  conversations: Conversation[];
  pinnedIds: string[];
  selectedProjectId: string | null;
  activeConversationId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectProject: (projectId: string | null) => void;
  onCreateProject: (name: string, description?: string) => Promise<void>;
  onRenameProject: (projectId: string, name: string) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onSelectConversation: (conversation: Conversation) => void;
  onTogglePinConversation: (conversationId: string) => void;
  onNewChat: () => void;
  onOpenLibrary: () => void;
  libraryCount?: number;
  onRenameConversation: (
    conversationId: string,
    title: string,
  ) => Promise<void>;
  onMoveConversation: (
    conversationId: string,
    projectId: string | null,
  ) => Promise<void>;
  onDeleteConversation: (conversationId: string) => Promise<void>;
  onOpenPowerMode: () => void;
  configuredKeysCount?: number;
  disabled?: boolean;
  localOnlyNotice?: boolean;
}

export function WorkspaceSidebar({
  isOpen,
  onCollapseSidebar,
  onCloseMobile,
  projects,
  conversations,
  pinnedIds,
  selectedProjectId,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onSelectConversation,
  onTogglePinConversation,
  onNewChat,
  onOpenLibrary,
  libraryCount = 0,
  onRenameConversation,
  onMoveConversation,
  onDeleteConversation,
  onOpenPowerMode,
  configuredKeysCount = 0,
  disabled = false,
  localOnlyNotice = false,
}: WorkspaceSidebarProps) {
  // Collapsible Projects group
  const [projectsExpanded, setProjectsExpanded] = useState(true);

  // New Project inline form
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);

  // Project inline rename/delete
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectName, setEditingProjectName] = useState("");
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<
    string | null
  >(null);

  // Conversation inline rename/move/delete
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingConvTitle, setEditingConvTitle] = useState("");
  const [movingConvId, setMovingConvId] = useState<string | null>(null);
  const [confirmDeleteConvId, setConfirmDeleteConvId] = useState<string | null>(
    null,
  );

  const handleCreateProjectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed || creatingProject) return;
    setCreatingProject(true);
    try {
      await onCreateProject(trimmed, newProjectDesc.trim() || undefined);
      setNewProjectName("");
      setNewProjectDesc("");
      setShowNewProject(false);
    } finally {
      setCreatingProject(false);
    }
  };

  const handleSaveProjectRename = async (projectId: string) => {
    const trimmed = editingProjectName.trim();
    if (!trimmed) return;
    await onRenameProject(projectId, trimmed);
    setEditingProjectId(null);
  };

  const handleSaveConvRename = async (convId: string) => {
    const trimmed = editingConvTitle.trim();
    if (!trimmed) return;
    await onRenameConversation(convId, trimmed);
    setEditingConvId(null);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredConversations = normalizedQuery
    ? conversations.filter((conv) =>
        conv.title.toLowerCase().includes(normalizedQuery),
      )
    : conversations;

  const pinnedConversations = filteredConversations.filter((conv) =>
    pinnedIds.includes(conv.id),
  );
  const recentConversations = filteredConversations.filter(
    (conv) => !pinnedIds.includes(conv.id),
  );

  const renderConversationRow = (conv: Conversation, isPinned: boolean) => {
    const isActive = activeConversationId === conv.id;
    const isEditing = editingConvId === conv.id;
    const isMoving = movingConvId === conv.id;
    const isConfirmDelete = confirmDeleteConvId === conv.id;

    return (
      <div
        key={conv.id}
        className={`group rounded-[2px] border-l-2 px-2 py-1.5 text-xs transition-[background-color,border-color,color] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isActive
            ? "border-[var(--text-primary)] bg-[var(--bg-hover)] font-semibold text-[var(--text-primary)]"
            : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        }`}
      >
        {isEditing ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={editingConvTitle}
              onChange={(e) => setEditingConvTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  void handleSaveConvRename(conv.id);
                } else if (e.key === "Escape") {
                  setEditingConvId(null);
                }
              }}
              autoFocus
              className="min-w-0 flex-1 rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleSaveConvRename(conv.id)}
              aria-label="Save conversation title"
              className="p-0.5 text-[var(--accent-sage)]"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => {
                onSelectConversation(conv);
                onCloseMobile();
              }}
              className="min-w-0 flex-1 truncate text-left"
              title={conv.title}
            >
              {conv.title}
            </button>

            {isConfirmDelete ? (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    void onDeleteConversation(conv.id);
                    setConfirmDeleteConvId(null);
                  }}
                  className="rounded-[2px] bg-[var(--accent-error)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#FAF9F5]"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteConvId(null)}
                  className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onTogglePinConversation(conv.id)}
                  title={isPinned ? "Unpin" : "Pin"}
                  aria-label={
                    isPinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`
                  }
                  className={`rounded-[2px] p-1 transition-colors ${
                    isPinned
                      ? "text-[var(--accent-terracotta)] hover:bg-[var(--bg-surface)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {isPinned ? (
                    <PinOff className="h-3 w-3" />
                  ) : (
                    <Pin className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingConvId(conv.id);
                    setEditingConvTitle(conv.title);
                    setMovingConvId(null);
                  }}
                  title="Rename"
                  aria-label={`Rename ${conv.title}`}
                  className="rounded-[2px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMovingConvId((prev) =>
                      prev === conv.id ? null : conv.id,
                    )
                  }
                  title="Move to Project"
                  aria-label={`Move ${conv.title} to project`}
                  className="rounded-[2px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <FolderInput className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteConvId(conv.id)}
                  title="Delete"
                  aria-label={`Delete ${conv.title}`}
                  className="rounded-[2px] p-1 text-[var(--text-secondary)] hover:bg-[var(--accent-error)]/15 hover:text-[var(--accent-error)]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {isMoving && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <select
              aria-label="Select destination project"
              value={conv.project_id ?? ""}
              onChange={(e) => {
                const nextPid = e.target.value || null;
                void onMoveConversation(conv.id, nextPid);
                setMovingConvId(null);
              }}
              className="flex-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
            >
              <option value="">No Project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMovingConvId(null)}
              className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    );
  };

  const sidebarBody = (
    <aside className="flex h-full w-72 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]">
      {/* Split-Edge Sidebar Header (h-14 aligns with main top bar) */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <Link to="/" aria-label="OmniChat Home" className="shrink-0">
          <OmniChatLogo size="sm" />
        </Link>

        <button
          type="button"
          onClick={onCollapseSidebar}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="ml-auto rounded-[2px] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* 1. New Chat + 2. Library */}
      <div className="space-y-2 border-b border-[var(--border-hairline)] p-3">
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full"
        >
          <Plus className="h-3.5 w-3.5" />
          New Chat
        </Button>

        <button
          type="button"
          onClick={() => {
            onOpenLibrary();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <span className="flex items-center gap-2">
            <FolderOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <span>Library</span>
          </span>
          <span className="rounded-[2px] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
            {libraryCount}
          </span>
        </button>
      </div>

      {/* Scrollable Workspace Sections */}
      {localOnlyNotice ? (
        <div className="flex-1 overflow-y-auto p-3">
          <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em]">
              Local-Only Privacy Active
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Conversations stay strictly in-memory for this session and are not
              synced to Supabase.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-5 overflow-y-auto p-3">
          {/* 3. Projects Section */}
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => setProjectsExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {projectsExpanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
                Projects
              </button>
              <button
                type="button"
                onClick={() => {
                  setProjectsExpanded(true);
                  setShowNewProject((prev) => !prev);
                }}
                title="New Project"
                aria-label="New Project"
                className="rounded-[2px] p-1 text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </div>

            {projectsExpanded && (
              <>
                {showNewProject && (
                  <form
                    onSubmit={(e) => void handleCreateProjectSubmit(e)}
                    className="animate-toast-in mb-2 space-y-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5"
                  >
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="Project name"
                      autoFocus
                      className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={500}
                      value={newProjectDesc}
                      onChange={(e) => setNewProjectDesc(e.target.value)}
                      placeholder="Description (optional)"
                      className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowNewProject(false)}
                        className="rounded-[2px] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={creatingProject || !newProjectName.trim()}
                        className="rounded-[2px] bg-[var(--btn-primary-bg)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-50"
                      >
                        Create
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectProject(null)}
                    className={`flex w-full items-center gap-2 rounded-[2px] border-l-2 px-2.5 py-1.5 text-left text-xs transition-colors duration-150 ${
                      selectedProjectId === null
                        ? "border-[var(--text-primary)] bg-[var(--bg-hover)] font-semibold text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span>All Chats</span>
                  </button>

                  {projects.map((project) => {
                    const isSelected = selectedProjectId === project.id;
                    const isEditing = editingProjectId === project.id;
                    const isConfirmDelete =
                      confirmDeleteProjectId === project.id;

                    return (
                      <div
                        key={project.id}
                        className={`group flex items-center justify-between gap-1 rounded-[2px] border-l-2 px-2 py-1.5 text-xs transition-colors duration-150 ${
                          isSelected
                            ? "border-[var(--text-primary)] bg-[var(--bg-hover)] font-semibold text-[var(--text-primary)]"
                            : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {isEditing ? (
                          <div className="flex flex-1 items-center gap-1">
                            <input
                              type="text"
                              value={editingProjectName}
                              onChange={(e) =>
                                setEditingProjectName(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  void handleSaveProjectRename(project.id);
                                } else if (e.key === "Escape") {
                                  setEditingProjectId(null);
                                }
                              }}
                              autoFocus
                              className="min-w-0 flex-1 rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleSaveProjectRename(project.id)
                              }
                              aria-label="Save project name"
                              className="p-0.5 text-[var(--accent-sage)]"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onSelectProject(project.id)}
                              title={project.description || project.name}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <Folder className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{project.name}</span>
                            </button>

                            {isConfirmDelete ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteProject(project.id);
                                    setConfirmDeleteProjectId(null);
                                  }}
                                  className="rounded-[2px] bg-[var(--accent-error)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#FAF9F5]"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteProjectId(null)
                                  }
                                  className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProjectId(project.id);
                                    setEditingProjectName(project.name);
                                  }}
                                  aria-label={`Rename ${project.name}`}
                                  className="rounded-[2px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteProjectId(project.id)
                                  }
                                  aria-label={`Delete ${project.name}`}
                                  className="rounded-[2px] p-1 text-[var(--text-secondary)] hover:bg-[var(--accent-error)]/15 hover:text-[var(--accent-error)]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* 4. Pinned Section */}
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Pinned
              </span>
              {pinnedConversations.length > 0 && (
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {pinnedConversations.length}
                </span>
              )}
            </div>

            {pinnedConversations.length === 0 ? (
              <p className="px-2 py-1 text-[11px] text-[var(--text-muted)]">
                {normalizedQuery
                  ? "No pinned chats match."
                  : "Pin important chats from hover actions."}
              </p>
            ) : (
              <div className="space-y-0.5">
                {pinnedConversations.map((conv) =>
                  renderConversationRow(conv, true),
                )}
              </div>
            )}
          </div>

          {/* 5. Chat Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search chats..."
              disabled={disabled}
              className="w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none disabled:opacity-50"
            />
          </div>

          {/* 6. Recents Section */}
          <div>
            <div className="mb-2 px-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Recents
            </div>

            {recentConversations.length === 0 ? (
              <p className="px-2 py-2 text-xs text-[var(--text-muted)]">
                {normalizedQuery
                  ? "No matching recent chats."
                  : pinnedConversations.length > 0
                    ? "No unpinned recent chats."
                    : "No conversations yet."}
              </p>
            ) : (
              <div className="space-y-0.5">
                {recentConversations.map((conv) =>
                  renderConversationRow(conv, false),
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pinned Footer Tools: Power Mode */}
      <div className="border-t border-[var(--border-hairline)] p-3">
        <button
          type="button"
          onClick={() => {
            onOpenPowerMode();
            onCloseMobile();
          }}
          className="corner-brackets group flex w-full items-start gap-2.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-left transition-colors duration-150 hover:border-[var(--text-primary)]"
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
            <Zap className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                Power Mode
              </span>
              {configuredKeysCount > 0 ? (
                <Badge variant="success">{configuredKeysCount} active</Badge>
              ) : (
                <Badge variant="neutral">Optional</Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
              Personal AI keys &amp; higher limits
            </p>
          </div>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      {isOpen && <div className="hidden h-full md:block">{sidebarBody}</div>}

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}

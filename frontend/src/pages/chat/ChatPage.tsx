import {
  AlertCircle,
  ArrowUpRight,
  BookmarkPlus,
  Bot,
  FileText,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  PanelLeft,
  Paperclip,
  Plus,
  RefreshCcw,
  RotateCcw,
  Send,
  Square,
  UploadCloud,
  User as UserIcon,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { CitationSources } from "@/components/chat/CitationSources";
import { CustomAssistantsModal } from "@/components/chat/CustomAssistantsModal";
import { DocumentAttachModal } from "@/components/chat/DocumentAttachModal";
import { LibraryModal } from "@/components/chat/LibraryModal";
import { MarkdownMessage } from "@/components/chat/MarkdownMessage";
import { PromptLibraryModal } from "@/components/chat/PromptLibraryModal";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { WorkspaceSidebar } from "@/components/chat/WorkspaceSidebar";
import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import {
  WorkspaceDropdown,
  WorkspaceNavTabs,
} from "@/components/common/WorkspaceNav";
import { ApiKeysModal } from "@/components/models/ApiKeysModal";
import {
  UnifiedModelSelector,
  mergeUnifiedModels,
} from "@/components/models/UnifiedModelSelector";
import { SettingsModal } from "@/components/settings/SettingsModal";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Modal } from "@/components/ui/Modal";
import { UploadStageProgress } from "@/components/ui/UploadStageProgress";
import { VoiceWaveform } from "@/components/ui/VoiceWaveform";
import { useAuth } from "@/contexts/AuthContext";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { GettingStartedGuide } from "@/pages/onboarding/GettingStartedGuide";
import { streamCloudChat } from "@/services/chatStreamService";
import {
  DOCUMENT_FILE_ACCEPT,
  getRagContext,
  listDocuments,
} from "@/services/documentService";
import { listApiKeys } from "@/services/keyService";
import {
  createAssistant,
  createPrompt,
  deleteAssistant,
  deletePrompt,
  listAssistants,
  listPrompts,
  updateAssistant,
} from "@/services/libraryService";
import { getModels, getProviders } from "@/services/modelService";
import {
  discoverLocalOllamaModels,
  streamLocalOllamaChat,
  type OllamaDiscoveryResult,
} from "@/services/ollamaService";
import { updateMyPreferences } from "@/services/userService";
import {
  createConversation,
  createMessage,
  createProject,
  deleteConversation,
  deleteProject,
  listConversations,
  listMessages,
  listProjects,
  updateConversation,
  updateProject,
} from "@/services/workspaceService";
import type { ChatMessage } from "@/types/chat";
import type { DocumentRecord } from "@/types/documents";
import type {
  CustomAssistant,
  CustomAssistantCreate,
  CustomAssistantUpdate,
  SavedPrompt,
  SavedPromptCreate,
} from "@/types/library";
import type {
  ApiKeyMetadata,
  ModelInfo,
  ProviderInfo,
} from "@/types/models";
import type { Conversation, Project } from "@/types/workspace";

function makeMessageId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function ChatPage() {
  const { profile, user, refreshProfile } = useAuth();

  const enableLocalModels = profile?.enabled_modes.includes("local") ?? false;
  const isLocalOnlyPrivacy = profile?.privacy_mode === "local_only";
  const userId = profile?.id ?? user?.id ?? "";
  const pinnedStorageKey = `omnichat_pinned_chats_${userId || "anon"}`;

  // Sidebar & workspace state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Registry, BYOK & Ollama state
  const [backendModels, setBackendModels] = useState<ModelInfo[]>([]);
  const [ollamaModels, setOllamaModels] = useState<ModelInfo[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyMetadata[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>(
    profile?.default_model ?? "",
  );
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [ollamaError, setOllamaError] = useState<string | null>(null);

  // Modals & Library state
  const [apiKeysOpen, setApiKeysOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [assistantsOpen, setAssistantsOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [pinnedConversationIds, setPinnedConversationIds] = useState<string[]>(
    () => {
      try {
        const raw = localStorage.getItem(
          `omnichat_pinned_chats_${userId || "anon"}`,
        );
        return raw ? (JSON.parse(raw) as string[]) : [];
      } catch {
        return [];
      }
    },
  );
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [attachedDocumentIds, setAttachedDocumentIds] = useState<string[]>([]);
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [assistants, setAssistants] = useState<CustomAssistant[]>([]);
  const [activeAssistant, setActiveAssistant] =
    useState<CustomAssistant | null>(null);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [hideGuideDraft, setHideGuideDraft] = useState<boolean>(
    profile?.hide_getting_started_guide ?? false,
  );
  const [savingGuidePref, setSavingGuidePref] = useState(false);

  // Conversation & streaming state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerFileInputRef = useRef<HTMLInputElement>(null);
  const [composerMenuOpen, setComposerMenuOpen] = useState(false);
  const composerMenuRef = useRef<HTMLDivElement>(null);
  const [isDraggingOverComposer, setIsDraggingOverComposer] = useState(false);
  const composerDragCounter = useRef(0);

  const handleUploadedDocument = useCallback((doc: DocumentRecord) => {
    setDocuments((prev) => [doc, ...prev.filter((d) => d.id !== doc.id)]);
    if (doc.status === "ready") {
      setAttachedDocumentIds((prev) =>
        prev.includes(doc.id) ? prev : [...prev, doc.id],
      );
    }
  }, []);

  const {
    activeUploads: composerActiveUploads,
    failedUploads: composerFailedUploads,
    lastError: composerUploadError,
    uploadFiles: uploadComposerFiles,
    retryUpload: retryComposerUpload,
    dismissUpload: dismissComposerUpload,
    clearError: clearComposerUploadError,
  } = useDocumentUpload({
    userId,
    projectId: selectedProjectId,
    onSuccess: handleUploadedDocument,
  });

  const handleComposerDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    composerDragCounter.current += 1;
    setIsDraggingOverComposer(true);
  };

  const handleComposerDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleComposerDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    composerDragCounter.current = Math.max(0, composerDragCounter.current - 1);
    if (composerDragCounter.current === 0) {
      setIsDraggingOverComposer(false);
    }
  };

  const handleComposerDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    composerDragCounter.current = 0;
    setIsDraggingOverComposer(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void uploadComposerFiles(event.dataTransfer.files);
    }
  };

  useEffect(() => {
    if (!composerMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        composerMenuRef.current &&
        !composerMenuRef.current.contains(event.target as Node)
      ) {
        setComposerMenuOpen(false);
      }
    };
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setComposerMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [composerMenuOpen]);

  // Voice input hook
  const {
    isSupported: voiceSupported,
    isListening,
    error: voiceError,
    stopListening,
    toggleListening,
  } = useVoiceInput({
    onTranscript: (transcript) => {
      setInput((prev) => {
        if (!prev.trim()) return transcript;
        return `${prev.trimEnd()} ${transcript}`;
      });
    },
  });

  const unifiedModels = useMemo(
    () => mergeUnifiedModels(backendModels, ollamaModels, enableLocalModels),
    [backendModels, ollamaModels, enableLocalModels],
  );

  const selectedModel = useMemo(
    () =>
      unifiedModels.find((m) => m.id === selectedModelId) ??
      unifiedModels[0] ??
      null,
    [unifiedModels, selectedModelId],
  );

  // Debounce conversation search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadWorkspaceData = useCallback(async () => {
    setRefreshingModels(true);
    try {
      const [modelsRes, providersRes, keysRes, ollamaRes] = await Promise.all([
        getModels().catch(() => [] as ModelInfo[]),
        getProviders().catch(() => [] as ProviderInfo[]),
        listApiKeys().catch(() => [] as ApiKeyMetadata[]),
        enableLocalModels
          ? discoverLocalOllamaModels()
          : Promise.resolve<OllamaDiscoveryResult>({
              connected: false,
              models: [],
            }),
      ]);

      setBackendModels(modelsRes);
      setProviders(providersRes);
      setApiKeys(keysRes);
      setOllamaModels(ollamaRes.models);
      setOllamaError(
        enableLocalModels && !ollamaRes.connected
          ? ollamaRes.error ?? null
          : null,
      );
    } finally {
      setRefreshingModels(false);
    }
  }, [enableLocalModels]);

  const refreshProjectsAndConversations = useCallback(async () => {
    if (isLocalOnlyPrivacy) return;
    try {
      const [projs, convs] = await Promise.all([
        listProjects(),
        listConversations({
          project_id: selectedProjectId ?? undefined,
          search: debouncedSearch || undefined,
        }),
      ]);
      setProjects(projs);
      setConversations(convs);
    } catch {
      // Non-fatal sidebar fetch failure
    }
  }, [isLocalOnlyPrivacy, selectedProjectId, debouncedSearch]);

  const refreshConversations = useCallback(async () => {
    if (isLocalOnlyPrivacy) return;
    try {
      const convs = await listConversations({
        project_id: selectedProjectId ?? undefined,
        search: debouncedSearch || undefined,
      });
      setConversations(convs);
    } catch {
      // Non-fatal
    }
  }, [isLocalOnlyPrivacy, selectedProjectId, debouncedSearch]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    let active = true;
    const loadLibrary = async () => {
      setLoadingLibrary(true);
      try {
        const [pRes, aRes, dRes] = await Promise.all([
          listPrompts().catch(() => [] as SavedPrompt[]),
          listAssistants().catch(() => [] as CustomAssistant[]),
          listDocuments().catch(() => [] as DocumentRecord[]),
        ]);
        if (active) {
          setPrompts(pRes);
          setAssistants(aRes);
          setDocuments(dRes);
        }
      } finally {
        if (active) setLoadingLibrary(false);
      }
    };
    void loadLibrary();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void refreshProjectsAndConversations();
  }, [refreshProjectsAndConversations]);

  // Select a default model once models load
  useEffect(() => {
    if (unifiedModels.length === 0) return;
    const stillExists = unifiedModels.some((m) => m.id === selectedModelId);
    if (stillExists) return;

    const preferred =
      (profile?.default_model &&
        unifiedModels.find((m) => m.id === profile.default_model)) ||
      unifiedModels.find((m) => !m.requires_user_key) ||
      unifiedModels[0];

    if (preferred) {
      setSelectedModelId(preferred.id);
    }
  }, [unifiedModels, selectedModelId, profile?.default_model]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  const handleOpenGuide = () => {
    setHideGuideDraft(profile?.hide_getting_started_guide ?? false);
    setGuideOpen(true);
  };

  const handleCloseGuide = async () => {
    if (
      profile &&
      hideGuideDraft !== profile.hide_getting_started_guide &&
      !savingGuidePref
    ) {
      setSavingGuidePref(true);
      try {
        await updateMyPreferences({
          hide_getting_started_guide: hideGuideDraft,
        });
        await refreshProfile();
      } catch {
        // Non-blocking
      } finally {
        setSavingGuidePref(false);
      }
    }
    setGuideOpen(false);
  };

  const handleBeforeSignOut = () => {
    abortControllerRef.current?.abort();
    stopListening();
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(pinnedStorageKey);
      setPinnedConversationIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setPinnedConversationIds([]);
    }
  }, [pinnedStorageKey]);

  const handleTogglePinConversation = useCallback(
    (convId: string) => {
      setPinnedConversationIds((prev) => {
        const next = prev.includes(convId)
          ? prev.filter((id) => id !== convId)
          : [convId, ...prev];
        try {
          localStorage.setItem(pinnedStorageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [pinnedStorageKey],
  );

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const handleNewChat = () => {
    handleStopStreaming();
    setActiveConversationId(null);
    setMessages([]);
    setStreamError(null);
  };

  const handleSelectConversation = async (conv: Conversation) => {
    if (isLocalOnlyPrivacy) return;
    handleStopStreaming();
    setActiveConversationId(conv.id);
    setStreamError(null);
    setLoadingMessages(true);

    if (
      conv.active_model_id &&
      unifiedModels.some((m) => m.id === conv.active_model_id)
    ) {
      setSelectedModelId(conv.active_model_id);
    }

    try {
      const persisted = await listMessages(conv.id);
      setMessages(
        persisted.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          model_id: m.model_id ?? undefined,
          provider_id: m.provider_id ?? undefined,
          created_at: m.created_at,
        })),
      );
    } catch (err) {
      setStreamError(
        err instanceof Error
          ? err.message
          : "Failed to load conversation messages.",
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSelectModel = (model: ModelInfo) => {
    setSelectedModelId(model.id);
    setStreamError(null);
    if (!isLocalOnlyPrivacy && activeConversationId) {
      void updateConversation(activeConversationId, {
        active_model_id: model.id,
      }).catch(() => {});
    }
  };

  // Sidebar CRUD handlers
  const handleCreateProject = async (name: string, description?: string) => {
    const created = await createProject({ name, description });
    setProjects((prev) => [created, ...prev]);
    setSelectedProjectId(created.id);
  };

  const handleRenameProject = async (projectId: string, name: string) => {
    const updated = await updateProject(projectId, { name });
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? updated : p)),
    );
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProject(projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
    }
    await refreshConversations();
  };

  const handleRenameConversation = async (convId: string, title: string) => {
    const updated = await updateConversation(convId, { title });
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? updated : c)),
    );
  };

  const handleMoveConversation = async (
    convId: string,
    projectId: string | null,
  ) => {
    await updateConversation(convId, { project_id: projectId });
    await refreshConversations();
  };

  const handleDeleteConversation = async (convId: string) => {
    await deleteConversation(convId);
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    setPinnedConversationIds((prev) => {
      if (!prev.includes(convId)) return prev;
      const next = prev.filter((id) => id !== convId);
      try {
        localStorage.setItem(pinnedStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    if (activeConversationId === convId) {
      setActiveConversationId(null);
      setMessages([]);
    }
  };

  // Library handlers (Prompts & Custom Assistants)
  const handleCreatePrompt = async (data: SavedPromptCreate) => {
    const created = await createPrompt(data);
    setPrompts((prev) => [created, ...prev]);
  };

  const handleDeletePrompt = async (id: string) => {
    await deletePrompt(id);
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleInsertPrompt = (promptContent: string) => {
    setInput((prev) =>
      prev.trim() ? `${prev.trimEnd()}\n${promptContent}` : promptContent,
    );
    textareaRef.current?.focus();
  };

  const handleCreateAssistant = async (data: CustomAssistantCreate) => {
    const created = await createAssistant(data);
    setAssistants((prev) => [created, ...prev]);
  };

  const handleUpdateAssistant = async (
    id: string,
    data: CustomAssistantUpdate,
  ) => {
    const updated = await updateAssistant(id, data);
    setAssistants((prev) => prev.map((a) => (a.id === id ? updated : a)));
    if (activeAssistant?.id === id) {
      setActiveAssistant(updated);
    }
  };

  const handleDeleteAssistant = async (id: string) => {
    await deleteAssistant(id);
    setAssistants((prev) => prev.filter((a) => a.id !== id));
    if (activeAssistant?.id === id) {
      setActiveAssistant(null);
    }
  };

  const handleActivateAssistant = (assistant: CustomAssistant) => {
    setActiveAssistant(assistant);
    if (assistant.default_model_id) {
      const targetModel = unifiedModels.find(
        (m) => m.id === assistant.default_model_id,
      );
      if (targetModel) {
        handleSelectModel(targetModel);
      }
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    if (isListening) {
      stopListening();
    }
    setStreamError(null);

    if (!selectedModel) {
      setStreamError(
        "No AI model is currently available. Refresh models or add an API key.",
      );
      return;
    }

    if (selectedModel.requires_user_key) {
      setStreamError(
        `An API key is required for ${selectedModel.display_name}. Add a free key to continue.`,
      );
      setApiKeysOpen(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: makeMessageId(),
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    const assistantMsgId = makeMessageId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      model_id: selectedModel.id,
      provider_id: selectedModel.provider_id,
      created_at: new Date().toISOString(),
    };

    const baseHistory = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const historyForRequest = activeAssistant
      ? [
          { role: "system" as const, content: activeAssistant.system_prompt },
          ...baseHistory,
        ]
      : baseHistory;

    setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
    setInput("");
    setIsStreaming(true);

    // Ensure conversation & persist user message when synced
    let conversationId = activeConversationId;
    if (!isLocalOnlyPrivacy) {
      try {
        if (!conversationId) {
          const created = await createConversation({
            project_id: selectedProjectId ?? undefined,
            active_model_id: selectedModel.id,
          });
          conversationId = created.id;
          setActiveConversationId(created.id);
        }
        await createMessage(conversationId, {
          role: "user",
          content: trimmed,
        });
      } catch (err) {
        setStreamError(
          err instanceof Error ? err.message : "Failed to persist message.",
        );
      }
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const startedAt = performance.now();
    let accumulatedContent = "";
    let activeModelId = selectedModel.id;
    let activeProviderId = selectedModel.provider_id;

    const appendDelta = (chunk: string) => {
      accumulatedContent += chunk;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, content: m.content + chunk } : m,
        ),
      );
    };

    const failStream = (errMsg: string) => {
      setStreamError(errMsg);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && m.content === "")),
      );
    };

    try {
      if (selectedModel.access_mode === "local") {
        let localMessages = historyForRequest;
        if (attachedDocumentIds.length > 0) {
          const ragCtx = await getRagContext(trimmed, attachedDocumentIds);
          if (ragCtx.citations.length > 0) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, citations: ragCtx.citations }
                  : m,
              ),
            );
          }
          if (ragCtx.system_prompt) {
            if (localMessages.length > 0 && localMessages[0].role === "system") {
              localMessages = [
                {
                  role: "system",
                  content: `${localMessages[0].content}\n\n${ragCtx.system_prompt}`,
                },
                ...localMessages.slice(1),
              ];
            } else {
              localMessages = [
                { role: "system", content: ragCtx.system_prompt },
                ...localMessages,
              ];
            }
          }
        }

        await streamLocalOllamaChat({
          model: selectedModel.provider_model_id,
          messages: localMessages,
          signal: controller.signal,
          onDelta: appendDelta,
          onDone: () => {},
          onError: (msg) => {
            failStream(msg);
          },
        });
      } else {
        await streamCloudChat({
          model_id: selectedModel.id,
          messages: historyForRequest,
          document_ids:
            attachedDocumentIds.length > 0 ? attachedDocumentIds : undefined,
          signal: controller.signal,
          onMeta: (meta) => {
            activeModelId = meta.model_id;
            activeProviderId = meta.provider_id;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      model_id: meta.model_id,
                      provider_id: meta.provider_id,
                    }
                  : m,
              ),
            );
          },
          onCitations: (citations) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, citations } : m,
              ),
            );
          },
          onRecovery: (recovery) => {
            activeModelId = recovery.to_model_id;
            activeProviderId = recovery.to_provider_id;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      model_id: recovery.to_model_id,
                      provider_id: recovery.to_provider_id,
                      recovered_from: recovery.from_model_id,
                      recovery_reason: recovery.category || recovery.reason,
                    }
                  : m,
              ),
            );
          },
          onDelta: appendDelta,
          onDone: () => {},
          onError: (msg, code) => {
            failStream(msg);
            if (code === "missing_api_key") {
              setApiKeysOpen(true);
            }
          },
        });
      }

      // Persist completed or partially streamed assistant reply in synced mode
      if (!isLocalOnlyPrivacy && conversationId && accumulatedContent.trim()) {
        const latencyMs = Math.round(performance.now() - startedAt);
        try {
          await createMessage(conversationId, {
            role: "assistant",
            content: accumulatedContent,
            model_id: activeModelId,
            provider_id: activeProviderId,
            latency_ms: latencyMs,
          });
          await refreshConversations();
        } catch {
          // Non-fatal persistence error after stream
        }
      } else if (!isLocalOnlyPrivacy && conversationId) {
        await refreshConversations();
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Body: Sidebar + Main Chat Column */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkspaceSidebar
          isOpen={sidebarOpen}
          onCollapseSidebar={() => setSidebarOpen(false)}
          onCloseMobile={() => {
            if (window.innerWidth < 768) {
              setSidebarOpen(false);
            }
          }}
          projects={projects}
          conversations={conversations}
          pinnedIds={pinnedConversationIds}
          selectedProjectId={selectedProjectId}
          activeConversationId={activeConversationId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectProject={(pid) => setSelectedProjectId(pid)}
          onCreateProject={handleCreateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onSelectConversation={(conv) => void handleSelectConversation(conv)}
          onTogglePinConversation={handleTogglePinConversation}
          onNewChat={handleNewChat}
          onOpenLibrary={() => setLibraryOpen(true)}
          libraryCount={documents.length}
          onRenameConversation={handleRenameConversation}
          onMoveConversation={handleMoveConversation}
          onDeleteConversation={handleDeleteConversation}
          onOpenPowerMode={() => setApiKeysOpen(true)}
          configuredKeysCount={apiKeys.filter((k) => k.is_valid).length}
          disabled={isLocalOnlyPrivacy}
          localOnlyNotice={isLocalOnlyPrivacy}
        />

        <div className="flex min-w-0 flex-1 flex-col bg-[var(--bg-canvas)]">
          {/* Clean 3-Zone Top Workspace Header */}
          <header className="sticky top-0 z-30 h-14 shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-6">
              {/* Left: Shown when sidebar is collapsed (or mobile drawer closed) */}
              <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                <div
                  className={`flex items-center gap-2 sm:gap-2.5 ${
                    sidebarOpen ? "md:hidden" : ""
                  }`}
                >
                  <Link to="/" aria-label="OmniChat Home" className="shrink-0">
                    <OmniChatLogo size="sm" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    title="Open sidebar"
                    aria-label="Open sidebar"
                    className="inline-flex shrink-0 items-center justify-center rounded-[2px] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <PanelLeft className="h-4 w-4" />
                  </button>
                </div>

                {isLocalOnlyPrivacy && (
                  <Badge variant="paper" className="hidden sm:inline-flex">
                    <Lock className="h-3 w-3" />
                    Local-Only Privacy
                  </Badge>
                )}
              </div>

              {/* Center: Clean borderless destination tabs */}
              <WorkspaceNavTabs />

              {/* Right: Theme Toggle + Compact Workspace Dropdown + User Account Dashboard */}
              <div className="flex shrink-0 items-center gap-2">
                <ThemeToggle iconOnly className="h-8 w-8" />

                <WorkspaceDropdown
                  isAdmin={profile?.role === "admin"}
                  onOpenPrompts={() => setPromptsOpen(true)}
                  onOpenAssistants={() => setAssistantsOpen(true)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenGuide={handleOpenGuide}
                />

                <UserAccountMenu
                  onOpenSettings={() => setSettingsOpen(true)}
                  onBeforeSignOut={handleBeforeSignOut}
                />
              </div>
            </div>
          </header>
          {/* Optional Local Ollama offline tip */}
          {enableLocalModels &&
            selectedModel?.access_mode === "local" &&
            ollamaError && (
              <div className="border-b border-[var(--accent-error)]/30 bg-[var(--accent-error)]/10 px-4 py-2 text-center font-mono text-[11px] text-[var(--accent-error)]">
                <span>{ollamaError} </span>
                <button
                  type="button"
                  onClick={() => setApiKeysOpen(true)}
                  className="font-semibold underline underline-offset-2 hover:text-[var(--text-primary)]"
                >
                  Configure Ollama URL
                </button>
              </div>
            )}

          {/* Message Stream Area */}
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-col gap-6">
              {loadingMessages ? (
                <div className="py-12 text-center font-mono text-xs uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="mx-auto w-full max-w-2xl py-6 sm:py-10">
                  <div className="text-center">
                    <h1 className="font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
                      Where should we start?
                    </h1>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      {selectedModel
                        ? `Ready with ${selectedModel.display_name} · ${
                            enableLocalModels ? "Local + Cloud" : "Cloud Mode"
                          }`
                        : "Select any local or cloud model below to begin."}
                    </p>
                  </div>

                  {/* 2x2 Starter Prompt Grid */}
                  <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      {
                        title: "Code & Debug",
                        prompt:
                          "Review a function for edge cases and time complexity",
                      },
                      {
                        title: "Analyze Document",
                        prompt:
                          "Summarize key findings from my attached PDF",
                      },
                      {
                        title: "System Design",
                        prompt:
                          "Design a clean API and database schema for a new feature",
                      },
                      {
                        title: "Technical Rewrite",
                        prompt:
                          "Make this explanation sharper and more concise",
                      },
                    ].map((starter) => (
                      <button
                        key={starter.title}
                        type="button"
                        onClick={() => {
                          setInput(starter.prompt);
                          textareaRef.current?.focus();
                        }}
                        className="group flex flex-col justify-between rounded-[2px] border border-[var(--border-hairline)] border-t-2 border-t-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left transition-[background-color,border-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] hover:border-t-[var(--accent-terracotta)] hover:bg-[var(--bg-hover)] active:translate-y-0 focus-visible:border-t-[var(--accent-terracotta)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                            {starter.title}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-[color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:text-[var(--accent-terracotta)]" />
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {starter.prompt}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Continue Recent (Real Persisted Conversations Only) */}
                  {!isLocalOnlyPrivacy && conversations.length > 0 && (
                    <div className="mt-8 border-t border-[var(--border-hairline)] pt-5">
                      <p className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        Continue recent
                      </p>
                      <div className="divide-y divide-[var(--border-hairline)] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                        {conversations.slice(0, 3).map((conv) => (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={() => void handleSelectConversation(conv)}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                          >
                            <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--text-primary)]">
                              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                              <span className="truncate">{conv.title}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                              {new Date(conv.updated_at).toLocaleDateString()}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`animate-message-in flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
                          <Bot className="h-3.5 w-3.5" />
                        </div>
                      )}

                      <div
                        className={
                          isUser
                            ? "max-w-[85%] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-4 py-3 text-[15px] leading-[1.65] text-[var(--text-primary)]"
                            : "min-w-0 max-w-[90%] flex-1 py-0.5 text-[var(--text-primary)]"
                        }
                      >
                        {!isUser && (
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                              {msg.model_id ?? selectedModel?.id ?? "assistant"}
                            </span>

                            {msg.recovered_from && (
                              <span className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                                <RefreshCcw className="h-2.5 w-2.5" />
                                Recovered automatically: switched from{" "}
                                {msg.recovered_from} to {msg.model_id} (
                                {msg.recovery_reason})
                              </span>
                            )}
                          </div>
                        )}

                        {isUser ? (
                          <div className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </div>
                        ) : msg.content ? (
                          <>
                            <MarkdownMessage content={msg.content} />
                            {msg.citations && msg.citations.length > 0 && (
                              <CitationSources citations={msg.citations} />
                            )}
                          </>
                        ) : isStreaming ? (
                          <TypingIndicator />
                        ) : null}
                      </div>

                      {isUser && (
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                          <UserIcon className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {(streamError || voiceError) && (
                <div
                  role="alert"
                  className="animate-toast-in flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{streamError || voiceError}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </main>

          {/* Single-Row Gemini-Style Swiss Composer */}
          <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 pt-2 pb-3">
            <div className="mx-auto max-w-3xl">
              {composerUploadError && (
                <div
                  role="alert"
                  className="animate-toast-in mb-2 flex items-start justify-between gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 px-3 py-2 text-xs text-[var(--accent-error)]"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{composerUploadError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearComposerUploadError}
                    aria-label="Dismiss upload error"
                    className="rounded-[2px] p-0.5 text-[var(--accent-error)] hover:bg-[var(--bg-surface)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div
                onDragEnter={handleComposerDragEnter}
                onDragOver={handleComposerDragOver}
                onDragLeave={handleComposerDragLeave}
                onDrop={handleComposerDrop}
                className="relative rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] transition-[border-color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-[var(--text-primary)]"
              >
                <input
                  ref={composerFileInputRef}
                  type="file"
                  multiple
                  accept={DOCUMENT_FILE_ACCEPT}
                  onChange={(e) => {
                    if (e.target.files) {
                      void uploadComposerFiles(e.target.files);
                      e.target.value = "";
                    }
                  }}
                  className="hidden"
                />

                {isDraggingOverComposer && (
                  <div
                    aria-hidden="true"
                    className="animate-toast-in pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 rounded-[2px] border-[1.5px] border-dashed border-[var(--text-primary)] bg-[var(--bg-hover)]/85 p-3 text-center"
                  >
                    <UploadCloud className="h-4 w-4 text-[var(--text-primary)]" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-primary)]">
                      DROP FILES TO UPLOAD &amp; ATTACH
                    </span>
                  </div>
                )}

                {/* Conditional Context Strip — Zero Height at Rest */}
                {(attachedDocumentIds.length > 0 ||
                  activeAssistant ||
                  composerActiveUploads.length > 0 ||
                  composerFailedUploads.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-hairline)]/70 px-3 pt-2 pb-1.5">
                    {activeAssistant && (
                      <span className="animate-toast-in inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-rail)] px-2 py-0.5 text-xs text-[var(--text-primary)]">
                        <Bot className="h-3 w-3 shrink-0" />
                        <span className="max-w-[160px] truncate font-medium">
                          {activeAssistant.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveAssistant(null)}
                          aria-label="Clear active assistant"
                          className="rounded-[2px] p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {attachedDocumentIds.map((docId) => {
                      const doc = documents.find((d) => d.id === docId);
                      if (!doc) return null;
                      return (
                        <span
                          key={doc.id}
                          className="animate-toast-in inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--accent-sage)]/30 bg-[var(--accent-sage-tint)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--accent-sage)]"
                            aria-hidden="true"
                          />
                          <FileText className="h-3 w-3 shrink-0 text-[var(--accent-sage)]" />
                          <span className="max-w-[160px] truncate">
                            {doc.filename}
                          </span>
                          <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.04em] text-[var(--accent-sage)]">
                            READY
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachedDocumentIds((prev) =>
                                prev.filter((id) => id !== doc.id),
                              )
                            }
                            aria-label={`Detach ${doc.filename}`}
                            className="rounded-[2px] p-0.5 text-[var(--accent-sage)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })}

                    {composerActiveUploads.map((item) => (
                      <div
                        key={item.localId}
                        className="animate-toast-in flex min-w-[180px] flex-col gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[var(--text-secondary)]" />
                            <span className="max-w-[130px] truncate text-[var(--text-primary)]">
                              {item.filename}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                            {item.stage === "uploading"
                              ? "UPLOADING..."
                              : item.stage === "registering"
                                ? "REGISTERING..."
                                : "INDEXING..."}
                          </span>
                        </div>
                        <UploadStageProgress stage={item.stage} compact />
                      </div>
                    ))}

                    {composerFailedUploads.map((item) => (
                      <span
                        key={item.localId}
                        title={item.error}
                        className="animate-toast-in inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 px-2 py-0.5 text-xs text-[var(--accent-error)]"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="max-w-[140px] truncate font-medium">
                          {item.filename}
                        </span>
                        <button
                          type="button"
                          onClick={() => void retryComposerUpload(item.localId)}
                          className="inline-flex items-center gap-0.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[var(--accent-error)] hover:bg-[var(--accent-error)] hover:text-[#FAF9F5]"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          Retry
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissComposerUpload(item.localId)}
                          aria-label={`Remove failed upload ${item.filename}`}
                          className="rounded-[2px] p-0.5 text-[var(--accent-error)] hover:bg-[var(--bg-surface)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Unified Single-Row Horizontal Composer Bar */}
                <div className="flex items-center gap-2 px-2.5 py-1.5">
                  {/* Left: Borderless + Upward Menu Trigger */}
                  <div ref={composerMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setComposerMenuOpen((prev) => !prev)}
                      aria-haspopup="menu"
                      aria-expanded={composerMenuOpen}
                      aria-label={
                        composerMenuOpen
                          ? "Close composer tools"
                          : "Open composer tools"
                      }
                      title="Attach documents, prompts, assistants, or start a new chat"
                      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-[2px] transition-colors duration-150 ${
                        composerMenuOpen
                          ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {composerMenuOpen ? (
                        <X className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      {!composerMenuOpen &&
                        (attachedDocumentIds.length > 0 || activeAssistant) && (
                          <span
                            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-terracotta)]"
                            aria-hidden="true"
                          />
                        )}
                    </button>

                    {composerMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Composer quick actions"
                        className="animate-popover-top origin-bottom-left absolute bottom-full left-0 z-40 mb-2 w-56 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-float)]"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setComposerMenuOpen(false);
                            composerFileInputRef.current?.click();
                          }}
                          className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                        >
                          <UploadCloud className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Upload from device</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setComposerMenuOpen(false);
                            void listDocuments()
                              .then(setDocuments)
                              .catch(() => {});
                            setDocsModalOpen(true);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                            <span>Attach existing documents</span>
                          </span>
                          {attachedDocumentIds.length > 0 && (
                            <span className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
                              {attachedDocumentIds.length}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setComposerMenuOpen(false);
                            setPromptsOpen(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>Prompt library</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setComposerMenuOpen(false);
                            setAssistantsOpen(true);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Bot className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                            <span>Custom assistants</span>
                          </span>
                          {activeAssistant && (
                            <span
                              className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-sage)]"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <div className="my-1.5 border-t border-[var(--border-hairline)]" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setComposerMenuOpen(false);
                            handleNewChat();
                          }}
                          className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                        >
                          <Plus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span>New chat</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Center: Single-line auto-growing input */}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder={
                      selectedModel
                        ? `Ask ${selectedModel.display_name}...`
                        : "Ask OmniChat..."
                    }
                    className="min-h-[34px] max-h-36 flex-1 min-w-0 resize-none bg-transparent px-1 py-1.5 text-[15px] leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />

                  {/* Right: Inline Model Selector + Smart Mic / Send / Stop Slot */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <UnifiedModelSelector
                      backendModels={backendModels}
                      ollamaModels={ollamaModels}
                      enableLocalModels={enableLocalModels}
                      selectedModelId={selectedModel?.id ?? ""}
                      onSelectModel={handleSelectModel}
                      onOpenApiKeys={() => setApiKeysOpen(true)}
                      onRefresh={() => void loadWorkspaceData()}
                      refreshing={refreshingModels}
                      placement="top"
                      variant="composer"
                    />

                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={handleStopStreaming}
                        title="Stop response"
                        aria-label="Stop generating"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[var(--accent-error)] text-[#FAF9F5] transition-[background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 active:translate-y-[1px]"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                      </button>
                    ) : input.trim().length > 0 ? (
                      <>
                        {isListening && (
                          <button
                            type="button"
                            onClick={toggleListening}
                            title="Stop voice dictation"
                            aria-label="Stop voice input"
                            className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[var(--accent-terracotta)] bg-[var(--bg-surface)] text-[var(--accent-terracotta)] transition-colors duration-150"
                          >
                            <VoiceWaveform active={isListening} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleSend()}
                          title="Send message"
                          aria-label="Send message"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] transition-[background-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--btn-primary-hover)] active:translate-y-[1px]"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={toggleListening}
                        disabled={!voiceSupported}
                        title={
                          !voiceSupported
                            ? "Voice input is not supported in this browser"
                            : isListening
                              ? "Stop voice dictation"
                              : "Start voice dictation"
                        }
                        aria-label={
                          isListening ? "Stop voice input" : "Start voice input"
                        }
                        className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
                          isListening
                            ? "border border-[var(--accent-terracotta)] bg-[var(--bg-surface)] text-[var(--accent-terracotta)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {isListening ? (
                          <VoiceWaveform active={isListening} />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-1.5 text-center text-[11px] text-[var(--text-muted)]">
                OmniChat can make mistakes. Local Ollama stays on device.
              </p>
            </div>
          </footer>
        </div>
      </div>

      {/* API Keys & Ollama Settings Modal */}
      <ApiKeysModal
        isOpen={apiKeysOpen}
        onClose={() => setApiKeysOpen(false)}
        providers={providers}
        keys={apiKeys}
        enableLocalSection={enableLocalModels}
        onUpdated={loadWorkspaceData}
      />

      {/* Workspace Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenGuide={handleOpenGuide}
      />

      {/* Prompt Library Modal */}
      <PromptLibraryModal
        isOpen={promptsOpen}
        onClose={() => setPromptsOpen(false)}
        prompts={prompts}
        loading={loadingLibrary}
        onCreatePrompt={handleCreatePrompt}
        onDeletePrompt={handleDeletePrompt}
        onInsertPrompt={handleInsertPrompt}
      />

      {/* Custom Assistants Modal */}
      <CustomAssistantsModal
        isOpen={assistantsOpen}
        onClose={() => setAssistantsOpen(false)}
        assistants={assistants}
        activeAssistantId={activeAssistant?.id ?? null}
        availableModels={unifiedModels}
        loading={loadingLibrary}
        onCreateAssistant={handleCreateAssistant}
        onUpdateAssistant={handleUpdateAssistant}
        onDeleteAssistant={handleDeleteAssistant}
        onActivateAssistant={handleActivateAssistant}
      />

      {/* Attach RAG Documents Modal */}
      <DocumentAttachModal
        isOpen={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        documents={documents}
        attachedIds={attachedDocumentIds}
        onToggleDocument={(docId) =>
          setAttachedDocumentIds((prev) =>
            prev.includes(docId)
              ? prev.filter((id) => id !== docId)
              : [...prev, docId],
          )
        }
        onClearAll={() => setAttachedDocumentIds([])}
        userId={userId}
        projectId={selectedProjectId}
        onDocumentUploaded={handleUploadedDocument}
      />

      {/* Library Modal (Uploaded Documents & Generated Outputs) */}
      <LibraryModal
        isOpen={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        documents={documents}
        attachedDocumentIds={attachedDocumentIds}
        onToggleAttachDocument={(docId) =>
          setAttachedDocumentIds((prev) =>
            prev.includes(docId)
              ? prev.filter((id) => id !== docId)
              : [...prev, docId],
          )
        }
        conversations={conversations}
        activeConversationId={activeConversationId}
        currentMessages={messages}
        isLocalOnlyPrivacy={isLocalOnlyPrivacy}
        onSelectConversation={(convId) => {
          const target = conversations.find((c) => c.id === convId);
          if (target) {
            void handleSelectConversation(target);
          }
        }}
      />

      {/* Reopen Getting Started Guide Modal */}
      <Modal
        isOpen={guideOpen}
        onClose={() => void handleCloseGuide()}
        ariaLabel="Getting Started Guide"
        maxWidthClass="max-w-4xl"
      >
        <GettingStartedGuide
          hideGuide={hideGuideDraft}
          onToggleHideGuide={setHideGuideDraft}
          onContinue={() => void handleCloseGuide()}
          continueLabel={savingGuidePref ? "Saving..." : "Got It"}
        />
      </Modal>
    </div>
  );
}

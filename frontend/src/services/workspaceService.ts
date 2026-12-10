import { apiFetch } from "@/services/api";
import type {
  Conversation,
  ConversationCreate,
  ConversationUpdate,
  MessageCreate,
  PersistedMessage,
  Project,
  ProjectCreate,
  ProjectUpdate,
} from "@/types/workspace";

export async function listProjects(): Promise<Project[]> {
  return apiFetch<Project[]>("/projects", { auth: true });
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  return apiFetch<Project>("/projects", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  id: string,
  data: ProjectUpdate,
): Promise<Project> {
  return apiFetch<Project>(`/projects/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch<void>(`/projects/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export interface ListConversationsParams {
  project_id?: string;
  search?: string;
  limit?: number;
}

export async function listConversations(
  params: ListConversationsParams = {},
): Promise<Conversation[]> {
  const query = new URLSearchParams();
  if (params.project_id) query.set("project_id", params.project_id);
  if (params.search && params.search.trim()) {
    query.set("search", params.search.trim());
  }
  if (params.limit !== undefined) query.set("limit", String(params.limit));

  const qs = query.toString();
  return apiFetch<Conversation[]>(`/conversations${qs ? `?${qs}` : ""}`, {
    auth: true,
  });
}

export async function getConversation(id: string): Promise<Conversation> {
  return apiFetch<Conversation>(`/conversations/${id}`, { auth: true });
}

export async function createConversation(
  data: ConversationCreate = {},
): Promise<Conversation> {
  return apiFetch<Conversation>("/conversations", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function updateConversation(
  id: string,
  data: ConversationUpdate,
): Promise<Conversation> {
  return apiFetch<Conversation>(`/conversations/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function deleteConversation(id: string): Promise<void> {
  await apiFetch<void>(`/conversations/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function listMessages(
  conversationId: string,
): Promise<PersistedMessage[]> {
  return apiFetch<PersistedMessage[]>(
    `/conversations/${conversationId}/messages`,
    { auth: true },
  );
}

export async function createMessage(
  conversationId: string,
  data: MessageCreate,
): Promise<PersistedMessage> {
  return apiFetch<PersistedMessage>(
    `/conversations/${conversationId}/messages`,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify(data),
    },
  );
}

import { apiFetch } from "@/services/api";
import type {
  CustomAssistant,
  CustomAssistantCreate,
  CustomAssistantUpdate,
  SavedPrompt,
  SavedPromptCreate,
  SavedPromptUpdate,
} from "@/types/library";

export async function listPrompts(): Promise<SavedPrompt[]> {
  return apiFetch<SavedPrompt[]>("/prompts", { auth: true });
}

export async function createPrompt(
  data: SavedPromptCreate,
): Promise<SavedPrompt> {
  return apiFetch<SavedPrompt>("/prompts", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function updatePrompt(
  id: string,
  data: SavedPromptUpdate,
): Promise<SavedPrompt> {
  return apiFetch<SavedPrompt>(`/prompts/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function deletePrompt(id: string): Promise<void> {
  await apiFetch<void>(`/prompts/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function listAssistants(): Promise<CustomAssistant[]> {
  return apiFetch<CustomAssistant[]>("/assistants", { auth: true });
}

export async function createAssistant(
  data: CustomAssistantCreate,
): Promise<CustomAssistant> {
  return apiFetch<CustomAssistant>("/assistants", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function updateAssistant(
  id: string,
  data: CustomAssistantUpdate,
): Promise<CustomAssistant> {
  return apiFetch<CustomAssistant>(`/assistants/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function deleteAssistant(id: string): Promise<void> {
  await apiFetch<void>(`/assistants/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

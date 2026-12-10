export interface SavedPrompt {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string | null;
  created_at: string;
}

export interface SavedPromptCreate {
  title: string;
  content: string;
  category?: string | null;
}

export interface SavedPromptUpdate {
  title?: string;
  content?: string;
  category?: string | null;
}

export interface CustomAssistant {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  system_prompt: string;
  default_model_id: string | null;
  created_at: string;
}

export interface CustomAssistantCreate {
  name: string;
  description?: string | null;
  system_prompt: string;
  default_model_id?: string | null;
}

export interface CustomAssistantUpdate {
  name?: string;
  description?: string | null;
  system_prompt?: string;
  default_model_id?: string | null;
}

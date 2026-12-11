import {
  AlertCircle,
  Check,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, inputClasses } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type {
  CustomAssistant,
  CustomAssistantCreate,
  CustomAssistantUpdate,
} from "@/types/library";
import type { ModelInfo } from "@/types/models";

interface CustomAssistantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  assistants: CustomAssistant[];
  activeAssistantId: string | null;
  availableModels: ModelInfo[];
  loading?: boolean;
  onCreateAssistant: (data: CustomAssistantCreate) => Promise<void>;
  onUpdateAssistant: (id: string, data: CustomAssistantUpdate) => Promise<void>;
  onDeleteAssistant: (id: string) => Promise<void>;
  onActivateAssistant: (assistant: CustomAssistant) => void;
}

export function CustomAssistantsModal({
  isOpen,
  onClose,
  assistants,
  activeAssistantId,
  availableModels,
  loading = false,
  onCreateAssistant,
  onUpdateAssistant,
  onDeleteAssistant,
  onActivateAssistant,
}: CustomAssistantsModalProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [defaultModelId, setDefaultModelId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setSystemPrompt("");
    setDefaultModelId("");
    setShowForm(false);
    setError(null);
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (assistant: CustomAssistant) => {
    setEditingId(assistant.id);
    setName(assistant.name);
    setDescription(assistant.description ?? "");
    setSystemPrompt(assistant.system_prompt);
    setDefaultModelId(assistant.default_model_id ?? "");
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !systemPrompt.trim() || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        system_prompt: systemPrompt.trim(),
        default_model_id: defaultModelId || null,
      };
      if (editingId) {
        await onUpdateAssistant(editingId, payload);
      } else {
        await onCreateAssistant(payload);
      }
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save assistant.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Custom Assistants"
      title="Custom Assistants"
      subtitle="System prompt personas & optional default models"
      headerAction={
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Assistant
        </Button>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-4 space-y-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Assistant name (e.g. Python Reviewer)"
              className="py-2 text-xs"
            />
            <select
              aria-label="Default model"
              value={defaultModelId}
              onChange={(e) => setDefaultModelId(e.target.value)}
              className={inputClasses("py-2 text-xs")}
            >
              <option value="">No default model override</option>
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.display_name} ({m.access_mode})
                </option>
              ))}
            </select>
          </div>

          <Input
            type="text"
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            className="py-2 text-xs"
          />

          <textarea
            required
            rows={3}
            maxLength={8000}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="System prompt instructions..."
            className={inputClasses("py-2 text-xs")}
          />

          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={resetForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting || !name.trim() || !systemPrompt.trim()}
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? "Save Changes" : "Create Assistant"}
            </Button>
          </div>
        </form>
      )}

      <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
        {loading ? (
          <div className="py-10 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Loading custom assistants...
          </div>
        ) : assistants.length === 0 ? (
          <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-10 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            No custom assistants yet. Create one to customize system
            instructions.
          </div>
        ) : (
          assistants.map((assistant) => {
            const isActive = activeAssistantId === assistant.id;
            return (
              <div
                key={assistant.id}
                className={`rounded-[2px] border p-3.5 transition-colors duration-150 ${
                  isActive
                    ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {assistant.name}
                      </h3>
                      {assistant.default_model_id && (
                        <Badge variant="paper">
                          {assistant.default_model_id}
                        </Badge>
                      )}
                      {isActive && (
                        <Badge variant="success">
                          <Check className="h-2.5 w-2.5" />
                          Active
                        </Badge>
                      )}
                    </div>
                    {assistant.description && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {assistant.description}
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-2 whitespace-pre-wrap font-mono text-[11px] text-[var(--text-muted)]">
                      {assistant.system_prompt}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant={isActive ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => {
                        onActivateAssistant(assistant);
                        onClose();
                      }}
                    >
                      Activate
                    </Button>
                    <button
                      type="button"
                      onClick={() => openEdit(assistant)}
                      title="Edit assistant"
                      aria-label={`Edit ${assistant.name}`}
                      className="rounded-[2px] border border-transparent p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-hairline)] hover:bg-[var(--bg-rail)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteAssistant(assistant.id)}
                      title="Delete assistant"
                      aria-label={`Delete ${assistant.name}`}
                      className="rounded-[2px] border border-transparent p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-error)]/40 hover:bg-[var(--accent-error)]/10 hover:text-[var(--accent-error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}

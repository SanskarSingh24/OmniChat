import {
  AlertCircle,
  ArrowUpRight,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, inputClasses } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import type { SavedPrompt, SavedPromptCreate } from "@/types/library";

interface PromptLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompts: SavedPrompt[];
  loading?: boolean;
  onCreatePrompt: (data: SavedPromptCreate) => Promise<void>;
  onDeletePrompt: (id: string) => Promise<void>;
  onInsertPrompt: (content: string) => void;
}

export function PromptLibraryModal({
  isOpen,
  onClose,
  prompts,
  loading = false,
  onCreatePrompt,
  onDeletePrompt,
  onInsertPrompt,
}: PromptLibraryModalProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of prompts) {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [prompts]);

  const filteredPrompts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts.filter((p) => {
      if (
        selectedCategory !== "all" &&
        (p.category?.trim() || "Uncategorized") !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        (p.category ?? "").toLowerCase().includes(q)
      );
    });
  }, [prompts, search, selectedCategory]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onCreatePrompt({
        title: title.trim(),
        content: content.trim(),
        category: category.trim() || null,
      });
      setTitle("");
      setCategory("");
      setContent("");
      setShowCreateForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save prompt.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Prompt Library"
      title="Prompt Library"
      subtitle="Reusable prompt templates"
      headerAction={
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          <Plus className="h-3.5 w-3.5" />
          New Prompt
        </Button>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[2px] border border-[#A63A2B]/40 bg-[#A63A2B]/10 p-3 text-xs text-[#A63A2B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="mb-4 space-y-3 rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Prompt title (e.g. Code Review)"
              className="py-2 text-xs"
            />
            <Input
              type="text"
              maxLength={60}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (optional, e.g. Coding)"
              className="py-2 text-xs"
            />
          </div>
          <textarea
            required
            rows={3}
            maxLength={8000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your prompt template..."
            className={inputClasses("py-2 text-xs")}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting || !title.trim() || !content.trim()}
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Prompt
            </Button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8A847A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts..."
            className="w-full rounded-[2px] border border-[#DAD6CC] bg-[#F5F3EE] py-2 pl-8 pr-3 text-xs text-[#111110] placeholder:text-[#8A847A] focus:border-[#111110] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-[2px] border border-[#DAD6CC] bg-[#F5F3EE] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.04em] text-[#111110] focus:border-[#111110] focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
          {prompts.some((p) => !p.category) && (
            <option value="Uncategorized">Uncategorized</option>
          )}
        </select>
      </div>

      {/* Prompt List */}
      <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
        {loading ? (
          <div className="py-10 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[#8A847A]">
            Loading saved prompts...
          </div>
        ) : filteredPrompts.length === 0 ? (
          <div className="rounded-[2px] border border-[#DAD6CC] bg-[#F5F3EE] py-10 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[#8A847A]">
            No saved prompts match your filter.
          </div>
        ) : (
          filteredPrompts.map((prompt) => (
            <div
              key={prompt.id}
              className="rounded-[2px] border border-[#DAD6CC] bg-[#F5F3EE] p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#111110]">
                      {prompt.title}
                    </h3>
                    {prompt.category && (
                      <Badge variant="paper">{prompt.category}</Badge>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-[#5C5A54]">
                    {prompt.content}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onInsertPrompt(prompt.content);
                      onClose();
                    }}
                  >
                    Insert
                    <ArrowUpRight className="h-3 w-3" />
                  </Button>
                  <button
                    type="button"
                    onClick={() => void onDeletePrompt(prompt.id)}
                    title="Delete prompt"
                    aria-label={`Delete ${prompt.title}`}
                    className="rounded-[2px] border border-transparent p-1.5 text-[#5C5A54] transition-colors duration-150 hover:border-[#A63A2B]/40 hover:bg-[#A63A2B]/10 hover:text-[#A63A2B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}

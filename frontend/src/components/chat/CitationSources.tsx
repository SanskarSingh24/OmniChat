import { BookMarked, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { useState } from "react";

import type { CitationItem } from "@/types/documents";

interface CitationSourcesProps {
  citations: CitationItem[];
}

export function CitationSources({ citations }: CitationSourcesProps) {
  const [expanded, setExpanded] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!citations || citations.length === 0) return null;

  const activeCitation =
    citations.find((c) => c.index === selectedIndex) ?? null;

  return (
    <div className="mt-4 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-3 text-xs">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-primary)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookMarked className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          Sources ({citations.length})
        </span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
        )}
      </button>

      {expanded && (
        <div className="mt-2.5 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {citations.map((c) => {
              const isSelected = selectedIndex === c.index;
              const loc =
                c.page !== null ? `p.${c.page}` : `chunk ${c.chunk_index + 1}`;
              const simPct = Math.max(
                0,
                Math.min(100, Math.round(c.similarity * 100)),
              );

              return (
                <button
                  key={`${c.chunk_id}-${c.index}`}
                  type="button"
                  onClick={() =>
                    setSelectedIndex((prev) =>
                      prev === c.index ? null : c.index,
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-[11px] transition-colors duration-150 ${
                    isSelected
                      ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                  }`}
                >
                  <span className="font-semibold">[{c.index}]</span>
                  <span className="max-w-[160px] truncate font-sans">
                    {c.filename}
                  </span>
                  <span
                    className={
                      isSelected
                        ? "text-[var(--btn-primary-text)]/70"
                        : "text-[var(--text-muted)]"
                    }
                  >
                    · {loc}
                  </span>
                  <span
                    className={`rounded-[2px] px-1 py-0.5 text-[10px] ${
                      isSelected
                        ? "bg-[var(--btn-primary-hover)] text-[var(--btn-primary-text)]"
                        : "bg-[var(--bg-rail)] text-[var(--accent-sage)]"
                    }`}
                  >
                    {simPct}%
                  </span>
                </button>
              );
            })}
          </div>

          {activeCitation && (
            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2 font-mono text-[11px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <FileText className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  [{activeCitation.index}] {activeCitation.filename}
                </span>
                <span className="uppercase">
                  {activeCitation.page !== null
                    ? `Page ${activeCitation.page}`
                    : `Chunk ${activeCitation.chunk_index + 1}`}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[var(--text-secondary)]">
                {activeCitation.excerpt}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

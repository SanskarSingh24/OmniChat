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
    <div className="mt-4 rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] p-3 text-xs">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#111110]"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookMarked className="h-3.5 w-3.5 text-[#5C5A54]" />
          Sources ({citations.length})
        </span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-[#5C5A54]" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-[#5C5A54]" />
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
                      ? "border-[#111110] bg-[#111110] text-[#FAF9F5]"
                      : "border-[#DAD6CC] bg-[#FAF9F5] text-[#111110] hover:border-[#111110]"
                  }`}
                >
                  <span className="font-semibold">[{c.index}]</span>
                  <span className="max-w-[160px] truncate font-sans">
                    {c.filename}
                  </span>
                  <span
                    className={
                      isSelected ? "text-[#B8B3A8]" : "text-[#8A847A]"
                    }
                  >
                    · {loc}
                  </span>
                  <span
                    className={`rounded-[2px] px-1 py-0.5 text-[10px] ${
                      isSelected
                        ? "bg-[#2A2926] text-[#FAF9F5]"
                        : "bg-[#EFECE5] text-[#2D5A43]"
                    }`}
                  >
                    {simPct}%
                  </span>
                </button>
              );
            })}
          </div>

          {activeCitation && (
            <div className="rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-3 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#DAD6CC] pb-2 font-mono text-[11px] text-[#5C5A54]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#111110]">
                  <FileText className="h-3.5 w-3.5 text-[#5C5A54]" />
                  [{activeCitation.index}] {activeCitation.filename}
                </span>
                <span className="uppercase">
                  {activeCitation.page !== null
                    ? `Page ${activeCitation.page}`
                    : `Chunk ${activeCitation.chunk_index + 1}`}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#5C5A54]">
                {activeCitation.excerpt}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

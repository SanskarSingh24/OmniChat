import React from "react";

interface TypingIndicatorProps {
  label?: string;
}

/**
 * Minimalist architectural 3-bar pulse displayed strictly while awaiting first token (TTFT).
 */
export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  label = "Thinking...",
}) => {
  return (
    <div
      className="inline-flex items-center gap-2 py-0.5"
      aria-live="polite"
      aria-label={label}
    >
      <span className="inline-flex h-3.5 items-end gap-[3px]" aria-hidden="true">
        <span
          className="h-3 w-[2px] rounded-[1px] bg-[var(--text-primary)] animate-typing-bar"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="h-3.5 w-[2px] rounded-[1px] bg-[var(--accent-terracotta)] animate-typing-bar"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="h-2.5 w-[2px] rounded-[1px] bg-[var(--text-primary)] animate-typing-bar"
          style={{ animationDelay: "300ms" }}
        />
      </span>
      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
        {label}
      </span>
    </div>
  );
};

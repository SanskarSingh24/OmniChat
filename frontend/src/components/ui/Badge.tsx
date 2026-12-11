import type { ReactNode } from "react";

export type BadgeVariant = "neutral" | "paper" | "ink" | "success" | "error";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-secondary)]",
  paper:
    "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]",
  ink: "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]",
  success:
    "border-[var(--accent-sage)]/35 bg-[var(--accent-sage-tint)] text-[var(--accent-sage)]",
  error:
    "border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 text-[var(--accent-error)]",
};

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

export function Badge({
  variant = "neutral",
  className = "",
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

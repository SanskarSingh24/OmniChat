import type { ReactNode } from "react";

export type BadgeVariant = "neutral" | "paper" | "ink" | "success" | "error";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-[#DAD6CC] bg-[#EFECE5] text-[#5C5A54]",
  paper: "border-[#DAD6CC] bg-[#FAF9F5] text-[#111110]",
  ink: "border-[#111110] bg-[#111110] text-[#FAF9F5]",
  success: "border-[#2D5A43]/30 bg-[#EAF0EC] text-[#2D5A43]",
  error: "border-[#A63A2B]/40 bg-[#A63A2B]/10 text-[#A63A2B]",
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

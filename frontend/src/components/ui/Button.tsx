import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#111110] text-[#FAF9F5] border border-[#111110] hover:bg-[#2A2926] hover:border-[#2A2926]",
  secondary:
    "bg-[#FAF9F5] text-[#111110] border border-[#DAD6CC] hover:border-[#111110] hover:bg-[#EFECE5]",
  ghost:
    "bg-transparent text-[#5C5A54] border border-transparent hover:bg-[#EFECE5] hover:text-[#111110]",
  danger:
    "bg-[#A63A2B] text-[#FAF9F5] border border-[#A63A2B] hover:bg-[#8E3023]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-[11px]",
  md: "px-4 py-2 text-[12px]",
  lg: "px-5 py-2.5 text-[12px]",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  brackets = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  brackets?: boolean;
  className?: string;
} = {}): string {
  const bracketClass = brackets ? "corner-brackets-outer" : "";
  return [
    "inline-flex items-center justify-center gap-2 rounded-[2px] font-mono font-medium uppercase tracking-[0.06em] transition-[background-color,border-color,color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] active:translate-y-[1px] disabled:active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    bracketClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  brackets?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  brackets = false,
  type = "button",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, brackets, className })}
      {...props}
    >
      {children}
    </button>
  );
}

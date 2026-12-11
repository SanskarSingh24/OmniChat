import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

export function inputClasses(className = ""): string {
  return [
    "w-full rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--text-primary)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--bg-rail)] disabled:opacity-70",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={inputClasses(className)} {...props} />;
}

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
}

export function Label({ className = "", children, ...props }: LabelProps) {
  return (
    <label
      className={`block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-secondary)] ${className}`}
      {...props}
    >
      {children}
    </label>
  );
}

import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode } from "react";

export function inputClasses(className = ""): string {
  return [
    "w-full rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#111110] placeholder:text-[#8A847A] transition-colors duration-150 focus:border-[#111110] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#EFECE5] disabled:opacity-70",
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
      className={`block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#5C5A54] ${className}`}
      {...props}
    >
      {children}
    </label>
  );
}

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/context/ThemeContext";

interface ThemeToggleProps {
  iconOnly?: boolean;
  className?: string;
}

export function ThemeToggle({
  iconOnly = false,
  className = "",
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "LIGHT" : "DARK";
  const ariaLabel = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`h-9 ${
        iconOnly ? "w-9 justify-center px-0" : "px-2.5 gap-1.5"
      } inline-flex shrink-0 items-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)] ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Moon className="h-3.5 w-3.5 shrink-0" />
      )}
      {!iconOnly && (
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider">
          {label}
        </span>
      )}
    </button>
  );
}

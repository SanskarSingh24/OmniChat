import {
  BookOpen,
  BookmarkPlus,
  Bot,
  ChevronDown,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShieldCheck,
  Swords,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

export const PRIMARY_NAV_ITEMS = [
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/arena", label: "Arena", icon: Swords },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/dashboard", label: "Analytics", icon: LayoutDashboard },
] as const;

/**
 * Clean borderless horizontal route tabs with 2px #B84A32 terracotta active indicator.
 */
export function WorkspaceNavTabs() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Primary workspace navigation"
      className="hidden items-center gap-5 md:flex"
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={isActive ? "page" : undefined}
            className={`relative -mb-[1px] inline-flex items-center gap-1.5 px-0.5 py-2 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)] ${
              isActive
                ? "font-semibold text-[var(--text-primary)]"
                : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-[var(--accent-terracotta)] transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}

interface WorkspaceMenuProps {
  isAdmin?: boolean;
  onOpenPrompts?: () => void;
  onOpenAssistants?: () => void;
  onOpenSettings?: () => void;
  onOpenGuide?: () => void;
  label?: string;
}

/**
 * Compact Workspace dropdown grouping secondary tools (and mobile primary routes).
 */
export function WorkspaceDropdown({
  isAdmin = false,
  onOpenPrompts,
  onOpenAssistants,
  onOpenSettings,
  onOpenGuide,
  label = "Workspace",
}: WorkspaceMenuProps) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const hasSecondaryTools = Boolean(
    onOpenPrompts || onOpenAssistants || onOpenSettings || onOpenGuide || isAdmin,
  );

  return (
    <div
      ref={containerRef}
      className={hasSecondaryTools ? "relative" : "relative md:hidden"}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Workspace tools and navigation"
          className="animate-popover-bottom origin-top-right absolute right-0 top-full z-40 mt-1.5 w-56 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-float)]"
        >
          {/* Mobile & small tablet route links */}
          <div className="md:hidden">
            <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Navigate
            </div>
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-[2px] px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors duration-150 hover:bg-[var(--bg-hover)] ${
                    isActive
                      ? "bg-[var(--bg-hover)] font-semibold text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  {isActive && (
                    <span
                      className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-terracotta)]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
            {hasSecondaryTools && (
              <div className="my-1.5 border-t border-[var(--border-hairline)]" />
            )}
          </div>

          {hasSecondaryTools && (
            <div>
              <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Tools
              </div>
              {onOpenPrompts && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenPrompts();
                  }}
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Prompts</span>
                </button>
              )}
              {onOpenAssistants && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenAssistants();
                  }}
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                >
                  <Bot className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Assistants</span>
                </button>
              )}
              {onOpenSettings && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenSettings();
                  }}
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Settings</span>
                </button>
              )}
              {onOpenGuide && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenGuide();
                  }}
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <span>Getting Started Guide</span>
                </button>
              )}
              {isAdmin && (
                <>
                  <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                  <Link
                    to="/admin"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-[2px] px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors duration-150 hover:bg-[var(--bg-hover)] ${
                      pathname === "/admin"
                        ? "bg-[var(--bg-hover)] font-semibold text-[var(--text-primary)]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      Admin Console
                    </span>
                    {pathname === "/admin" && (
                      <span
                        className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-terracotta)]"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

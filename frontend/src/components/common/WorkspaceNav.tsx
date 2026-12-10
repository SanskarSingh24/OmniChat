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
            className={`relative -mb-[1px] inline-flex items-center gap-1.5 px-0.5 py-2 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] ${
              isActive
                ? "font-semibold text-[#111110]"
                : "font-medium text-[#5C5A54] hover:text-[#111110]"
            }`}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-[#B84A32] transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
        className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#111110] transition-colors duration-150 hover:border-[#111110] hover:bg-[#E6E1D6]"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#5C5A54] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Workspace tools and navigation"
          className="animate-popover-bottom origin-top-right absolute right-0 top-full z-40 mt-1.5 w-56 rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-1.5 shadow-[0_1px_3px_rgba(17,17,16,0.05)]"
        >
          {/* Mobile & small tablet route links */}
          <div className="md:hidden">
            <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A847A]">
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
                  className={`flex items-center justify-between rounded-[2px] px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors duration-150 hover:bg-[#E6E1D6] ${
                    isActive
                      ? "bg-[#E6E1D6] font-semibold text-[#111110]"
                      : "text-[#5C5A54] hover:text-[#111110]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  {isActive && (
                    <span
                      className="h-1.5 w-1.5 rounded-[1px] bg-[#B84A32]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
            {hasSecondaryTools && (
              <div className="my-1.5 border-t border-[#DAD6CC]" />
            )}
          </div>

          {hasSecondaryTools && (
            <div>
              <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A847A]">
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#111110] transition-colors duration-150 hover:bg-[#E6E1D6]"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[#5C5A54]" />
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#111110] transition-colors duration-150 hover:bg-[#E6E1D6]"
                >
                  <Bot className="h-3.5 w-3.5 text-[#5C5A54]" />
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#111110] transition-colors duration-150 hover:bg-[#E6E1D6]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#5C5A54]" />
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
                  className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-2 text-left text-xs font-medium text-[#111110] transition-colors duration-150 hover:bg-[#E6E1D6]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#5C5A54]" />
                  <span>Getting Started Guide</span>
                </button>
              )}
              {isAdmin && (
                <>
                  <div className="my-1.5 border-t border-[#DAD6CC]" />
                  <Link
                    to="/admin"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-[2px] px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors duration-150 hover:bg-[#E6E1D6] ${
                      pathname === "/admin"
                        ? "bg-[#E6E1D6] font-semibold text-[#111110]"
                        : "text-[#111110]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#5C5A54]" />
                      Admin Console
                    </span>
                    {pathname === "/admin" && (
                      <span
                        className="h-1.5 w-1.5 rounded-[1px] bg-[#B84A32]"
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

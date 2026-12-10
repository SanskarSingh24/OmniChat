import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  ChevronDown,
  LogOut,
  Settings,
  Shield,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

interface UserAccountMenuProps {
  onOpenSettings?: () => void;
  onBeforeSignOut?: () => void;
}

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = (displayName || "").trim();
  if (source.length > 0) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailName = (email || "").split("@")[0].trim();
  if (emailName.length > 0) {
    return emailName.slice(0, 2).toUpperCase();
  }
  return "OC";
}

function formatShortEmail(email?: string | null): string {
  if (!email) return "Signed in";
  const [local, domain] = email.split("@");
  if (!domain) return email;
  if (email.length <= 22) return email;
  return `${local.slice(0, 10)}…@${domain}`;
}

function formatMemberSince(rawDate?: string | null): string | null {
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export const UserAccountMenu: React.FC<UserAccountMenuProps> = ({
  onOpenSettings,
  onBeforeSignOut,
}) => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const rawMetaName =
    typeof user?.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : typeof user?.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null;

  const displayName =
    (profile?.display_name || "").trim() ||
    (rawMetaName || "").trim() ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "OmniChat Member";

  const email = profile?.email || user?.email || null;
  const initials = getInitials(displayName, email);
  const roleLabel = profile?.role === "admin" ? "ADMIN" : "MEMBER";
  const modeLabel =
    profile?.selected_mode === "local"
      ? "Local + Cloud"
      : profile?.selected_mode === "instant"
        ? "Instant Cloud"
        : "Not selected";
  const privacyLabel =
    profile?.privacy_mode === "local_only" ? "Local-Only" : "Synced";
  const memberSince = formatMemberSince(
    profile?.created_at || user?.created_at || null
  );

  const handleSignOut = async () => {
    setOpen(false);
    onBeforeSignOut?.();
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={`inline-flex items-center gap-2 rounded-[2px] border px-2 py-1 text-left transition-colors duration-150 ${
          open
            ? "border-[#111110] bg-[#E6E1D6] text-[#111110]"
            : "border-[#DAD6CC] bg-[#FAF9F5] text-[#111110] hover:border-[#111110] hover:bg-[#E6E1D6]"
        }`}
      >
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#111110] font-mono text-[10px] font-semibold tracking-[0.04em] text-[#FAF9F5]">
          {initials}
        </span>
        <span className="hidden max-w-[130px] truncate text-xs font-medium text-[#111110] sm:inline">
          {profile?.display_name?.trim() || formatShortEmail(email)}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#5C5A54] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-popover-bottom origin-top-right absolute right-0 z-40 mt-1.5 w-72 rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] shadow-[0_1px_3px_rgba(17,17,16,0.05)]"
        >
          {/* User Identity Summary */}
          <div className="border-b border-[#DAD6CC] px-3.5 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[#111110] font-mono text-xs font-semibold tracking-[0.04em] text-[#FAF9F5]">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#111110]">
                    {displayName}
                  </p>
                  {email && (
                    <p className="truncate font-mono text-[11px] text-[#5C5A54]">
                      {email}
                    </p>
                  )}
                </div>
              </div>
              <span className="shrink-0 rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#111110]">
                {roleLabel}
              </span>
            </div>

            {/* Real Registration & Workspace Metadata */}
            <dl className="mt-3 space-y-1.5 border-t border-[#DAD6CC]/70 pt-2.5 font-mono text-[10px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="uppercase tracking-[0.06em] text-[#8A847A]">
                  Workspace Mode
                </dt>
                <dd className="text-[#111110]">{modeLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="uppercase tracking-[0.06em] text-[#8A847A]">
                  Privacy
                </dt>
                <dd className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#EAF0EC] px-1.5 py-0.5 font-medium text-[#2D5A43]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2D5A43]" />
                  {privacyLabel}
                </dd>
              </div>
              {memberSince && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="uppercase tracking-[0.06em] text-[#8A847A]">
                    Member Since
                  </dt>
                  <dd className="text-[#5C5A54]">{memberSince}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Quick Actions */}
          <div className="py-1">
            {onOpenSettings && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings();
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[#111110] transition-colors hover:bg-[#E6E1D6]"
              >
                <Settings className="h-3.5 w-3.5 text-[#5C5A54]" />
                <span>Workspace Settings</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate("/dashboard");
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[#111110] transition-colors hover:bg-[#E6E1D6]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#5C5A54]" />
              <span>Analytics</span>
            </button>

            {profile?.role === "admin" && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate("/admin");
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[#111110] transition-colors hover:bg-[#E6E1D6]"
              >
                <Shield className="h-3.5 w-3.5 text-[#5C5A54]" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>

          {/* Sign Out */}
          <div className="border-t border-[#DAD6CC] py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#A63A2B] transition-colors hover:bg-[#E6E1D6]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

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
        : typeof user?.user_metadata?.name === "string"
          ? user.user_metadata.name
          : typeof user?.user_metadata?.user_name === "string"
            ? user.user_metadata.user_name
            : typeof user?.user_metadata?.preferred_username === "string"
              ? user.user_metadata.preferred_username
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
            ? "border-[var(--text-primary)] bg-[var(--bg-hover)] text-[var(--text-primary)]"
            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        }`}
      >
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[var(--btn-primary-bg)] font-mono text-[10px] font-semibold tracking-[0.04em] text-[var(--btn-primary-text)]">
          {initials}
        </span>
        <span className="hidden max-w-[130px] truncate text-xs font-medium text-[var(--text-primary)] sm:inline">
          {profile?.display_name?.trim() || formatShortEmail(email)}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-popover-bottom origin-top-right absolute right-0 z-40 mt-1.5 w-72 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        >
          {/* User Identity Summary */}
          <div className="border-b border-[var(--border-hairline)] px-3.5 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] bg-[var(--btn-primary-bg)] font-mono text-xs font-semibold tracking-[0.04em] text-[var(--btn-primary-text)]">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {displayName}
                  </p>
                  {email && (
                    <p className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                      {email}
                    </p>
                  )}
                </div>
              </div>
              <span className="shrink-0 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                {roleLabel}
              </span>
            </div>

            {/* Real Registration & Workspace Metadata */}
            <dl className="mt-3 space-y-1.5 border-t border-[var(--border-hairline)]/70 pt-2.5 font-mono text-[10px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Workspace Mode
                </dt>
                <dd className="text-[var(--text-primary)]">{modeLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Privacy
                </dt>
                <dd className="inline-flex items-center gap-1.5 rounded-[2px] bg-[var(--accent-sage-tint)] px-1.5 py-0.5 font-medium text-[var(--accent-sage)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
                  {privacyLabel}
                </dd>
              </div>
              {memberSince && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Member Since
                  </dt>
                  <dd className="text-[var(--text-secondary)]">{memberSince}</dd>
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
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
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
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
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
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                <Shield className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>

          {/* Sign Out */}
          <div className="border-t border-[var(--border-hairline)] py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--accent-error)] transition-colors hover:bg-[var(--bg-hover)]"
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

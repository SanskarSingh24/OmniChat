import { AlertTriangle, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";

import { Button, buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { session, profile, loading, profileError, refreshProfile, signOut } =
    useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--text-primary)]" />
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Loading workspace...
        </p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 text-[var(--text-primary)]">
        <div className="corner-brackets w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--accent-error)]/35 bg-[var(--accent-error)]/10 text-[var(--accent-error)]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl leading-[1.1] tracking-[-0.02em] text-[var(--text-primary)]">
            Could not verify your profile
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {profileError ||
              "Unable to reach the OmniChat backend API. Please ensure the API server is running."}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button
              variant="primary"
              brackets
              onClick={() => void refreshProfile()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
            <Button variant="secondary" onClick={() => void signOut()}>
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile.onboarding_completed && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  if (requireAdmin && profile.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 text-[var(--text-primary)]">
        <div className="corner-brackets w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--accent-error)]/35 bg-[var(--accent-error)]/10 text-[var(--accent-error)]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl leading-[1.1] tracking-[-0.02em] text-[var(--text-primary)]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Your account does not have administrator privileges for this page.
          </p>
          <Link
            to="/chat"
            className={buttonClasses({
              variant: "primary",
              brackets: true,
              className: "mt-6",
            })}
          >
            Return to Workspace
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

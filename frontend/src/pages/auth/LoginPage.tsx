import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { type OAuthProvider, useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

export function LoginPage() {
  const { session, profile, loading: authLoading, signInWithOAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const oauthErrorFromState =
    (location.state as { oauthError?: string } | null)?.oauthError ?? null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(oauthErrorFromState);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOAuthLoading] = useState<OAuthProvider | null>(null);

  if (!authLoading && session) {
    return (
      <Navigate
        to={profile?.onboarding_completed ? "/chat" : "/onboarding"}
        replace
      />
    );
  }

  const handleOAuthSignIn = async (provider: OAuthProvider) => {
    setError(null);
    setOAuthLoading(provider);
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to continue with ${provider}.`,
      );
      setOAuthLoading(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-12 text-[var(--text-primary)]">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <svg
        aria-hidden="true"
        viewBox="0 0 800 800"
        fill="none"
        className="pointer-events-none absolute inset-0 m-auto h-[680px] w-[680px] opacity-80"
      >
        <circle cx="400" cy="400" r="240" stroke="var(--border-hairline)" strokeWidth="1" />
        <circle cx="400" cy="400" r="340" stroke="var(--border-hairline)" strokeWidth="1" />
        <line
          x1="400"
          y1="40"
          x2="400"
          y2="760"
          stroke="var(--border-hairline)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      </svg>

      <Link to="/" className="relative mb-8" aria-label="OmniChat Home">
        <OmniChatLogo size="lg" />
      </Link>

      <div className="corner-brackets relative w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <h1 className="text-center font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-center text-sm text-[var(--text-secondary)]">
          Sign in to open your AI workspace.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-secondary)] underline decoration-[var(--border-hairline)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              brackets
              disabled={submitting || oauthLoading !== null}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </form>

        <OAuthButtons
          disabled={submitting}
          oauthLoading={oauthLoading}
          onOAuthSignIn={handleOAuthSignIn}
          dividerPosition="top"
          dividerLabel="OR CONTINUE WITH"
          compactLabels
          className="mt-4"
        />

        <p className="mt-5 border-t border-[var(--border-hairline)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-mono font-medium uppercase tracking-[0.05em] text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
          >
            Create one
          </Link>
        </p>

        <p className="mt-2.5 text-center font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
          <Link
            to="/privacy"
            className="underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-[var(--text-primary)]"
          >
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}

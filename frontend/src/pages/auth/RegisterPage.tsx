import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { type OAuthProvider, useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

const PASSWORD_RULES = [
  {
    id: "length",
    shortLabel: "8+ chars",
    requirement: "at least 8 characters",
    test: (pw: string) => pw.length >= 8,
  },
  {
    id: "uppercase",
    shortLabel: "A-Z",
    requirement: "1 uppercase letter",
    test: (pw: string) => /[A-Z]/.test(pw),
  },
  {
    id: "lowercase",
    shortLabel: "a-z",
    requirement: "1 lowercase letter",
    test: (pw: string) => /[a-z]/.test(pw),
  },
  {
    id: "number",
    shortLabel: "0-9",
    requirement: "1 number",
    test: (pw: string) => /[0-9]/.test(pw),
  },
  {
    id: "special",
    shortLabel: "symbol",
    requirement: "1 special character",
    test: (pw: string) => /[^A-Za-z0-9]/.test(pw),
  },
] as const;

export function RegisterPage() {
  const { session, profile, loading: authLoading, signInWithOAuth } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showPasswordRules, setShowPasswordRules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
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

    const unmetRules = PASSWORD_RULES.filter((rule) => !rule.test(password));
    if (unmetRules.length > 0) {
      setError(
        `Password must include ${unmetRules.map((rule) => rule.requirement).join(", ")}.`,
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/onboarding`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        navigate("/onboarding", { replace: true });
      } else {
        setVerificationSent(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create account.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-6 text-[var(--text-primary)]">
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

      <Link to="/" className="relative mb-5" aria-label="OmniChat Home">
        <OmniChatLogo size="lg" />
      </Link>

      <div className="corner-brackets relative w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7">
        {verificationSent ? (
          <div className="text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 text-[var(--accent-sage)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
              Check your email
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              We sent a confirmation link to{" "}
              <span className="font-semibold text-[var(--text-primary)]">{email}</span>. Open
              the link to verify your account and continue to onboarding.
            </p>
            <Link
              to="/login"
              className={buttonClasses({
                variant: "secondary",
                size: "lg",
                className: "mt-6 w-full",
              })}
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-center font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
              Create account
            </h1>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <Label htmlFor="register-name">Display Name</Label>
                <Input
                  id="register-name"
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ada Lovelace"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="register-password">Password</Label>
                <div
                  className="relative mt-1"
                  onMouseEnter={() => setShowPasswordRules(true)}
                  onMouseLeave={() => setShowPasswordRules(false)}
                >
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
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

                  {showPasswordRules && (
                    <div
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-[var(--text-primary)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] shadow-[var(--shadow-float)]"
                    >
                      {PASSWORD_RULES.map((rule, index) => {
                        const satisfied = rule.test(password);
                        return (
                          <span key={rule.id} className="inline-flex items-center gap-1.5">
                            {index > 0 && (
                              <span aria-hidden="true" className="text-[var(--bracket-mark)]">
                                ·
                              </span>
                            )}
                            <span
                              className={
                                satisfied
                                  ? "font-medium text-[var(--accent-sage)]"
                                  : "text-[var(--text-muted)]"
                              }
                            >
                              {rule.shortLabel}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="register-confirm-password">
                  Confirm Password
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="register-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    aria-pressed={showConfirmPassword}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--text-primary)]"
                  >
                    {showConfirmPassword ? (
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
                      Creating account...
                    </>
                  ) : (
                    <>
                      Get Started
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

            <p className="mt-4 border-t border-[var(--border-hairline)] pt-4 text-center text-xs text-[var(--text-secondary)]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-mono font-medium uppercase tracking-[0.05em] text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
              >
                Sign in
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
          </>
        )}
      </div>
    </div>
  );
}

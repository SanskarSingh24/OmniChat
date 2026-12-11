import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/update-password`,
        },
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send reset link.",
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
      </svg>

      <Link to="/" className="relative mb-8" aria-label="OmniChat Home">
        <OmniChatLogo size="lg" />
      </Link>

      <div className="corner-brackets relative w-full max-w-md rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        {sent ? (
          <div className="text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 text-[var(--accent-sage)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
              Reset email sent
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              If an account exists for{" "}
              <span className="font-semibold text-[var(--text-primary)]">{email}</span>, you
              will receive a password reset link shortly.
            </p>
            <Link
              to="/login"
              className={buttonClasses({
                variant: "secondary",
                size: "lg",
                className: "mt-6 w-full",
              })}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Account Recovery
            </p>
            <h1 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Enter your email address and we&apos;ll send you a recovery link.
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="forgot-email">Email</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  brackets
                  disabled={submitting}
                  className="w-full"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending link...
                    </>
                  ) : (
                    <>
                      <Mail className="h-3.5 w-3.5" />
                      Send Reset Link
                    </>
                  )}
                </Button>
              </div>
            </form>

            <div className="mt-6 border-t border-[var(--border-hairline)] pt-5 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

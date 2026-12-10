import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

export function RegisterPage() {
  const { session, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && session) {
    return (
      <Navigate
        to={profile?.onboarding_completed ? "/chat" : "/onboarding"}
        replace
      />
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
      );
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F5F3EE] px-4 py-12 text-[#111110]">
      <svg
        aria-hidden="true"
        viewBox="0 0 800 800"
        fill="none"
        className="pointer-events-none absolute inset-0 m-auto h-[680px] w-[680px] opacity-80"
      >
        <circle cx="400" cy="400" r="240" stroke="#DAD6CC" strokeWidth="1" />
        <circle cx="400" cy="400" r="340" stroke="#DAD6CC" strokeWidth="1" />
        <line
          x1="400"
          y1="40"
          x2="400"
          y2="760"
          stroke="#DAD6CC"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      </svg>

      <Link to="/" className="relative mb-8" aria-label="OmniChat Home">
        <BrandMark />
      </Link>

      <div className="corner-brackets relative w-full max-w-md rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-6 sm:p-8">
        {verificationSent ? (
          <div className="text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#2D5A43]/40 bg-[#2D5A43]/10 text-[#2D5A43]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
              Check your email
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5C5A54]">
              We sent a confirmation link to{" "}
              <span className="font-semibold text-[#111110]">{email}</span>. Open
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
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A847A]">
              New Workspace Account
            </p>
            <h1 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
              Create your free account
            </h1>
            <p className="mt-1.5 text-sm text-[#5C5A54]">
              ₹0 forever. Access local Ollama and cloud models in one place.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-[2px] border border-[#A63A2B]/40 bg-[#A63A2B]/10 p-3.5 text-xs text-[#A63A2B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                  className="mt-1.5"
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
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="register-password">Password</Label>
                <Input
                  id="register-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="register-confirm-password">
                  Confirm Password
                </Label>
                <Input
                  id="register-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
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
                      Creating account...
                    </>
                  ) : (
                    <>
                      Get Started Free
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </form>

            <p className="mt-6 border-t border-[#DAD6CC] pt-5 text-center text-xs text-[#5C5A54]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-mono font-medium uppercase tracking-[0.05em] text-[#111110] underline decoration-[#B8B3A8] underline-offset-4 hover:decoration-[#111110]"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

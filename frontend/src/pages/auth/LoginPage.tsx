import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

export function LoginPage() {
  const { session, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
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
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A847A]">
          Workspace Access
        </p>
        <h1 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-[#5C5A54]">
          Sign in to open your AI workspace.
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
                className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#5C5A54] underline decoration-[#DAD6CC] underline-offset-4 transition-colors hover:text-[#111110]"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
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

        <p className="mt-6 border-t border-[#DAD6CC] pt-5 text-center text-xs text-[#5C5A54]">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-mono font-medium uppercase tracking-[0.05em] text-[#111110] underline decoration-[#B8B3A8] underline-offset-4 hover:decoration-[#111110]"
          >
            Create one free
          </Link>
        </p>
      </div>
    </div>
  );
}

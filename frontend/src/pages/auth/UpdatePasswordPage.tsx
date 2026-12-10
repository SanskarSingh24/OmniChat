import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { isSupabaseConfigured, supabase } from "@/services/supabase";

export function UpdatePasswordPage() {
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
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
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setUpdated(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password.",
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
      </svg>

      <Link to="/" className="relative mb-8" aria-label="OmniChat Home">
        <BrandMark />
      </Link>

      <div className="corner-brackets relative w-full max-w-md rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-6 sm:p-8">
        {updated ? (
          <div className="text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#2D5A43]/40 bg-[#2D5A43]/10 text-[#2D5A43]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
              Password updated
            </h1>
            <p className="mt-2 text-sm text-[#5C5A54]">
              Your password has been updated. You can now continue into
              OmniChat.
            </p>
            <Button
              variant="primary"
              size="lg"
              brackets
              onClick={() => navigate("/chat", { replace: true })}
              className="mt-6 w-full"
            >
              Open Workspace
            </Button>
          </div>
        ) : (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A847A]">
              Credential Update
            </p>
            <h1 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
              Set new password
            </h1>
            <p className="mt-1.5 text-sm text-[#5C5A54]">
              Choose a strong password for your OmniChat account.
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
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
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
                <Label htmlFor="confirm-new-password">
                  Confirm New Password
                </Label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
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
                      Updating...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-3.5 w-3.5" />
                      Update Password
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

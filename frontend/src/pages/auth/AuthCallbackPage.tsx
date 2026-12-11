import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import { OmniChatLogo } from "@/components/OmniChatLogo";
import { supabase } from "@/services/supabase";

function readOAuthError(): string | null {
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const description =
    searchParams.get("error_description") ??
    hashParams.get("error_description");
  const code = searchParams.get("error") ?? hashParams.get("error");

  if (description) {
    return description;
  }
  if (code) {
    return `Authentication failed (${code}).`;
  }
  return null;
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const settledRef = useRef(false);

  useEffect(() => {
    const finishToChat = () => {
      if (settledRef.current) return;
      settledRef.current = true;
      navigate("/chat", { replace: true });
    };

    const finishToLogin = (oauthError?: string) => {
      if (settledRef.current) return;
      settledRef.current = true;
      navigate("/login", {
        replace: true,
        state: oauthError ? { oauthError } : undefined,
      });
    };

    const urlError = readOAuthError();
    if (urlError) {
      finishToLogin(urlError);
      return;
    }

    const hasAuthParams =
      new URLSearchParams(window.location.search).has("code") ||
      window.location.hash.includes("access_token=");

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        session &&
        (event === "SIGNED_IN" ||
          event === "INITIAL_SESSION" ||
          event === "TOKEN_REFRESHED")
      ) {
        finishToChat();
      }
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          finishToLogin(error.message || "Unable to complete sign in.");
          return;
        }
        if (data.session) {
          finishToChat();
        }
      })
      .catch((err) => {
        finishToLogin(
          err instanceof Error ? err.message : "Unable to complete sign in.",
        );
      });

    const timeoutId = window.setTimeout(
      () => {
        finishToLogin(
          hasAuthParams
            ? "Sign in could not be completed. Please try again."
            : undefined,
        );
      },
      hasAuthParams ? 4500 : 1200,
    );

    return () => {
      window.clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-12 text-[var(--text-primary)]">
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

      <div className="corner-brackets relative flex w-full max-w-sm flex-col items-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-10 text-center">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-primary)]">
          COMPLETING SIGN IN...
        </p>
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
          Verifying your session and opening your workspace.
        </p>
      </div>
    </div>
  );
}

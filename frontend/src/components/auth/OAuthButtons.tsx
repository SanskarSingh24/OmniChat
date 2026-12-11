import { Loader2 } from "lucide-react";

import type { OAuthProvider } from "@/contexts/AuthContext";

interface OAuthButtonsProps {
  disabled?: boolean;
  oauthLoading: OAuthProvider | null;
  onOAuthSignIn: (provider: OAuthProvider) => void;
  dividerPosition?: "top" | "bottom";
  dividerLabel?: string;
  compactLabels?: boolean;
  className?: string;
}

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-[var(--text-primary)]"
      fill="none"
    >
      <path
        d="M21.805 10.023H12v3.977h5.617c-.242 1.298-.978 2.398-2.083 3.133v2.602h3.371c1.972-1.816 3.105-4.492 3.105-7.668 0-.684-.062-1.351-.205-2.044Z"
        fill="currentColor"
      />
      <path
        d="M12 22c2.809 0 5.166-.93 6.888-2.516l-3.371-2.602c-.934.626-2.126.996-3.517.996-2.705 0-4.997-1.827-5.816-4.281H2.702v2.683C4.415 19.687 7.934 22 12 22Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      <path
        d="M6.184 13.597A5.977 5.977 0 0 1 5.87 12c0-.554.11-1.093.314-1.597V7.72H2.702A9.986 9.986 0 0 0 1.65 12c0 1.612.386 3.136 1.052 4.28l3.482-2.683Z"
        fill="currentColor"
        fillOpacity="0.64"
      />
      <path
        d="M12 6.122c1.528 0 2.9.526 3.978 1.557l2.984-2.984C17.161 3.019 14.805 2 12 2 7.934 2 4.415 4.313 2.702 7.72l3.482 2.683C7.003 7.949 9.295 6.122 12 6.122Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 fill-current text-[var(--text-primary)]"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  );
}

export function OAuthButtons({
  disabled = false,
  oauthLoading,
  onOAuthSignIn,
  dividerPosition = "bottom",
  dividerLabel = "OR CONTINUE WITH EMAIL",
  compactLabels = false,
  className = "mt-6",
}: OAuthButtonsProps) {
  const isBusy = disabled || oauthLoading !== null;

  const divider = (
    <div
      className={
        dividerPosition === "top"
          ? "my-4 flex items-center gap-3"
          : "my-5 flex items-center gap-3"
      }
    >
      <div className="h-px flex-1 bg-[var(--border-hairline)]" />
      <span className="whitespace-nowrap font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
        {dividerLabel}
      </span>
      <div className="h-px flex-1 bg-[var(--border-hairline)]" />
    </div>
  );

  return (
    <div className={className}>
      {dividerPosition === "top" && divider}

      <div
        className={
          compactLabels
            ? "grid grid-cols-2 gap-2.5"
            : "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        }
      >
        <button
          type="button"
          onClick={() => onOAuthSignIn("google")}
          disabled={isBusy}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {oauthLoading === "google" ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--text-primary)]" />
              <span className="whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.06em]">
                REDIRECTING...
              </span>
            </>
          ) : (
            <>
              <GoogleMark />
              <span className="whitespace-nowrap">
                {compactLabels ? "Google" : "Continue with Google"}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOAuthSignIn("github")}
          disabled={isBusy}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {oauthLoading === "github" ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--text-primary)]" />
              <span className="whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.06em]">
                REDIRECTING...
              </span>
            </>
          ) : (
            <>
              <GitHubMark />
              <span className="whitespace-nowrap">
                {compactLabels ? "GitHub" : "Continue with GitHub"}
              </span>
            </>
          )}
        </button>
      </div>

      {dividerPosition === "bottom" && divider}
    </div>
  );
}

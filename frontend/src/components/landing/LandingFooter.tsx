import { ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";

import { OmniChatLogo } from "@/components/OmniChatLogo";
import { useAuth } from "@/contexts/AuthContext";

const SUPPORTED_PROVIDERS = [
  "Ollama (Local)",
  "OpenRouter",
  "Google Gemini",
  "Groq",
  "Mistral AI",
  "NVIDIA NIM",
  "Cohere",
] as const;

export function LandingFooter() {
  const { session } = useAuth();
  const currentYear = new Date().getFullYear();

  const handleBackToTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <footer
      aria-label="Site footer"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <Link
              to="/"
              aria-label="OmniChat Home"
              className="inline-block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
            >
              <OmniChatLogo />
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
              One simple workspace to chat with cloud AI providers and local
              models on your computer, manage documents, and stay in control.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 rounded-[1px] bg-[var(--accent-terracotta)]" />
              Apache 2.0 Open Source
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Quick Links
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a
                  href="#features"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#privacy"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Privacy &amp; Free Access
                </a>
              </li>
              <li>
                <Link
                  to="/guide"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Complete Guide
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/chat"
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Open Workspace
                </Link>
              </li>
              <li>
                <Link
                  to={session ? "/dashboard" : "/login"}
                  className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {session ? "Usage Dashboard" : "Sign In"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Supported Providers */}
          <div className="md:col-span-4">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Supported Providers
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUPPORTED_PROVIDERS.map((provider) => (
                <span
                  key={provider}
                  className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] text-[var(--text-secondary)]"
                >
                  {provider}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Licensed under the Apache 2.0 License (see repository{" "}
              <code className="font-mono text-[var(--text-primary)]">LICENSE</code>).
            </p>
          </div>
        </div>

        {/* Bottom Copyright + Back to Top */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-6 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-secondary)] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>&copy; {currentYear} OmniChat</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span>Operated by Sanskar&apos;s Org.</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span>Apache 2.0 Open-Source License</span>
            <span className="text-[var(--text-muted)]">·</span>
            <Link
              to="/privacy"
              className="text-[var(--text-secondary)] underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-[var(--text-primary)]"
            >
              Privacy Policy
            </Link>
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-primary)] transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
          >
            Back to top
            <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}

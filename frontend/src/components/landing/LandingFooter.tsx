import { ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";

import { BrandMark } from "@/components/ui/BrandMark";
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
      className="border-t border-[#DAD6CC] bg-[#F5F3EE] text-[#111110]"
    >
      <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <Link
              to="/"
              aria-label="OmniChat Home"
              className="inline-block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
            >
              <BrandMark />
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#5C5A54]">
              One simple workspace to chat with cloud AI providers and local
              models on your computer, manage documents, and stay in control.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#111110]">
              <span className="h-1.5 w-1.5 rounded-[1px] bg-[#B84A32]" />
              Apache 2.0 Open Source
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A847A]">
              Quick Links
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a
                  href="#features"
                  className="text-[#5C5A54] transition-colors hover:text-[#111110]"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="text-[#5C5A54] transition-colors hover:text-[#111110]"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#privacy"
                  className="text-[#5C5A54] transition-colors hover:text-[#111110]"
                >
                  Privacy &amp; Free Access
                </a>
              </li>
              <li>
                <Link
                  to="/chat"
                  className="text-[#5C5A54] transition-colors hover:text-[#111110]"
                >
                  Open Workspace
                </Link>
              </li>
              <li>
                <Link
                  to={session ? "/dashboard" : "/login"}
                  className="text-[#5C5A54] transition-colors hover:text-[#111110]"
                >
                  {session ? "Usage Dashboard" : "Sign In"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Supported Providers */}
          <div className="md:col-span-4">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A847A]">
              Supported Providers
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUPPORTED_PROVIDERS.map((provider) => (
                <span
                  key={provider}
                  className="rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] px-2 py-1 font-mono text-[10px] text-[#5C5A54]"
                >
                  {provider}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[#8A847A]">
              Licensed under the Apache 2.0 License (see repository{" "}
              <code className="font-mono text-[#111110]">LICENSE</code>).
            </p>
          </div>
        </div>

        {/* Bottom Copyright + Back to Top */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#DAD6CC] pt-6 font-mono text-[11px] uppercase tracking-[0.04em] text-[#5C5A54] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>&copy; {currentYear} OmniChat</span>
            <span className="text-[#8A847A]">·</span>
            <span>Apache 2.0 Open-Source License</span>
          </div>

          <button
            type="button"
            onClick={handleBackToTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#111110] transition-colors duration-150 hover:border-[#111110] hover:bg-[#E6E1D6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
          >
            Back to top
            <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}

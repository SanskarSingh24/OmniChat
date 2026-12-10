import {
  ArrowRight,
  Check,
  Cpu,
  FileText,
  Globe,
  Mic,
  ShieldCheck,
} from "lucide-react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { ApiStatusBadge } from "@/components/common/ApiStatusBadge";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useInView } from "@/hooks/useInView";

const HERO_METRICS = [
  {
    value: "7",
    label: "AI Providers",
    detail: "Ollama locally plus OpenRouter, Gemini, Groq, Mistral, NVIDIA & Cohere",
  },
  {
    value: "₹0",
    label: "Platform Fee",
    detail: "Free open-source workspace with zero paid plans or paywalls",
  },
  {
    value: "50MB",
    label: "Document Uploads",
    detail: "Upload PDF, Word, CSV, and text files to ask questions in chat",
  },
  {
    value: "1",
    label: "Unified Workspace",
    detail: "Switch models mid-conversation without losing chat history",
  },
] as const;

const FEATURE_CARDS = [
  {
    icon: Globe,
    title: "Multi-Model AI",
    description:
      "Switch between OpenRouter, Gemini, Groq, Mistral, NVIDIA, and Cohere in one workspace without losing your chat.",
  },
  {
    icon: Cpu,
    title: "Local AI",
    description:
      "Run Ollama models directly on your computer for fast, private conversations—even when you are offline.",
  },
  {
    icon: FileText,
    title: "Document Chat",
    description:
      "Upload PDFs, Word docs, spreadsheets, or text files and ask questions with clear source links in replies.",
  },
  {
    icon: Mic,
    title: "Voice Interaction",
    description:
      "Click the microphone to speak your prompt aloud instead of typing, right inside the chat bar.",
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Choose your AI model",
    description:
      "Pick any cloud model or a local Ollama model from a single dropdown menu.",
  },
  {
    step: "02",
    title: "Ask, upload, or speak",
    description:
      "Type your message, attach documents up to 50 MB, or dictate with voice input.",
  },
  {
    step: "03",
    title: "Get answers & stay organized",
    description:
      "Save chats into folders, switch models mid-thread, or compare answers side by side.",
  },
] as const;

export function LandingPage() {
  const { session } = useAuth();
  const { ref: heroRef, inView: heroInView } = useInView<HTMLElement>({
    once: false,
    threshold: 0.05,
    rootMargin: "0px",
  });
  const { ref: featuresRef, inView: featuresInView } = useInView<HTMLElement>({
    once: true,
    threshold: 0.12,
  });
  const { ref: stepsRef, inView: stepsInView } = useInView<HTMLElement>({
    once: true,
    threshold: 0.12,
  });
  const { ref: privacyRef, inView: privacyInView } = useInView<HTMLElement>({
    once: true,
    threshold: 0.12,
  });

  const motionDelay = (delayMs: number): CSSProperties =>
    ({ "--motion-delay": `${delayMs}ms` }) as CSSProperties;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE] text-[#111110]">
      {/* Section 1 — Sticky Navbar */}
      <LandingNavbar />

      <main className="flex-1">
        {/* Screen 1 — Hero + Metric Strip */}
        <section
          ref={heroRef}
          className="relative flex min-h-[calc(100svh-3.5rem)] flex-col justify-between overflow-hidden bg-[#F5F3EE] py-12 lg:py-16"
        >
          {/* Scaled subtle concentric arch backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 680"
            fill="none"
            preserveAspectRatio="xMidYMax slice"
            data-paused={!heroInView}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
          >
            <circle
              cx="720"
              cy="680"
              r="280"
              stroke="#DAD6CC"
              strokeWidth="1"
              strokeDasharray="18 12"
              className="animate-arch-drift"
            />
            <circle
              cx="720"
              cy="680"
              r="440"
              stroke="#DAD6CC"
              strokeWidth="1"
              strokeDasharray="24 14"
              className="animate-arch-drift"
              style={{ animationDirection: "reverse", animationDuration: "42s" }}
            />
            <circle
              cx="720"
              cy="680"
              r="600"
              stroke="#DAD6CC"
              strokeWidth="1"
              strokeDasharray="30 16"
              className="animate-arch-drift"
              style={{ animationDuration: "48s" }}
            />
            <line
              x1="720"
              y1="0"
              x2="720"
              y2="680"
              stroke="#DAD6CC"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          </svg>

          {/* Upper / Main Hero Canvas */}
          <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-6 py-8 text-center sm:px-10 lg:px-12">
            <div
              className="mb-7 flex justify-center animate-editorial-up"
              style={motionDelay(0)}
            >
              <Badge
                variant="paper"
                className="px-3 py-1 text-xs sm:text-[13px] tracking-[0.14em]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-[1px] bg-[#B84A32]"
                  aria-hidden="true"
                />
                Free &amp; Open Source · Local or Cloud AI
              </Badge>
            </div>

            <h1 className="mx-auto max-w-5xl font-serif text-5xl leading-[1.03] tracking-[-0.025em] text-[#111110] sm:text-6xl lg:text-7xl xl:text-[5.5rem]">
              <span
                className="inline-block animate-editorial-up"
                style={motionDelay(70)}
              >
                Every Model.
              </span>{" "}
              <span
                className="inline-block italic animate-editorial-up"
                style={motionDelay(140)}
              >
                One Workspace.
              </span>
            </h1>

            <div
              className="mx-auto mt-6 h-[2px] w-14 bg-[#B84A32] animate-editorial-up"
              style={motionDelay(175)}
              aria-hidden="true"
            />

            <p
              className="mx-auto mt-7 max-w-2xl text-lg leading-[1.6] text-[#5C5A54] sm:text-xl lg:text-[21px] animate-editorial-up"
              style={motionDelay(210)}
            >
              Chat with your favourite AI models, manage documents, and switch
              between local and cloud AI — all in one place.
            </p>

            <div
              className="mt-10 flex flex-wrap items-center justify-center gap-4 animate-editorial-up"
              style={motionDelay(280)}
            >
              <Link
                to={session ? "/chat" : "/register"}
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                  brackets: true,
                  className: "group px-7 py-3.5 text-[13px] tracking-wider",
                })}
              >
                Get Started Free
                <ArrowRight className="h-4 w-4 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
              </Link>

              <Link
                to="/chat"
                className={buttonClasses({
                  variant: "secondary",
                  size: "lg",
                  className: "px-7 py-3.5 text-[13px] tracking-wider",
                })}
              >
                Open Workspace
              </Link>
            </div>
          </div>

          {/* Bottom-Anchored 4-Column Metric Strip */}
          <div className="relative mx-auto mt-10 w-full max-w-7xl px-6 sm:px-10 lg:px-12">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HERO_METRICS.map((metric, idx) => (
                <div
                  key={metric.label}
                  style={motionDelay(320 + idx * 55)}
                  className="corner-brackets animate-editorial-up rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-6 transition-colors duration-150 hover:border-[#111110]"
                >
                  <div className="font-mono text-3xl font-medium tracking-[-0.02em] text-[#111110] sm:text-4xl lg:text-5xl">
                    {metric.value}
                  </div>
                  <div className="mt-2.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#111110] sm:text-[13px]">
                    {metric.label}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5C5A54]">
                    {metric.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Screen 2 — Features (4 Core Cards) */}
        <section
          id="features"
          ref={featuresRef}
          aria-labelledby="features-heading"
          className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-center border-y border-[#DAD6CC] bg-[#EFECE5] py-16 lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
            <div
              className={`max-w-3xl ${
                featuresInView ? "animate-editorial-up" : "opacity-0"
              }`}
            >
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#8A847A] sm:text-[13px]">
                Features
              </p>
              <h2
                id="features-heading"
                className="mt-3 font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-[#111110] sm:text-5xl lg:text-6xl"
              >
                Everything you need in one workspace.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-[1.6] text-[#5C5A54] sm:text-lg lg:text-[19px]">
                All the tools you need to chat, upload documents, and work with
                local or cloud AI without jumping between apps.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURE_CARDS.map((feature, idx) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    style={
                      featuresInView ? motionDelay(70 + idx * 55) : undefined
                    }
                    className={`flex flex-col justify-between rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-7 transition-[border-color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#111110] lg:p-10 ${
                      featuresInView ? "animate-editorial-up" : "opacity-0"
                    }`}
                  >
                    <div>
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] text-[#111110]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-6 font-serif text-2xl text-[#111110] sm:text-3xl">
                        {feature.title}
                      </h3>
                      <p className="mt-3 text-[15px] leading-[1.65] text-[#5C5A54] sm:text-base lg:text-[17px]">
                        {feature.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Screen 3 — How It Works (3 Simple Steps) */}
        <section
          id="how-it-works"
          ref={stepsRef}
          aria-labelledby="how-it-works-heading"
          className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-center py-16 lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
            <div
              className={`max-w-3xl ${
                stepsInView ? "animate-editorial-up" : "opacity-0"
              }`}
            >
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#8A847A] sm:text-[13px]">
                How It Works
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-3 font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-[#111110] sm:text-5xl lg:text-6xl"
              >
                Start chatting in three simple steps.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-[1.6] text-[#5C5A54] sm:text-lg lg:text-[19px]">
                Pick a model, bring your files or speak your question, and keep
                every answer organized in one place.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <div
                  key={item.step}
                  style={stepsInView ? motionDelay(70 + idx * 65) : undefined}
                  className={`corner-brackets relative flex flex-col justify-between rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-7 lg:p-10 ${
                    stepsInView ? "animate-editorial-up" : "opacity-0"
                  }`}
                >
                  <div>
                    <span className="inline-block font-mono text-xs font-semibold tracking-[0.14em] text-[#B84A32] sm:text-[13px]">
                      {item.step}
                    </span>
                    <h3 className="mt-4 font-serif text-2xl leading-[1.15] text-[#111110] sm:text-3xl">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-[1.65] text-[#5C5A54] sm:text-base lg:text-[17px]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Screen 4 — Privacy & Free Access */}
        <section
          id="privacy"
          ref={privacyRef}
          aria-labelledby="privacy-heading"
          className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-center border-t border-[#DAD6CC] bg-[#EFECE5] py-16 lg:py-24"
        >
          <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
            <div
              className={`max-w-3xl ${
                privacyInView ? "animate-editorial-up" : "opacity-0"
              }`}
            >
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#8A847A] sm:text-[13px]">
                Privacy &amp; Free Access
              </p>
              <h2
                id="privacy-heading"
                className="mt-3 font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-[#111110] sm:text-5xl lg:text-6xl"
              >
                Clear control over your chats and cost.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-[1.6] text-[#5C5A54] sm:text-lg lg:text-[19px]">
                Decide whether chats stay only in your browser or sync across
                devices—with zero mandatory subscriptions.
              </p>
            </div>

            <div
              style={privacyInView ? motionDelay(80) : undefined}
              className={`mt-12 grid divide-y divide-[#DAD6CC] rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] lg:grid-cols-12 lg:divide-x lg:divide-y-0 ${
                privacyInView ? "animate-editorial-up" : "opacity-0"
              }`}
            >
              {/* Privacy & Storage Controls */}
              <div className="p-8 lg:col-span-7 lg:p-12">
                <div className="flex items-center gap-3 border-b border-[#DAD6CC] pb-5">
                  <ShieldCheck className="h-5 w-5 text-[#2D5A43]" />
                  <h3 className="font-serif text-2xl text-[#111110] sm:text-3xl">
                    Your data, your choice
                  </h3>
                </div>

                <ul className="mt-6 space-y-4 text-[15px] leading-[1.65] text-[#5C5A54] sm:text-base lg:text-[17px]">
                  <li className="flex items-start gap-3">
                    <Check className="mt-1.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
                    <span>
                      <strong className="font-semibold text-[#111110]">
                        Local AI runs on your computer:
                      </strong>{" "}
                      Ollama models connect directly from your browser to your
                      machine and never switch to cloud models behind your back.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="mt-1.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
                    <span>
                      <strong className="font-semibold text-[#111110]">
                        Cloud AI uses your chosen provider:
                      </strong>{" "}
                      Cloud chats connect to the external AI provider you select
                      (such as OpenRouter, Gemini, Groq, Mistral, NVIDIA, or
                      Cohere).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="mt-1.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
                    <span>
                      <strong className="font-semibold text-[#111110]">
                        Synced or Local-Only chats:
                      </strong>{" "}
                      Save conversations privately to your account across
                      devices, or turn on Local-Only mode to keep chats only in
                      your browser session.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Free Access & Own API Keys */}
              <div className="flex flex-col justify-between bg-[#F5F3EE]/60 p-8 lg:col-span-5 lg:p-12">
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-[#DAD6CC] pb-5">
                    <div>
                      <h3 className="font-serif text-2xl text-[#111110] sm:text-3xl">
                        Free &amp; Open Source
                      </h3>
                      <p className="mt-1.5 text-sm text-[#5C5A54]">
                        No mandatory subscription
                      </p>
                    </div>
                    <span className="font-serif text-4xl leading-none text-[#111110] sm:text-5xl">
                      ₹0
                    </span>
                  </div>

                  <p className="mt-6 text-[15px] leading-[1.65] text-[#5C5A54] sm:text-base lg:text-[17px]">
                    Start using OmniChat for free with zero paywalls. Optionally
                    add your own provider API keys anytime inside Power Mode
                    (stored encrypted), or run local models at no cost.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#DAD6CC] pt-6">
                  <Link
                    to={session ? "/chat" : "/register"}
                    className={buttonClasses({
                      variant: "primary",
                      size: "md",
                      brackets: true,
                      className: "group px-6 py-3 text-[13px] tracking-wider",
                    })}
                  >
                    {session ? "Open Workspace" : "Get Started Free"}
                    <ArrowRight className="h-4 w-4 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
                  </Link>
                  <ApiStatusBadge />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <LandingFooter />
    </div>
  );
}

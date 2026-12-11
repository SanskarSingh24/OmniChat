import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cloud,
  Columns2,
  Cpu,
  ExternalLink,
  FileText,
  FolderKanban,
  KeyRound,
  Lock,
  MessageSquare,
  Mic,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Wrench,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";

const SECTION_LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#modes", label: "Run Modes" },
  { href: "#power-mode", label: "Power Mode" },
  { href: "#workspace", label: "Workspace" },
  { href: "#troubleshooting", label: "Troubleshooting" },
] as const;

const BYOK_PROVIDERS = [
  {
    name: "Groq",
    url: "https://console.groq.com/keys",
    displayUrl: "console.groq.com",
    note: "Ultra-fast inference for Llama, Qwen, and open-weight models.",
  },
  {
    name: "Google AI Studio",
    url: "https://aistudio.google.com/apikey",
    displayUrl: "aistudio.google.com",
    note: "Free API tier for Gemini Flash and Pro reasoning models.",
  },
  {
    name: "OpenRouter",
    url: "https://openrouter.ai/keys",
    displayUrl: "openrouter.ai/keys",
    note: "Single key gateway to dozens of `:free` frontier models.",
  },
  {
    name: "Mistral AI",
    url: "https://console.mistral.ai/api-keys",
    displayUrl: "console.mistral.ai",
    note: "Access Mistral Small and Codestral coding models.",
  },
  {
    name: "NVIDIA NIM",
    url: "https://build.nvidia.com",
    displayUrl: "build.nvidia.com",
    note: "Free developer credits for Kimi, Nemotron, and Llama endpoints.",
  },
  {
    name: "Cohere",
    url: "https://dashboard.cohere.com/api-keys",
    displayUrl: "dashboard.cohere.com",
    note: "Free trial key for Command A enterprise reasoning.",
  },
] as const;

const WORKSPACE_CAPABILITIES = [
  {
    icon: RefreshCw,
    eyebrow: "01 · MID-THREAD SWITCHING",
    title: "Switch models mid-chat",
    description:
      "Start drafting with a fast local or cloud model, then switch to another model in the same conversation without losing your thread history or context.",
  },
  {
    icon: FolderKanban,
    eyebrow: "02 · MEMORY & PROJECTS",
    title: "Persistent conversation history",
    description:
      "Organize chats into Projects, pin important threads, search past messages, or turn on Local-Only mode to keep chats solely inside your browser session.",
  },
  {
    icon: MessageSquare,
    eyebrow: "03 · MARKDOWN & CODE",
    title: "Real-time streaming & code blocks",
    description:
      "Responses stream token by token with GitHub-flavored Markdown tables, syntax-highlighted dark code blocks, and one-click copy buttons.",
  },
  {
    icon: FileText,
    eyebrow: "04 · DOCUMENT RAG",
    title: "Chat with uploaded documents",
    description:
      "Drag and drop PDF, DOCX, CSV, or TXT files up to 50 MB directly into the composer to get grounded answers with numbered inline citations.",
  },
  {
    icon: Mic,
    eyebrow: "05 · VOICE INPUT",
    title: "Hands-free voice prompts",
    description:
      "Click the microphone icon right inside the chat bar to speak your prompt aloud instead of typing.",
  },
  {
    icon: Columns2,
    eyebrow: "06 · MULTI-MODEL ARENA",
    title: "Multi-Model Arena",
    description:
      "Open the Arena tab, pick two or more cloud or local Ollama models, and send a single prompt to stream responses side-by-side with live speed and quality comparison.",
  },
  {
    icon: ShieldCheck,
    eyebrow: "07 · ACCOUNT SYNC",
    title: "Google, GitHub & Email sync",
    description:
      "Sign in with Google, GitHub, or email/password to sync your chats, custom assistants, saved prompts, and encrypted Power Mode keys across devices.",
  },
] as const;

const TROUBLESHOOTING_ITEMS = [
  {
    eyebrow: "LOCAL OLLAMA",
    title: "Local Ollama models aren't appearing",
    points: [
      "Make sure Ollama is running on your computer (`ollama serve`) and at least one model is downloaded (for example, `ollama pull llama3.2`).",
      "If your browser blocks requests to `http://localhost:11434`, start Ollama with `OLLAMA_ORIGINS=\"*\"` so the web app can discover local models.",
      "If Ollama runs on a custom port or machine on your network, update the Ollama URL inside Settings or the model selector popover.",
    ],
  },
  {
    eyebrow: "RATE LIMITS",
    title: "Cloud chat hit a rate limit or slowed down",
    points: [
      "Built-in free cloud routes use shared quotas. When a model is temporarily busy, OmniChat tries safe recovery or lets you pick another provider right from the selector.",
      "For dedicated personal limits and higher throughput, connect your own free API key inside Power Mode (bottom of the left sidebar).",
      "Need zero rate limits offline? Switch to any local Ollama model installed on your machine.",
    ],
  },
  {
    eyebrow: "KEY MANAGEMENT",
    title: "Rotating or removing Power Mode API keys",
    points: [
      "Open Power Mode from the bottom of the left sidebar and click Proceed to Power Mode.",
      "To rotate a key, paste the new key into the provider row and click Save—it replaces and re-encrypts the stored value immediately.",
      "To remove a key, click Delete next to that provider. OmniChat reverts cleanly to platform-provided free routes or local Ollama.",
    ],
  },
] as const;

export function GuidePage() {
  const { session } = useAuth();
  const [activeJump, setActiveJump] = useState<string>("#overview");

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Swiss Editorial Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              aria-label="OmniChat Home"
              className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
            >
              <OmniChatLogo subtitle="Guide" />
            </Link>
          </div>

          <nav
            aria-label="Guide sections"
            className="hidden items-center gap-6 md:flex"
          >
            {SECTION_LINKS.map((item) => {
              const isActive = activeJump === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveJump(item.href)}
                  className={`border-b-2 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors duration-150 ${
                    isActive
                      ? "border-[var(--accent-terracotta)] text-[var(--text-primary)]"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle iconOnly className="sm:w-auto sm:px-2.5" />

            <Link
              to="/"
              className={buttonClasses({
                variant: "ghost",
                size: "sm",
                className: "hidden sm:inline-flex",
              })}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>

            <Link
              to={session ? "/chat" : "/register"}
              className={buttonClasses({
                variant: "primary",
                size: "sm",
                brackets: true,
                className: "group",
              })}
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
            </Link>

            {session && <UserAccountMenu />}
          </div>
        </div>

        {/* Mobile Section Jump Strip */}
        <nav
          aria-label="Guide sections mobile"
          className="flex items-center gap-4 overflow-x-auto border-t border-[var(--border-hairline)] px-5 py-2 md:hidden"
        >
          {SECTION_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setActiveJump(item.href)}
              className="whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
        {/* Section 1: What is OmniChat */}
        <section
          id="overview"
          className="scroll-mt-24 border-b border-[var(--border-hairline)] pb-12 lg:pb-14"
        >
          <Badge variant="paper" className="px-3 py-1 tracking-[0.12em]">
            <BookOpen className="h-3 w-3 text-[var(--accent-terracotta)]" />
            Complete Reference Guide
          </Badge>

          <h1 className="mt-5 max-w-3xl font-serif text-4xl leading-[1.06] tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            Every model. One calm workspace.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-[1.65] text-[var(--text-secondary)] sm:text-lg">
            OmniChat brings cloud AI providers and local Ollama models together
            in a single interface. Choose the speed of instant cloud models, run
            open-weight models offline on your own computer, or plug in your own
            free API keys via Power Mode—without switching apps or losing chat
            history.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                01 · ZERO LOCK-IN
              </p>
              <p className="mt-2 font-serif text-xl text-[var(--text-primary)]">
                Cloud + Local Together
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Access Groq, Gemini, OpenRouter, Mistral, NVIDIA NIM, Cohere,
                and local Ollama models inside one dropdown.
              </p>
            </div>

            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                02 · PRIVACY BY DESIGN
              </p>
              <p className="mt-2 font-serif text-xl text-[var(--text-primary)]">
                Direct Local Execution
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Local Ollama chats go straight from your browser to{" "}
                <code className="font-mono text-[var(--text-primary)]">localhost:11434</code>{" "}
                and never silently fall back to cloud APIs.
              </p>
            </div>

            <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                03 · OPTIONAL BYOK
              </p>
              <p className="mt-2 font-serif text-xl text-[var(--text-primary)]">
                AES-GCM Encrypted Keys
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Works out of the box at zero cost, with optional Power Mode for
                personal provider keys and dedicated quotas.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Three Ways to Run Models */}
        <section
          id="modes"
          className="scroll-mt-24 border-b border-[var(--border-hairline)] py-12 lg:py-16"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Execution Modes
            </p>
            <h2 className="mt-2 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
              Three ways to run AI models.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Pick the mode that fits your hardware and privacy preferences. You
              can combine all three inside the same workspace at any time.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Instant AI */}
            <article className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]">
                  <Cloud className="h-4 w-4" />
                </div>
                <Badge variant="success">Zero Setup</Badge>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                MODE 01 · CLOUD-ONLY
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[var(--text-primary)]">
                Instant AI (Cloud-Only)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Ready the moment you sign in. Built-in free cloud models stream
                immediately over HTTPS with zero downloads or local GPU
                requirements—ideal for laptops, tablets, or quick daily work.
              </p>
              <ul className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-secondary)]">
                <li>
                  <strong className="text-[var(--text-primary)]">Best for:</strong>{" "}
                  Immediate access on any browser with no installation.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Reliability:</strong>{" "}
                  Automatic health checks and smart rate-limit fallback keep
                  conversations moving.
                </li>
              </ul>
            </article>

            {/* Local AI */}
            <article className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]">
                  <Cpu className="h-4 w-4" />
                </div>
                <Badge variant="neutral">Offline &amp; Private</Badge>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                MODE 02 · ON-DEVICE
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[var(--text-primary)]">
                Local AI (Ollama)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Your browser discovers and streams directly from your local
                Ollama service at{" "}
                <code className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                  localhost:11434
                </code>
                . Prompts and responses stay on your hardware with zero silent
                cloud fallback.
              </p>
              <ul className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-secondary)]">
                <li>
                  <strong className="text-[var(--text-primary)]">
                    Practical hardware notes:
                  </strong>{" "}
                  8 GB+ RAM recommended for 7B models (such as Llama 3.2 or
                  Qwen); 16 GB+ RAM or a dedicated GPU recommended for 14B
                  models.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Offline ready:</strong>{" "}
                  Works completely offline once your model weights are pulled
                  locally.
                </li>
              </ul>
            </article>
          </div>

          {/* Power Mode Detailed Block */}
          <article
            id="power-mode"
            className="scroll-mt-24 mt-6 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    MODE 03 · POWER MODE · OPTIONAL BYOK
                  </p>
                  <h3 className="font-serif text-2xl text-[var(--text-primary)] sm:text-3xl">
                    Power Mode (Bring Your Own API Keys)
                  </h3>
                </div>
              </div>
              <Badge variant="paper">
                <Lock className="h-3 w-3 text-[var(--accent-sage)]" />
                AES-256-GCM Encrypted
              </Badge>
            </div>

            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              OmniChat works free out of the box without any keys. Connect your
              own free developer key from any supported provider whenever you
              want dedicated personal speed, higher daily rate limits, or extra
              frontier models.
            </p>

            {/* Step-by-step */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)]/60 p-4">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-terracotta)]">
                  STEP 01
                </span>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  Generate a free provider key
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Sign in to any of the six providers below, open their API Keys
                  page, and create a new key.
                </p>
              </div>
              <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)]/60 p-4">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-terracotta)]">
                  STEP 02
                </span>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  Open Power Mode in sidebar
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Inside the workspace, click{" "}
                  <strong className="text-[var(--text-primary)]">Power Mode</strong> at the
                  bottom of the left sidebar and choose{" "}
                  <strong className="text-[var(--text-primary)]">
                    Proceed to Power Mode
                  </strong>
                  .
                </p>
              </div>
              <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)]/60 p-4">
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-terracotta)]">
                  STEP 03
                </span>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  Paste, encrypt &amp; chat
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Paste the key into the matching provider field and click{" "}
                  <strong className="text-[var(--text-primary)]">Save</strong>. Keys are
                  encrypted with AES-GCM on the server and never shown in plain
                  text again.
                </p>
              </div>
            </div>

            {/* Supported BYOK Providers */}
            <div className="mt-6">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                <KeyRound className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                Supported Free-Tier Key Portals
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BYOK_PROVIDERS.map((provider) => (
                  <a
                    key={provider.name}
                    href={provider.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors duration-150 hover:border-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {provider.name}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]" />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {provider.note}
                      </p>
                    </div>
                    <span className="mt-3 font-mono text-[10px] text-[var(--accent-sage)]">
                      {provider.displayUrl}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </article>
        </section>

        {/* Section 3: Workspace Capabilities */}
        <section
          id="workspace"
          className="scroll-mt-24 border-b border-[var(--border-hairline)] py-12 lg:py-16"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Inside the App
            </p>
            <h2 className="mt-2 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
              Built for focused daily work.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Everything sits in a single distraction-free interface so you can
              move seamlessly between writing, coding, research, and side-by-side
              model comparison.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {WORKSPACE_CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              const spanClass =
                idx < 4
                  ? "lg:col-span-3"
                  : idx === 6
                    ? "sm:col-span-2 lg:col-span-2"
                    : "lg:col-span-2";
              return (
                <article
                  key={cap.title}
                  className={`rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 transition-colors duration-150 hover:border-[var(--text-primary)] ${spanClass}`}
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    {cap.eyebrow}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-[var(--text-primary)]">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {cap.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 4: Quick Troubleshooting & Tips */}
        <section id="troubleshooting" className="scroll-mt-24 py-12 lg:py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Troubleshooting &amp; Tips
              </p>
              <h2 className="mt-2 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
                Quick answers when something stalls.
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              <Wrench className="h-3.5 w-3.5 text-[var(--text-primary)]" />
              Self-Serve Fixes
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {TROUBLESHOOTING_ITEMS.map((item) => (
              <article
                key={item.title}
                className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
              >
                <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] pb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  <Terminal className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                  {item.eyebrow}
                </div>
                <h3 className="mt-4 font-serif text-xl leading-[1.15] text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-terracotta)]"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="corner-brackets mt-12 flex flex-col items-start justify-between gap-6 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:flex-row sm:items-center sm:p-9">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                Ready When You Are
              </p>
              <h2 className="mt-1 font-serif text-2xl text-[var(--text-primary)] sm:text-3xl">
                Open OmniChat and start your first thread.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/"
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Back to Home
              </Link>
              <Link
                to={session ? "/chat" : "/register"}
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                  brackets: true,
                  className: "group",
                })}
              >
                {session ? "Open Workspace" : "Get Started Free"}
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

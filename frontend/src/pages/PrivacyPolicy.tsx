import { ArrowLeft, ExternalLink } from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { OmniChatLogo } from "@/components/OmniChatLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClasses } from "@/components/ui/Button";

const CONTACT_NAME = "Sanskar's Org.";
const CONTACT_EMAIL = "baghelsanskarsingh43@gmail.com";
const APP_URL = "https://omnichat-studio.vercel.app";
const GOOGLE_USER_DATA_POLICY_URL =
  "https://developers.google.com/terms/api-services-user-data-policy";
const GOOGLE_PERMISSIONS_URL = "https://myaccount.google.com/permissions";
const GITHUB_APPS_URL = "https://github.com/settings/applications";

const TOC_ITEMS = [
  { id: "scope-overview", num: "01", title: "Scope & Overview" },
  { id: "information-collected", num: "02", title: "Information We Collect" },
  { id: "how-we-use", num: "03", title: "How We Use Information" },
  {
    id: "google-limited-use",
    num: "04",
    title: "Google User Data & Limited Use",
  },
  {
    id: "infrastructure-providers",
    num: "05",
    title: "Infrastructure & AI Providers",
  },
  { id: "security-encryption", num: "06", title: "Security & Key Encryption" },
  { id: "cookies-storage", num: "07", title: "Cookies & Browser Storage" },
  {
    id: "retention-deletion",
    num: "08",
    title: "Retention & Account Deletion",
  },
  { id: "updates-contact", num: "09", title: "Policy Updates & Contact" },
] as const;

const DATA_FOOTPRINT_ROWS = [
  {
    category: "OAuth Identity",
    data: "Email address, display name, avatar URL (openid, email, profile)",
    purpose: "Authentication, session continuity, and profile display",
    retention: "Until account deletion",
  },
  {
    category: "Workspace Content",
    data: "Prompts, model outputs, thread titles, and Arena comparisons",
    purpose: "Rendering and persisting conversation history",
    retention: "Until deleted in-app",
  },
  {
    category: "Power Mode API Keys",
    data: "User-supplied third-party provider keys (encrypted at rest)",
    purpose: "Routing inference requests using your own provider quota",
    retention: "Until removed or overwritten",
  },
  {
    category: "Client Preferences",
    data: "Theme mode (light/dark) and active model selection",
    purpose: "Preserving interface state across reloads",
    retention: "Stored locally in browser",
  },
] as const;

export function PrivacyPolicy() {
  const [activeSection, setActiveSection] = useState<string>(TOC_ITEMS[0].id);

  useEffect(() => {
    const sectionIds = TOC_ITEMS.map((item) => item.id);
    const initialHash = window.location.hash.replace(/^#/, "");
    if (sectionIds.includes(initialHash as (typeof sectionIds)[number])) {
      setActiveSection(initialHash);
    }

    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;

      if (docHeight - scrollBottom <= 24) {
        setActiveSection(sectionIds[sectionIds.length - 1]);
        return;
      }

      const triggerTop = 140;
      let current = sectionIds[0];

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerTop) {
          current = id;
        } else {
          break;
        }
      }

      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const handleScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleTocClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    const target = document.getElementById(sectionId);
    if (!target) return;

    event.preventDefault();
    setActiveSection(sectionId);

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    target.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });

    window.history.replaceState(null, "", `#${sectionId}`);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              aria-label="OmniChat Home"
              className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
            >
              <OmniChatLogo size="sm" />
            </Link>
            <span
              aria-current="page"
              className="truncate font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]"
            >
              / Privacy Policy
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <ThemeToggle iconOnly className="sm:w-auto sm:px-2.5" />

            <Link
              to="/"
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
              })}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to App
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        {/* Editorial Hero Header */}
        <section className="border-b border-[var(--border-hairline)] pb-10">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
            DATA GOVERNANCE &amp; PRIVACY NOTICE · VERSION 1.1
          </p>

          <h1 className="mt-3 font-serif text-4xl leading-[1.05] tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            Privacy Policy
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            This notice explains how OmniChat collects, encrypts, processes, and
            deletes account and workspace data across authentication, chat
            history, and user-selected AI providers, with zero advertising
            tracking or data resale.
          </p>

          {/* 3-Column Metadata Strip */}
          <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Effective Date
              </dt>
              <dd className="mt-1.5 font-mono text-xs text-[var(--text-primary)]">
                December 14, 2026
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Application Domain
              </dt>
              <dd className="mt-1.5 font-mono text-xs text-[var(--text-primary)]">
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
                >
                  {APP_URL}
                </a>
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Data Controller &amp; Contact
              </dt>
              <dd className="mt-1.5 font-mono text-xs text-[var(--text-primary)]">
                {CONTACT_NAME} (
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
                >
                  {CONTACT_EMAIL}
                </a>
                )
              </dd>
            </div>
          </dl>
        </section>

        {/* Two-Column Desktop Layout */}
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[210px_1fr] lg:items-start">
          {/* Sticky Desktop Table of Contents */}
          <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Document Index
            </p>
            <nav aria-label="Privacy policy sections" className="mt-4">
              <ul className="space-y-1 border-l border-[var(--border-hairline)]">
                {TOC_ITEMS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(event) => handleTocClick(event, item.id)}
                        aria-current={isActive ? "location" : undefined}
                        className={`-ml-px flex items-baseline gap-2.5 border-l-2 py-1.5 pl-3 text-xs transition-colors duration-150 ${
                          isActive
                            ? "border-[var(--accent-terracotta)] font-medium text-[var(--text-primary)]"
                            : "border-transparent text-[var(--text-secondary)] hover:border-[var(--bracket-mark)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {item.num}
                        </span>
                        <span className="leading-snug">{item.title}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {/* Right Column: Data Footprint Table + 9 Numbered Legal Sections */}
          <div className="min-w-0 space-y-12">
            {/* At-a-Glance Data Footprint Table */}
            <section aria-labelledby="data-footprint-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Summary Matrix
                  </p>
                  <h2
                    id="data-footprint-heading"
                    className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)]"
                  >
                    At-a-Glance Data Footprint
                  </h2>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  4 Active Data Categories
                </span>
              </div>

              <div className="mt-4 overflow-x-auto rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-rail)]">
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]"
                      >
                        Category
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]"
                      >
                        Data Collected
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]"
                      >
                        Purpose
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]"
                      >
                        Retention
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {DATA_FOOTPRINT_ROWS.map((row) => (
                      <tr
                        key={row.category}
                        className="align-top transition-colors hover:bg-[var(--bg-hover)]/45"
                      >
                        <td className="px-4 py-3.5 font-mono text-[11px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                          {row.category}
                        </td>
                        <td className="px-4 py-3.5 leading-relaxed text-[var(--text-secondary)]">
                          {row.data}
                        </td>
                        <td className="px-4 py-3.5 leading-relaxed text-[var(--text-secondary)]">
                          {row.purpose}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-[var(--text-primary)] whitespace-nowrap">
                          {row.retention}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 01. Scope & Overview */}
            <section
              id="scope-overview"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                01
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                01. Scope &amp; Overview
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>
                  This Privacy Policy applies to OmniChat (
                  <a
                    href={APP_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                  >
                    {APP_URL}
                  </a>
                  ), a multi-model AI workspace operated by {CONTACT_NAME}. It
                  governs all web routes, user accounts, authentication flows,
                  workspace history, and optional API integrations provided by
                  OmniChat.
                </p>
                <p>
                  By creating an account or signing in to OmniChat, you
                  acknowledge the data collection, processing, and security
                  practices described in this policy.
                </p>
              </div>
            </section>

            {/* 02. Information We Collect */}
            <section
              id="information-collected"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                02
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                02. Information We Collect
              </h2>
              <div className="mt-5 space-y-5 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
                    Account &amp; OAuth Profile Information
                  </h3>
                  <p className="mt-2">
                    When you sign in via Google OAuth or GitHub OAuth, OmniChat
                    requests only basic identity scopes (
                    <code className="font-mono text-xs text-[var(--text-primary)]">
                      openid
                    </code>
                    ,{" "}
                    <code className="font-mono text-xs text-[var(--text-primary)]">
                      email
                    </code>
                    , and{" "}
                    <code className="font-mono text-xs text-[var(--text-primary)]">
                      profile
                    </code>
                    ). From your identity provider, we receive your email
                    address, display name, avatar URL, and unique provider
                    account identifier. OmniChat never requests access to Gmail,
                    Google Drive, Google Contacts, or private GitHub
                    repositories.
                  </p>
                </div>

                <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
                    Workspace &amp; Conversation Data
                  </h3>
                  <p className="mt-2">
                    We store the prompts you submit, generated AI model outputs,
                    conversation thread titles, timestamps, Battle Arena
                    side-by-side comparisons, and active model selections so you
                    can resume and manage your workspace across sessions.
                  </p>
                </div>

                <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
                    User-Supplied API Keys (Power Mode)
                  </h3>
                  <p className="mt-2">
                    If you choose to configure your own third-party AI provider
                    API keys inside Power Mode, each key is encrypted prior to
                    database storage and bound strictly to your authenticated
                    user account ID.
                  </p>
                </div>

                <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
                    Operational &amp; Diagnostic Logs
                  </h3>
                  <p className="mt-2">
                    Hosting and API runtime infrastructure temporarily processes
                    standard HTTP request metadata—including IP address, user
                    agent, HTTP status code, and response latency—for rate
                    limiting, abuse prevention, and error diagnostics.
                  </p>
                </div>
              </div>
            </section>

            {/* 03. How We Use Information */}
            <section
              id="how-we-use"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                03
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                03. How We Use Information
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>OmniChat uses collected information solely to:</p>
                <ul className="space-y-2 pl-4">
                  <li className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--text-primary)]" />
                    <span>
                      Authenticate your identity and maintain continuous,
                      protected workspace sessions.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--text-primary)]" />
                    <span>
                      Isolate private workspace records so only your account can
                      view or edit your conversations and saved settings.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--text-primary)]" />
                    <span>
                      Transmit active prompts to the AI model provider you
                      explicitly select and stream responses back to your browser.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--text-primary)]" />
                    <span>
                      Persist conversation threads, projects, Battle Arena
                      comparisons, and interface reliability controls.
                    </span>
                  </li>
                </ul>
                <p className="pt-1 font-medium text-[var(--text-primary)]">
                  OmniChat never sells, rents, or trades user data, and never
                  uses your account or workspace data for targeted advertising.
                </p>
              </div>
            </section>

            {/* 04. Google User Data & Limited Use Disclosure */}
            <section
              id="google-limited-use"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                04
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                04. Google User Data &amp; Limited Use Disclosure
              </h2>

              <div className="mt-4 border-l-2 border-[var(--accent-terracotta)] bg-[var(--bg-surface)] px-5 py-4 text-sm leading-[1.7] text-[var(--text-primary)]">
                OmniChat&apos;s use and transfer to any other app of information
                received from Google APIs adheres to the{" "}
                <a
                  href={GOOGLE_USER_DATA_POLICY_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                >
                  Google API Services User Data Policy
                  <ExternalLink className="h-3 w-3" />
                </a>
                , including the Limited Use requirements.
              </div>

              <p className="mt-4 text-sm leading-[1.7] text-[var(--text-secondary)]">
                Google profile metadata obtained during sign-in (your email
                address, display name, and avatar URL) is used exclusively for
                account authentication and displaying your user profile inside
                OmniChat. It is never transmitted to third-party AI inference
                providers, data brokers, or advertising networks.
              </p>
            </section>

            {/* 05. Infrastructure & AI Model Providers */}
            <section
              id="infrastructure-providers"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                05
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                05. Infrastructure &amp; AI Model Providers
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>
                  OmniChat relies on specialized infrastructure partners strictly
                  as necessary to operate the workspace:
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      Supabase
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Manages OAuth authentication, session tokens, PostgreSQL
                      database records, and private workspace storage.
                    </p>
                  </div>

                  <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      Vercel
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Delivers frontend application hosting and encrypted HTTPS
                      serverless API runtime execution.
                    </p>
                  </div>

                  <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      AI Model Providers
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      User-selected providers (Google Gemini, NVIDIA NIM, Groq,
                      Cohere, OpenRouter) receive only the conversation payload
                      required to generate completions.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 06. Security & Key Encryption */}
            <section
              id="security-encryption"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                06
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                06. Security &amp; Key Encryption
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>
                  All communications between your browser, OmniChat APIs, and
                  upstream infrastructure providers are protected using TLS/HTTPS
                  encryption in transit.
                </p>
                <p>
                  Stored workspace data is enforced by PostgreSQL Row-Level
                  Security (RLS) policies so each database row is isolated to
                  its owning user ID. Optional Power Mode API keys are encrypted
                  at rest using symmetric encryption, decrypted exclusively in
                  server memory during an active inference call, and never
                  returned in plaintext to the browser.
                </p>
              </div>
            </section>

            {/* 07. Cookies & Browser Storage */}
            <section
              id="cookies-storage"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                07
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                07. Cookies &amp; Browser Storage
              </h2>
              <p className="mt-4 text-sm leading-[1.7] text-[var(--text-secondary)]">
                OmniChat uses only strictly functional{" "}
                <code className="font-mono text-xs text-[var(--text-primary)]">
                  localStorage
                </code>{" "}
                entries and essential authentication session tokens to preserve
                your sign-in state, light/dark theme preference, and active model
                selection. OmniChat does not set third-party advertising cookies
                or deploy cross-site tracking pixels.
              </p>
            </section>

            {/* 08. Retention & Account Deletion */}
            <section
              id="retention-deletion"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                08
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                08. Retention &amp; Account Deletion
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>
                  You remain in control of your stored workspace data at all
                  times. Individual conversation threads, projects, uploaded
                  documents, and saved Power Mode API keys can be deleted
                  directly inside OmniChat whenever you choose.
                </p>
                <p>
                  You may revoke OmniChat&apos;s OAuth access directly at any
                  time through{" "}
                  <a
                    href={GOOGLE_PERMISSIONS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                  >
                    Google Account Permissions
                  </a>{" "}
                  or{" "}
                  <a
                    href={GITHUB_APPS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                  >
                    GitHub Authorized OAuth Apps
                  </a>
                  .
                </p>
                <p>
                  To request permanent deletion of your entire account and all
                  associated database records, send an email to{" "}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-mono text-xs text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                  >
                    {CONTACT_EMAIL}
                  </a>{" "}
                  from your registered email address. Verified deletion requests
                  are processed within 7 days.
                </p>
              </div>
            </section>

            {/* 09. Policy Updates & Contact */}
            <section
              id="updates-contact"
              className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-8"
            >
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                09
              </p>
              <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[var(--text-primary)] sm:text-3xl">
                09. Policy Updates &amp; Contact
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-[1.7] text-[var(--text-secondary)]">
                <p>
                  If OmniChat makes material changes to how personal or Google
                  OAuth data is collected or used, we will update the Effective
                  Date at the top of this notice and post the revised policy on
                  this page prior to the changes taking effect.
                </p>
                <p>
                  For privacy inquiries, data export requests, or account
                  deletion support, contact {CONTACT_NAME} directly at{" "}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-mono text-xs text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-4 hover:decoration-[var(--text-primary)]"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* Minimal Border-Top Footer */}
        <footer className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-6 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-muted)] sm:flex-row sm:items-center">
          <span>&copy; 2026 OmniChat · Operated by {CONTACT_NAME}</span>

          <div className="flex flex-wrap items-center gap-4 text-[var(--text-primary)]">
            <Link
              to="/"
              className="underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
            >
              Home
            </Link>
            <Link
              to="/login"
              className="underline decoration-[var(--bracket-mark)] underline-offset-4 transition-colors hover:decoration-[var(--text-primary)]"
            >
              Sign In
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

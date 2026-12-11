import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Cpu,
  ExternalLink,
  HardDrive,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

interface GettingStartedGuideProps {
  hideGuide: boolean;
  onToggleHideGuide: (checked: boolean) => void;
  onContinue?: () => void;
  continueLabel?: string;
}

export function GettingStartedGuide({
  hideGuide,
  onToggleHideGuide,
  onContinue,
  continueLabel = "Continue",
}: GettingStartedGuideProps) {
  return (
    <div className="space-y-6 text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-hairline)] pb-4 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Reference Manual · 01
        </p>
        <h2 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl">
          How OmniChat AI Modes Work
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Choose whether to run AI models on your computer or use cloud AI—both
          appear inside one simple model selector.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Local AI */}
        <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]">
              <Cpu className="h-4 w-4" />
            </div>
            <Badge variant="neutral">Local + Cloud Unlocked</Badge>
          </div>

          <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[var(--text-primary)]">
            Local AI (Ollama + Cloud)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Runs open-weight models directly on your machine via Ollama while
            keeping cloud models accessible in the same dropdown.
          </p>

          <dl className="mt-4 space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Hardware
                </dt>
                <dd className="mt-0.5">
                  8 GB+ RAM recommended (16 GB+ or GPU for larger 7B–14B models)
                  and Ollama installed locally.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Offline Capability
                </dt>
                <dd className="mt-0.5">
                  Works completely offline once your Ollama model weights are
                  downloaded.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Privacy
                </dt>
                <dd className="mt-0.5">
                  Your browser connects directly to{" "}
                  <code className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                    localhost:11434
                  </code>{" "}
                  and never falls back to the cloud without telling you.
                </dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Instant AI */}
        <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
              <Cloud className="h-4 w-4" />
            </div>
            <Badge variant="success">Recommended for Beginners</Badge>
          </div>

          <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[var(--text-primary)]">
            Instant AI (Cloud-Only)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Ready in seconds with zero downloads. Stream responses from free
            cloud models or your own AES-GCM encrypted API keys.
          </p>

          <dl className="mt-4 space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Hardware
                </dt>
                <dd className="mt-0.5">
                  Works on any device, browser, Chromebook, or low-RAM laptop—no
                  local GPU required.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Availability
                </dt>
                <dd className="mt-0.5">
                  Requires internet access. Automatic health checks and smart
                  rate-limit recovery keep chats reliable.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                  Privacy &amp; Security
                </dt>
                <dd className="mt-0.5">
                  Messages travel over secure HTTPS. Personal keys added in
                  Power Mode are encrypted before storage and never shown in
                  plain text.
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>

      {/* Power Mode (Optional) — Step-by-Step Guide */}
      <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-xl leading-[1.1] text-[var(--text-primary)]">
                Power Mode (Optional) &mdash; Step-by-Step Guide
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Already works out of the box—add your own free key only if you
                want higher limits or extra models.
              </p>
            </div>
          </div>
          <Badge variant="paper">Optional Upgrade</Badge>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs text-[var(--text-secondary)]">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              01
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">Pick a free AI provider:</strong>{" "}
              create a free account at{" "}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                Groq (console.groq.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                Google AI Studio (aistudio.google.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                OpenRouter (openrouter.ai/keys)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://console.mistral.ai/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                Mistral AI (console.mistral.ai)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://build.nvidia.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                NVIDIA NIM (build.nvidia.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              , or{" "}
              <a
                href="https://dashboard.cohere.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 hover:decoration-[var(--text-primary)]"
              >
                Cohere (dashboard.cohere.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              .
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              02
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">
                Create &amp; copy an API key:
              </strong>{" "}
              click &ldquo;Create API Key&rdquo; in your chosen dashboard and
              copy the generated key.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              03
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">
                Open Power Mode in OmniChat:
              </strong>{" "}
              click <strong className="text-[var(--text-primary)]">Power Mode</strong> at
              the bottom of the left sidebar, then click{" "}
              <strong className="text-[var(--text-primary)]">Proceed to Power Mode</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              04
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">Paste &amp; Save:</strong>{" "}
              paste your key into the matching provider box and click{" "}
              <strong className="text-[var(--text-primary)]">Save</strong>. Your key is
              encrypted with AES-256-GCM on the server.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] font-semibold text-[var(--text-primary)]">
              05
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">Start chatting:</strong> your
              newly unlocked models and higher limits work automatically inside
              the same model selector.
            </span>
          </li>
        </ol>
      </div>

      <div className="flex flex-col gap-4 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-secondary)] select-none">
          <input
            type="checkbox"
            checked={hideGuide}
            onChange={(e) => onToggleHideGuide(e.target.checked)}
            className="h-4 w-4 rounded-[2px] border-[var(--border-hairline)] accent-[var(--btn-primary-bg)]"
          />
          <span>Don&apos;t show this guide again</span>
        </label>

        {onContinue && (
          <Button variant="primary" size="lg" brackets onClick={onContinue}>
            {continueLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

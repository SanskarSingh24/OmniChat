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
    <div className="space-y-6 text-[#111110]">
      <div className="border-b border-[#DAD6CC] pb-4 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A847A]">
          Reference Manual · 01
        </p>
        <h2 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110] sm:text-4xl">
          How OmniChat AI Modes Work
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#5C5A54]">
          Choose whether to run AI models on your computer or use cloud AI—both
          appear inside one simple model selector.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Local AI */}
        <div className="rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#DAD6CC] pb-3.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] text-[#111110]">
              <Cpu className="h-4 w-4" />
            </div>
            <Badge variant="neutral">Local + Cloud Unlocked</Badge>
          </div>

          <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[#111110]">
            Local AI (Ollama + Cloud)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5C5A54]">
            Runs open-weight models directly on your machine via Ollama while
            keeping cloud models accessible in the same dropdown.
          </p>

          <dl className="mt-4 space-y-3 text-xs text-[#5C5A54]">
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#111110]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
                  Hardware
                </dt>
                <dd className="mt-0.5">
                  8 GB+ RAM recommended (16 GB+ or GPU for larger 7B–14B models)
                  and Ollama installed locally.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#111110]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
                  Offline Capability
                </dt>
                <dd className="mt-0.5">
                  Works completely offline once your Ollama model weights are
                  downloaded.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
                  Privacy
                </dt>
                <dd className="mt-0.5">
                  Your browser connects directly to{" "}
                  <code className="rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] px-1 py-0.5 font-mono text-[11px] text-[#111110]">
                    localhost:11434
                  </code>{" "}
                  and never falls back to the cloud without telling you.
                </dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Instant AI */}
        <div className="corner-brackets rounded-[2px] border border-[#111110] bg-[#EFECE5] p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#DAD6CC] pb-3.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#111110] bg-[#111110] text-[#FAF9F5]">
              <Cloud className="h-4 w-4" />
            </div>
            <Badge variant="success">Recommended for Beginners</Badge>
          </div>

          <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[#111110]">
            Instant AI (Cloud-Only)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5C5A54]">
            Ready in seconds with zero downloads. Stream responses from free
            cloud models or your own AES-GCM encrypted API keys.
          </p>

          <dl className="mt-4 space-y-3 text-xs text-[#5C5A54]">
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#111110]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
                  Hardware
                </dt>
                <dd className="mt-0.5">
                  Works on any device, browser, Chromebook, or low-RAM laptop—no
                  local GPU required.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
                  Availability
                </dt>
                <dd className="mt-0.5">
                  Requires internet access. Automatic health checks and smart
                  rate-limit recovery keep chats reliable.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2D5A43]" />
              <div>
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#111110]">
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
      <div className="rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DAD6CC] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#111110] bg-[#111110] text-[#FAF9F5]">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-xl leading-[1.1] text-[#111110]">
                Power Mode (Optional) &mdash; Step-by-Step Guide
              </h3>
              <p className="text-xs text-[#5C5A54]">
                Already works out of the box—add your own free key only if you
                want higher limits or extra models.
              </p>
            </div>
          </div>
          <Badge variant="paper">Optional Upgrade</Badge>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs text-[#5C5A54]">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] font-mono text-[10px] font-semibold text-[#111110]">
              01
            </span>
            <span>
              <strong className="text-[#111110]">Pick a free AI provider:</strong>{" "}
              create a free account at{" "}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                Groq (console.groq.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                Google AI Studio (aistudio.google.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                OpenRouter (openrouter.ai/keys)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://console.mistral.ai/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                Mistral AI (console.mistral.ai)
                <ExternalLink className="h-3 w-3" />
              </a>
              ,{" "}
              <a
                href="https://build.nvidia.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                NVIDIA NIM (build.nvidia.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              , or{" "}
              <a
                href="https://dashboard.cohere.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#111110] underline decoration-[#B8B3A8] underline-offset-2 hover:decoration-[#111110]"
              >
                Cohere (dashboard.cohere.com)
                <ExternalLink className="h-3 w-3" />
              </a>
              .
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] font-mono text-[10px] font-semibold text-[#111110]">
              02
            </span>
            <span>
              <strong className="text-[#111110]">
                Create &amp; copy an API key:
              </strong>{" "}
              click &ldquo;Create API Key&rdquo; in your chosen dashboard and
              copy the generated key.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] font-mono text-[10px] font-semibold text-[#111110]">
              03
            </span>
            <span>
              <strong className="text-[#111110]">
                Open Power Mode in OmniChat:
              </strong>{" "}
              click <strong className="text-[#111110]">Power Mode</strong> at
              the bottom of the left sidebar, then click{" "}
              <strong className="text-[#111110]">Proceed to Power Mode</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] font-mono text-[10px] font-semibold text-[#111110]">
              04
            </span>
            <span>
              <strong className="text-[#111110]">Paste &amp; Save:</strong>{" "}
              paste your key into the matching provider box and click{" "}
              <strong className="text-[#111110]">Save</strong>. Your key is
              encrypted with AES-256-GCM on the server.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] font-mono text-[10px] font-semibold text-[#111110]">
              05
            </span>
            <span>
              <strong className="text-[#111110]">Start chatting:</strong> your
              newly unlocked models and higher limits work automatically inside
              the same model selector.
            </span>
          </li>
        </ol>
      </div>

      <div className="flex flex-col gap-4 border-t border-[#DAD6CC] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#5C5A54] select-none">
          <input
            type="checkbox"
            checked={hideGuide}
            onChange={(e) => onToggleHideGuide(e.target.checked)}
            className="h-4 w-4 rounded-[2px] border-[#DAD6CC] accent-[#111110]"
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

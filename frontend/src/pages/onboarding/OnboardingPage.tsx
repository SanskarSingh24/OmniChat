import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Cloud,
  Cpu,
  HardDriveDownload,
  Loader2,
  Lock,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/Badge";
import { OmniChatLogo } from "@/components/OmniChatLogo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { GettingStartedGuide } from "@/pages/onboarding/GettingStartedGuide";
import { updateMyPreferences } from "@/services/userService";
import type { AiMode, PrivacyMode } from "@/types/user";

type OnboardingStep = 1 | 2 | 3;

export function OnboardingPage() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<OnboardingStep>(
    profile?.hide_getting_started_guide ? 2 : 1,
  );
  const [selectedMode, setSelectedMode] = useState<AiMode>(
    profile?.selected_mode ?? "instant",
  );
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>(
    profile?.privacy_mode ?? "synced",
  );
  const [hideGuide, setHideGuide] = useState<boolean>(
    profile?.hide_getting_started_guide ?? false,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    if (profile.selected_mode) {
      setSelectedMode(profile.selected_mode);
    }
    setPrivacyMode(profile.privacy_mode);
    setHideGuide(profile.hide_getting_started_guide);
    if (profile.hide_getting_started_guide && step === 1) {
      setStep(2);
    }
  }, [profile]);

  const handleFinish = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await updateMyPreferences({
        selected_mode: selectedMode,
        privacy_mode: privacyMode,
        hide_getting_started_guide: hideGuide,
        onboarding_completed: true,
      });
      await refreshProfile();
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save onboarding preferences.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)] sm:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex flex-col items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row">
          <OmniChatLogo subtitle="Setup" />

          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em]">
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                className={`rounded-[2px] border px-2.5 py-1 transition-colors duration-150 ${
                  step === num
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                    : step > num
                      ? "border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 text-[var(--accent-sage)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                }`}
              >
                0{num} / Step {num}
              </span>
            ))}
            <ThemeToggle iconOnly />
          </div>
        </div>

        {/* Main Architectural Container */}
        <div className="mt-8 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3.5 text-xs text-[var(--accent-error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <GettingStartedGuide
              hideGuide={hideGuide}
              onToggleHideGuide={setHideGuide}
              onContinue={() => setStep(2)}
              continueLabel="Choose My AI Mode"
            />
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Step 02 · Execution Mode
                  </p>
                  <h2 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
                    Select Your Starting Mode
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Both options open the same chat workspace—you can switch
                    anytime in Settings.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setStep(1)}
                  className="self-start shrink-0"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  View Guide
                </Button>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {/* Instant AI */}
                <button
                  type="button"
                  onClick={() => setSelectedMode("instant")}
                  className={`corner-brackets rounded-[2px] border p-6 text-left transition-colors duration-150 ${
                    selectedMode === "instant"
                      ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-secondary)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border ${
                        selectedMode === "instant"
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]"
                      }`}
                    >
                      <Cloud className="h-4 w-4" />
                    </div>
                    <Badge variant="success">Recommended for Beginners</Badge>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[var(--text-primary)]">
                    Instant AI (Cloud-Only)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Start chatting right away with cloud AI—no downloads or
                    local setup needed.
                  </p>
                  {selectedMode === "instant" && (
                    <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                      Selected
                    </span>
                  )}
                </button>

                {/* Local AI */}
                <button
                  type="button"
                  onClick={() => setSelectedMode("local")}
                  className={`corner-brackets rounded-[2px] border p-6 text-left transition-colors duration-150 ${
                    selectedMode === "local"
                      ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-secondary)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border ${
                        selectedMode === "local"
                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]"
                      }`}
                    >
                      <Cpu className="h-4 w-4" />
                    </div>
                    <Badge variant="neutral">Local + Cloud</Badge>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl leading-[1.1] text-[var(--text-primary)]">
                    Local AI (Ollama + Cloud)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Use models installed on your computer with Ollama alongside
                    cloud models in the same menu.
                  </p>
                  {selectedMode === "local" && (
                    <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                      Selected
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Guide
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  brackets
                  onClick={() => setStep(3)}
                >
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="border-b border-[var(--border-hairline)] pb-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Step 03 · Privacy Preference
                </p>
                <h2 className="mt-1 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)]">
                  Privacy &amp; Sync Preference
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Choose whether chats save to your account or stay only in your
                  open browser tab. Local Ollama never switches to the cloud
                  silently.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPrivacyMode("synced")}
                  className={`corner-brackets rounded-[2px] border p-5 text-left transition-colors duration-150 ${
                    privacyMode === "synced"
                      ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-secondary)]"
                  }`}
                >
                  <div
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border ${
                      privacyMode === "synced"
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]"
                    }`}
                  >
                    <HardDriveDownload className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 font-serif text-xl text-[var(--text-primary)]">
                    Synced Workspace
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Save your conversations, folders, and uploaded documents
                    privately to your account across devices.
                  </p>
                  {privacyMode === "synced" && (
                    <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                      Selected
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPrivacyMode("local_only")}
                  className={`corner-brackets rounded-[2px] border p-5 text-left transition-colors duration-150 ${
                    privacyMode === "local_only"
                      ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-secondary)]"
                  }`}
                >
                  <div
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border ${
                      privacyMode === "local_only"
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-rail)] text-[var(--text-primary)]"
                    }`}
                  >
                    <Lock className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 font-serif text-xl text-[var(--text-primary)]">
                    Local-Only Mode
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Keep conversations only inside your open browser tab without
                    saving chat history online.
                  </p>
                  {privacyMode === "local_only" && (
                    <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                      <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                      Selected
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
                <Button
                  variant="secondary"
                  onClick={() => setStep(2)}
                  disabled={submitting}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  brackets
                  onClick={() => void handleFinish()}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving Setup...
                    </>
                  ) : (
                    <>
                      Finish Setup
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

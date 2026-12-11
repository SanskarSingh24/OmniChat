import {
  AlertCircle,
  BookOpen,
  Check,
  Cloud,
  Cpu,
  HardDriveDownload,
  Loader2,
  Lock,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/contexts/AuthContext";
import { updateMyPreferences, updateMyProfile } from "@/services/userService";
import type { AiMode, PrivacyMode } from "@/types/user";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenGuide: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  onOpenGuide,
}: SettingsModalProps) {
  const { profile, refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [selectedMode, setSelectedMode] = useState<AiMode>(
    profile?.selected_mode ?? "instant",
  );
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>(
    profile?.privacy_mode ?? "synced",
  );
  const [hideGuide, setHideGuide] = useState<boolean>(
    profile?.hide_getting_started_guide ?? false,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && profile) {
      setDisplayName(profile.display_name ?? "");
      setSelectedMode(profile.selected_mode ?? "instant");
      setPrivacyMode(profile.privacy_mode);
      setHideGuide(profile.hide_getting_started_guide);
      setError(null);
    }
  }, [isOpen, profile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      const trimmedName = displayName.trim();
      const tasks: Promise<unknown>[] = [];

      if (trimmedName !== (profile?.display_name ?? "")) {
        tasks.push(
          updateMyProfile({ display_name: trimmedName || null }),
        );
      }

      tasks.push(
        updateMyPreferences({
          selected_mode: selectedMode,
          privacy_mode: privacyMode,
          hide_getting_started_guide: hideGuide,
        }),
      );

      await Promise.all(tasks);
      await refreshProfile();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Workspace Settings"
      title="Workspace Settings"
      subtitle="Profile, AI mode & privacy preferences"
      maxWidthClass="max-w-xl"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[2px] border border-[var(--accent-error)]/40 bg-[var(--accent-error)]/10 p-3 text-xs text-[var(--accent-error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
        {/* Profile */}
        <div>
          <Label htmlFor="settings-display-name">Display Name</Label>
          <Input
            id="settings-display-name"
            type="text"
            maxLength={100}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            className="mt-1.5 py-2"
          />
        </div>

        {/* AI Mode */}
        <div>
          <Label>AI Mode</Label>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedMode("instant")}
              className={`corner-brackets rounded-[2px] border p-3.5 text-left transition-colors duration-150 ${
                selectedMode === "instant"
                  ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <Cloud className="h-4 w-4 text-[var(--text-primary)]" />
                {selectedMode === "instant" && (
                  <Check className="h-4 w-4 text-[var(--accent-sage)]" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                Instant AI (Cloud Only)
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Cloud models only; hides local Ollama discovery.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode("local")}
              className={`corner-brackets rounded-[2px] border p-3.5 text-left transition-colors duration-150 ${
                selectedMode === "local"
                  ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <Cpu className="h-4 w-4 text-[var(--text-primary)]" />
                {selectedMode === "local" && (
                  <Check className="h-4 w-4 text-[var(--accent-sage)]" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                Local AI (Ollama + Cloud)
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Unlocks local Ollama and cloud models in one selector.
              </p>
            </button>
          </div>
        </div>

        {/* Privacy Mode */}
        <div>
          <Label>Privacy Mode</Label>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPrivacyMode("synced")}
              className={`corner-brackets rounded-[2px] border p-3.5 text-left transition-colors duration-150 ${
                privacyMode === "synced"
                  ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <HardDriveDownload className="h-4 w-4 text-[var(--text-primary)]" />
                {privacyMode === "synced" && (
                  <Check className="h-4 w-4 text-[var(--accent-sage)]" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                Synced Workspace
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Save conversations and folders privately to your account across
                devices.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPrivacyMode("local_only")}
              className={`corner-brackets rounded-[2px] border p-3.5 text-left transition-colors duration-150 ${
                privacyMode === "local_only"
                  ? "border-[var(--text-primary)] bg-[var(--bg-rail)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <Lock className="h-4 w-4 text-[var(--text-primary)]" />
                {privacyMode === "local_only" && (
                  <Check className="h-4 w-4 text-[var(--accent-sage)]" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                Local-Only Privacy
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Keeps conversations only in your browser tab without saving
                history online.
              </p>
            </button>
          </div>
        </div>

        {/* Getting Started Guide */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] p-3.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)] select-none">
            <input
              type="checkbox"
              checked={hideGuide}
              onChange={(e) => setHideGuide(e.target.checked)}
              className="h-4 w-4 rounded-[2px] border-[var(--border-hairline)] accent-[var(--btn-primary-bg)]"
            />
            <span>Hide Getting Started Guide</span>
          </label>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onClose();
              onOpenGuide();
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Reopen Guide
          </Button>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" brackets disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Settings
          </Button>
        </div>
      </form>
    </Modal>
  );
}

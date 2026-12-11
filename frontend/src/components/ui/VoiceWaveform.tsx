import React from "react";

interface VoiceWaveformProps {
  active: boolean;
}

/**
 * Compact 4-bar terracotta (#B84A32) equalizer synced strictly to isListening boolean.
 * Renders zero audio streams on its own.
 */
export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({ active }) => {
  if (!active) return null;

  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[2px] border border-[var(--accent-terracotta)] animate-voice-ring"
      />
      <span
        aria-hidden="true"
        className="inline-flex h-3.5 items-end gap-[2px]"
      >
        <span
          className="h-2.5 w-[2px] rounded-[1px] bg-[var(--accent-terracotta)] animate-voice-bar"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="h-3.5 w-[2px] rounded-[1px] bg-[var(--accent-terracotta)] animate-voice-bar"
          style={{ animationDelay: "140ms" }}
        />
        <span
          className="h-2 w-[2px] rounded-[1px] bg-[var(--accent-terracotta)] animate-voice-bar"
          style={{ animationDelay: "280ms" }}
        />
        <span
          className="h-3 w-[2px] rounded-[1px] bg-[var(--accent-terracotta)] animate-voice-bar"
          style={{ animationDelay: "420ms" }}
        />
      </span>
    </>
  );
};

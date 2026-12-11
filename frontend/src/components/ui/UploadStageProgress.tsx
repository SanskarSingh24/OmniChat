import React from "react";
import type { UploadStage } from "@/services/documentService";

interface UploadStageProgressProps {
  stage: UploadStage | "ready";
  compact?: boolean;
}

const STAGE_PROGRESS_MAP: Record<UploadStage | "ready", number> = {
  uploading: 0.35,
  registering: 0.68,
  processing: 0.9,
  ready: 1,
};

/**
 * Deterministic stage-driven GPU-composited progress bar (scaleX only).
 * Driven strictly by real UploadStage values from useDocumentUpload.
 */
export const UploadStageProgress: React.FC<UploadStageProgressProps> = ({
  stage,
  compact = false,
}) => {
  const ratio = STAGE_PROGRESS_MAP[stage];
  const isReady = stage === "ready";

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[1px] bg-[var(--border-hairline)] ${
        compact ? "h-[2px]" : "h-1"
      }`}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full w-full origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isReady ? "bg-[var(--accent-sage)]" : "bg-[var(--text-primary)]"
        }`}
        style={{ transform: `scaleX(${ratio})` }}
      />
      {!isReady && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-[var(--bg-surface)]/45 animate-indeterminate-sweep"
        />
      )}
    </div>
  );
};

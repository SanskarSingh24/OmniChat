import { useEffect, useState } from "react";

/**
 * Smooth editorial count-up animation using requestAnimationFrame.
 * Respects prefers-reduced-motion and triggers cleanly on target change.
 */
export function useCountUp(target: number, durationMs = 600): number {
  const [value, setValue] = useState<number>(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return target;
    }
    return 0;
  });

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof requestAnimationFrame === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const startedAt = performance.now();
    const startVal = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out matching --ease-editorial feel
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(startVal + (target - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}

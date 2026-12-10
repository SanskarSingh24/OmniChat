interface BrandMarkProps {
  subtitle?: string;
  size?: "sm" | "md";
}

/**
 * Minimalist solid-black geometric prism mark paired with Instrument Serif `OmniChat`.
 */
export function BrandMark({ subtitle, size = "md" }: BrandMarkProps) {
  const iconDims = size === "sm" ? "h-5 w-5" : "h-6 w-6";
  const textSize = size === "sm" ? "text-[21px]" : "text-[25px]";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${iconDims} shrink-0 text-[#111110]`}
      >
        <polygon points="12,1.5 22.5,12 12,22.5 1.5,12" fill="currentColor" />
        <polyline
          points="12,1.5 12,22.5"
          stroke="#FAF9F5"
          strokeWidth="1"
          opacity="0.75"
        />
        <polyline
          points="1.5,12 12,12 22.5,12"
          stroke="#FAF9F5"
          strokeWidth="1"
          opacity="0.75"
        />
      </svg>
      <span
        className={`font-serif ${textSize} leading-none tracking-[-0.02em] text-[#111110]`}
      >
        OmniChat
      </span>
      {subtitle && (
        <span className="border-l border-[#DAD6CC] pl-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#5C5A54]">
          {subtitle}
        </span>
      )}
    </span>
  );
}

interface OmniChatLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<OmniChatLogoProps["size"]>,
  { icon: string; wordmark: string; gap: string; subtitle: string }
> = {
  sm: {
    icon: "w-5 h-5",
    wordmark: "text-xl",
    gap: "gap-2",
    subtitle: "text-[10px]",
  },
  md: {
    icon: "w-6 h-6",
    wordmark: "text-2xl",
    gap: "gap-2.5",
    subtitle: "text-[11px]",
  },
  lg: {
    icon: "w-8 h-8",
    wordmark: "text-3xl",
    gap: "gap-3",
    subtitle: "text-xs",
  },
};

export function OmniChatLogo({
  size = "md",
  showWordmark = true,
  subtitle,
  className = "",
}: OmniChatLogoProps) {
  const styles = SIZE_CLASSES[size];

  return (
    <span
      className={`inline-flex items-center ${styles.gap} select-none ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${styles.icon} shrink-0`}
      >
        {/* Top-Left & Bottom-Right: Light/Paper in Light Mode, Dark Surface in Dark Mode */}
        <path
          d="M20 2.5 L20 20 L2.5 20 Z"
          className="fill-[#FAF9F5] dark:fill-[#191816] transition-colors duration-150"
        />
        <path
          d="M20 20 L37.5 20 L20 37.5 Z"
          className="fill-[#FAF9F5] dark:fill-[#191816] transition-colors duration-150"
        />

        {/* Top-Right & Bottom-Left: Ink Black in Light Mode, Off-White in Dark Mode, with subtle bevel facets */}
        <path
          d="M20 2.5 L37.5 20 L20 20 Z"
          className="fill-[#111110] dark:fill-[#F5F3EE] transition-colors duration-150"
        />
        <path
          d="M20 2.5 L28.75 11.25 L20 20 Z"
          className="fill-[#2A2926] dark:fill-[#DDD8CE] transition-colors duration-150"
        />

        <path
          d="M2.5 20 L20 20 L20 37.5 Z"
          className="fill-[#111110] dark:fill-[#F5F3EE] transition-colors duration-150"
        />
        <path
          d="M20 20 L20 37.5 L11.25 28.75 Z"
          className="fill-[#242320] dark:fill-[#D2CDC2] transition-colors duration-150"
        />

        {/* Crisp Architectural Outer Frame */}
        <polygon
          points="20,2.5 37.5,20 20,37.5 2.5,20"
          fill="none"
          strokeWidth="1.8"
          strokeLinejoin="miter"
          className="stroke-[#111110] dark:stroke-[#F5F3EE] transition-colors duration-150"
        />
      </svg>

      {showWordmark && (
        <span
          className={`font-['Instrument_Serif',serif] font-normal tracking-[-0.02em] leading-none text-[#111110] dark:text-[#F5F3EE] ${styles.wordmark}`}
        >
          OmniChat
        </span>
      )}

      {subtitle && (
        <span
          className={`border-l border-[var(--border-hairline)] pl-2.5 font-mono uppercase tracking-[0.08em] text-[var(--text-secondary)] ${styles.subtitle}`}
        >
          {subtitle}
        </span>
      )}
    </span>
  );
}

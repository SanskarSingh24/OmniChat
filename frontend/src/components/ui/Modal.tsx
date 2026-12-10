import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  ariaLabel,
  title,
  subtitle,
  maxWidthClass = "max-w-2xl",
  headerAction,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`relative max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-6 sm:p-7 text-[#111110]`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${ariaLabel}`}
          className="absolute right-4 top-4 rounded-[2px] border border-transparent p-1.5 text-[#5C5A54] transition-colors duration-150 hover:border-[#DAD6CC] hover:bg-[#EFECE5] hover:text-[#111110]"
        >
          <X className="h-4 w-4" />
        </button>

        {(title || subtitle || headerAction) && (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[#DAD6CC] pb-4 pr-8">
            <div>
              {title && (
                <h2 className="font-serif text-2xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[#5C5A54]">
                  {subtitle}
                </p>
              )}
            </div>
            {headerAction}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}

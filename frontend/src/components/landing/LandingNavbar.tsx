import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { UserAccountMenu } from "@/components/common/UserAccountMenu";
import { BrandMark } from "@/components/ui/BrandMark";
import { buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#privacy", label: "Privacy & Free Access" },
] as const;

export function LandingNavbar() {
  const { session } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DAD6CC] bg-[#F5F3EE]/95">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-6 sm:px-10 lg:px-12">
        {/* Left: OmniChat Logo */}
        <Link
          to="/"
          aria-label="OmniChat Home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
        >
          <BrandMark />
        </Link>

        {/* Center: Simple Section Links */}
        <nav
          aria-label="Homepage sections"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5A54] transition-colors duration-150 hover:text-[#111110] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Open Workspace + User Profile / Login */}
        <div className="hidden items-center gap-2.5 md:flex">
          {session ? (
            <>
              <Link
                to="/chat"
                className={buttonClasses({
                  variant: "primary",
                  size: "sm",
                  brackets: true,
                  className: "group",
                })}
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
              </Link>
              <UserAccountMenu />
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonClasses({ variant: "ghost", size: "sm" })}
              >
                Sign In
              </Link>
              <Link
                to="/chat"
                className={buttonClasses({
                  variant: "primary",
                  size: "sm",
                  brackets: true,
                  className: "group",
                })}
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/chat"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Workspace
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] text-[#111110] transition-colors hover:bg-[#E6E1D6]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="animate-toast-in border-t border-[#DAD6CC] bg-[#FAF9F5] px-4 py-4 md:hidden">
          <nav aria-label="Mobile sections" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-[2px] px-2.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5A54] transition-colors hover:bg-[#E6E1D6] hover:text-[#111110]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DAD6CC] pt-3">
            {session ? (
              <>
                <Link
                  to="/chat"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "flex-1",
                  })}
                >
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <UserAccountMenu />
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "sm",
                    className: "flex-1",
                  })}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "flex-1",
                  })}
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

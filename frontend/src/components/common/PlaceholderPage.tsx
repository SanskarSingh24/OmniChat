import { ArrowLeft, Construction } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";

interface PlaceholderPageProps {
  title: string;
  milestone: string;
  description: string;
}

export function PlaceholderPage({
  title,
  milestone,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F3EE] px-4 text-[#111110]">
      <div className="corner-brackets w-full max-w-md rounded-[2px] border border-[#DAD6CC] bg-[#FAF9F5] p-8 text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#DAD6CC] bg-[#EFECE5] text-[#111110]">
          <Construction className="h-5 w-5" />
        </div>
        <div className="mt-4">
          <Badge variant="neutral">{milestone}</Badge>
        </div>
        <h1 className="mt-3 font-serif text-3xl leading-[1.08] tracking-[-0.02em] text-[#111110]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5C5A54]">
          {description}
        </p>
        <Link
          to="/"
          className={buttonClasses({
            variant: "secondary",
            className: "mt-6",
          })}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

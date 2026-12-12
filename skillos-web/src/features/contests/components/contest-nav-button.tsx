"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

interface ContestNavButtonProps {
  href: string;
  className?: string;
  children: ReactNode;
  loadingText?: string;
}

/**
 * Link button that immediately displays a spinner while Next.js navigates.
 */
export function ContestNavButton({
  href,
  className = "",
  children,
  loadingText,
}: ContestNavButtonProps) {
  const [isPending, setIsPending] = useState(false);

  return (
    <Link
      href={href}
      onClick={() => setIsPending(true)}
      aria-busy={isPending}
      className={`${className} ${isPending ? "pointer-events-none gap-2 opacity-80" : ""}`}
    >
      {isPending && (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      )}
      {isPending && loadingText ? loadingText : children}
    </Link>
  );
}

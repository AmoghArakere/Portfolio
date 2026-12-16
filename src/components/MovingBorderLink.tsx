"use client";

import Link from "next/link";
import { track } from "@/lib/analytics";

type MovingBorderLinkProps = {
  href: string;
  children: React.ReactNode;
  eventName?: string;
  eventProps?: Record<string, string | number | boolean>;
};

export default function MovingBorderLink({
  href,
  children,
  eventName,
  eventProps,
}: MovingBorderLinkProps) {
  return (
    <Link
      href={href}
      onClick={() => {
        if (eventName) track(eventName, eventProps);
      }}
      className="group relative inline-flex overflow-hidden rounded-full p-[1px] !no-underline hover:!no-underline"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-[-140%] animate-[spin_2.8s_linear_infinite] bg-[conic-gradient(from_0deg,color-mix(in_oklab,var(--accent-indigo)_15%,transparent),color-mix(in_oklab,var(--accent-indigo)_80%,transparent),color-mix(in_oklab,var(--accent-indigo)_15%,transparent),color-mix(in_oklab,var(--accent-indigo)_80%,transparent),color-mix(in_oklab,var(--accent-indigo)_15%,transparent))]"
      />
      <span className="relative inline-flex items-center rounded-full bg-[var(--surface)]/90 px-4 py-2 text-xs font-semibold text-[var(--text)] transition-colors group-hover:bg-[var(--nav-pill)]">
        {children}
      </span>
    </Link>
  );
}

"use client";

import { track } from "@/lib/analytics";

type TrackedExternalLinkProps = {
  href: string;
  className?: string;
  children: React.ReactNode;
  eventName: string;
  eventProps?: Record<string, string | number | boolean>;
};

export default function TrackedExternalLink({
  href,
  className,
  children,
  eventName,
  eventProps,
}: TrackedExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={className}
      onClick={() => track(eventName, eventProps)}
    >
      {children}
    </a>
  );
}

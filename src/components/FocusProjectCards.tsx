"use client";

import { useState } from "react";
import Link from "next/link";
import type { Project } from "@/data/projects";
import { track } from "@/lib/analytics";

const GRADIENTS = [
  "bg-gradient-to-br from-indigo-500/30 via-indigo-800/10 to-black",
  "bg-gradient-to-br from-indigo-400/20 via-black to-indigo-950/35",
  "bg-gradient-to-br from-violet-500/25 via-violet-900/10 to-black",
  "bg-gradient-to-br from-blue-500/20 via-black to-blue-950/30",
];

type Props = { projects: Project[] };

export default function FocusProjectCards({ projects }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="grid min-w-0 gap-3 sm:gap-4 md:grid-cols-2">
      {projects.map((project, index) => (
        <Link
          key={project.slug}
          href={`/projects/${project.slug}`}
          onClick={() => track("project_open", { slug: project.slug })}
          onMouseEnter={() => setHovered(index)}
          onMouseLeave={() => setHovered(null)}
          className={[
            "min-w-0 overflow-hidden rounded-2xl bg-[var(--surface)]/45 !no-underline hover:!no-underline",
            "transition-all duration-300 ease-out",
            hovered !== null && hovered !== index
              ? "md:scale-[0.98] md:opacity-50 md:blur-[2px]"
              : hovered === index
                ? "md:scale-[1.02] md:brightness-110"
                : "opacity-100",
          ].join(" ")}
        >
          <div className={`h-32 sm:h-40 ${GRADIENTS[index % GRADIENTS.length]}`} />
          <div className="space-y-2 p-3.5 sm:space-y-2.5 sm:p-4">
            <h3 className="text-lg font-semibold lowercase sm:text-xl">{project.name}</h3>
            <p className="line-clamp-2 text-sm text-[var(--muted)]">{project.description}</p>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="shrink-0 text-xs font-semibold text-indigo-300">View Project</span>
              <div className="flex min-w-0 flex-wrap justify-end gap-1.5 sm:gap-2">
                {project.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--nav-pill)] px-2 py-0.5 text-[11px] text-[var(--muted)] sm:text-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

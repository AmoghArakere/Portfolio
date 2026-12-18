function RssIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="currentColor" aria-hidden>
      <path d="M2.5 12.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm0-5.5a7 7 0 0 1 7 7h-2a5 5 0 0 0-5-5v-2Zm0-5.5A12.5 12.5 0 0 1 15 13.5h-2A10.5 10.5 0 0 0 2.5 3.5v-2Z" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="relative z-10 mt-10 w-full px-4 pt-2 text-[13px] text-[var(--muted)] sm:mt-20 sm:px-6 pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-8">
      <div className="mt-1 flex flex-col gap-2 border-t border-[#cfd4dc]/40 pt-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <span className="shrink-0 self-start sm:self-end">© 2026 Amogh Nagaraj. All rights reserved.</span>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a href="https://github.com/AmoghArakere" target="_blank" rel="noreferrer" className="!no-underline hover:!no-underline">
              GitHub
            </a>
            <a href="https://twitter.com/mandakini" target="_blank" rel="noreferrer" className="!no-underline hover:!no-underline">
              Twitter
            </a>
            <a
              href="https://www.linkedin.com/in/amogh07/"
              target="_blank"
              rel="noreferrer"
              className="!no-underline hover:!no-underline"
            >
              LinkedIn
            </a>
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1.5 !no-underline hover:!no-underline"
            >
              <RssIcon />
              RSS
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

"use client";

import LiveClock from "@/components/LiveClock";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/shelf", label: "Shelf" },
  { href: "/contact", label: "Contact" },
];

function linkIsActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function currentPageLabel(pathname: string) {
  const match = navLinks.find((link) => linkIsActive(link.href, pathname));
  return (match?.label ?? "Home").toLowerCase();
}

function SunIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8h16M4 16h10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

const SCROLL_COMPACT_AT = 56;

export default function Navbar() {
  const pathname = usePathname();
  const trackRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const themeMobileRef = useRef<HTMLButtonElement>(null);
  const themeDesktopRef = useRef<HTMLButtonElement>(null);
  const revealCount = useRef(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const progressTargetRef = useRef(0);
  const progressVisualRef = useRef(0);
  const progressRafRef = useRef(0);

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("light") ? "light" : "dark");
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  useEffect(() => {
    const readScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY || document.documentElement.scrollTop;
      setScrolled(y > SCROLL_COMPACT_AT);
      progressTargetRef.current = Math.min(1, Math.max(0, y / max));
    };

    const tick = () => {
      const target = progressTargetRef.current;
      const visual = progressVisualRef.current;
      const next = visual + (target - visual) * 0.14;
      const settled = Math.abs(target - next) < 0.0008;
      progressVisualRef.current = settled ? target : next;
      setScrollProgress(progressVisualRef.current);
      if (!settled) {
        progressRafRef.current = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      readScroll();
      if (progressRafRef.current) window.cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = window.requestAnimationFrame(tick);
    };

    readScroll();
    progressVisualRef.current = progressTargetRef.current;
    setScrollProgress(progressTargetRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (progressRafRef.current) window.cancelAnimationFrame(progressRafRef.current);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const next = root.classList.contains("light") ? "dark" : "light";

    const applyTheme = () => {
      flushSync(() => setTheme(next));
      root.classList.toggle("light", next === "light");
      try {
        window.localStorage.setItem("theme", next);
      } catch {
        // ignore storage failures (private mode, etc.)
      }
    };

    const isMobileNav = window.matchMedia("(max-width: 767px)").matches;
    const button = (isMobileNav ? themeMobileRef.current : themeDesktopRef.current);
    const canReveal =
      typeof document.startViewTransition === "function" &&
      button !== null &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!canReveal) {
      applyTheme();
      return;
    }

    const { left, top, width, height } = button.getBoundingClientRect();
    const originX = left + width / 2;
    const originY = top + height / 2;
    const reach = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY),
    );

    root.classList.add("theme-switching");
    const transition = document.startViewTransition(applyTheme);

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${originX}px ${originY}px)`,
              `circle(${reach}px at ${originX}px ${originY}px)`,
            ],
          },
          {
            duration: 620,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});

    revealCount.current += 1;
    transition.finished.finally(() => {
      revealCount.current -= 1;
      if (revealCount.current === 0) {
        root.classList.remove("theme-switching");
      }
    });
  }, []);

  const activeIndex = useMemo(
    () => navLinks.findIndex((link) => linkIsActive(link.href, pathname)),
    [pathname],
  );

  const targetIndex = hovered ?? (activeIndex >= 0 ? activeIndex : -1);
  const applyPill = useCallback(() => {
    const pill = pillRef.current;
    const container = trackRef.current;
    if (!pill || !container) return;

    pill.style.transitionProperty = "left, width, opacity";
    pill.style.transitionDuration = "380ms";
    pill.style.transitionTimingFunction = "cubic-bezier(0.25, 0.08, 0.25, 1)";

    if (targetIndex < 0) {
      pill.style.opacity = "0";
      pill.style.left = "0px";
      pill.style.width = "0px";
      return;
    }

    const el = itemRefs.current[targetIndex];
    if (!el) return;

    const cr = container.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    pill.style.opacity = "1";
    pill.style.left = `${er.left - cr.left}px`;
    pill.style.width = `${er.width}px`;
  }, [targetIndex]);

  useLayoutEffect(() => {
    applyPill();
  }, [applyPill, pathname]);

  useLayoutEffect(() => {
    const container = trackRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => applyPill());
    ro.observe(container);
    window.addEventListener("resize", applyPill);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", applyPill);
    };
  }, [applyPill]);

  const linkBase =
    "relative z-10 shrink-0 rounded-full px-2.5 py-1 font-mono text-sm no-underline outline-none transition-colors duration-300 ease-out";

  const pageLabel = currentPageLabel(pathname);
  const compact = scrolled && !menuOpen;
  const ringCircumference = 2 * Math.PI * 11.5;

  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        className={`fixed inset-0 z-[55] bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out md:hidden ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        tabIndex={menuOpen ? 0 : -1}
        aria-hidden={!menuOpen}
        onClick={() => setMenuOpen(false)}
      />

      <nav className="navbar-pill pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 py-3 sm:px-6">
        <div
          className={`navbar-pill-bar pointer-events-auto relative w-full overflow-hidden rounded-[22px] transition-[max-width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:w-fit md:max-w-none md:rounded-full ${
            compact ? "max-w-[10rem]" : "max-w-[26rem]"
          }`}
        >
          <div className="navbar-pill-glass backdrop-blur-2xl backdrop-saturate-150" aria-hidden />
          <div className="navbar-pill-inner relative z-10">
            {/* Mobile header: only the active layer stays in flow so width can morph */}
            <div className="relative md:contents">
              <button
                type="button"
                className={`z-20 flex items-center gap-2.5 px-2 py-1.5 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
                  compact
                    ? "relative opacity-100"
                    : "pointer-events-none absolute inset-0 scale-[0.98] opacity-0"
                }`}
                aria-hidden={!compact}
                tabIndex={compact ? 0 : -1}
                aria-label={`Open menu · ${Math.round(scrollProgress * 100)}% scrolled`}
                onClick={() => setMenuOpen(true)}
              >
                <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                  <svg
                    aria-hidden
                    viewBox="0 0 28 28"
                    className="pointer-events-none absolute inset-0 -rotate-90"
                    fill="none"
                    strokeWidth="1.75"
                  >
                    <circle cx="14" cy="14" r="11.5" stroke="currentColor" className="text-white/15" />
                    <circle
                      cx="14"
                      cy="14"
                      r="11.5"
                      stroke="rgb(165, 180, 252)"
                      strokeLinecap="round"
                    strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                    strokeDashoffset={ringCircumference * (1 - scrollProgress)}
                    style={{ transition: "none" }}
                  />
                  </svg>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/favicon.png"
                    alt=""
                    draggable={false}
                    className="relative h-[15px] w-[15px] rounded-sm"
                  />
                </span>
                <span className="pr-1.5 font-mono text-[13px] text-[var(--nav-muted-hover)]">
                  {pageLabel}
                </span>
              </button>

              <div
                className={`flex h-11 items-center gap-1.5 px-2.5 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:relative md:h-auto md:gap-2 md:py-1.5 md:opacity-100 md:transform-none ${
                  compact
                    ? "pointer-events-none absolute inset-x-0 top-0 scale-[1.01] opacity-0 md:pointer-events-auto"
                    : "relative opacity-100"
                }`}
              >
                <div className="navbar-pill-time shrink-0 rounded-full px-2.5 py-1 transition-colors duration-300">
                  <div className="navbar-pill-time-glass backdrop-blur-xl backdrop-saturate-150" aria-hidden />
                  <LiveClock className="navbar-pill-time-inner font-mono text-xs text-[var(--nav-muted)]" />
                </div>

                <span className="min-w-0 truncate font-mono text-[13px] text-[var(--nav-muted-hover)] md:hidden">
                  {pageLabel}
                </span>

                {/* Desktop links */}
                <div
                  ref={trackRef}
                  className="no-scrollbar relative hidden items-center gap-0.5 overflow-x-auto md:flex sm:gap-1"
                  onMouseLeave={() => setHovered(null)}
                >
                  <span
                    ref={pillRef}
                    className="navbar-pill-highlight pointer-events-none absolute left-0 top-0 bottom-0 w-0 rounded-full opacity-0 will-change-[left,width] transition-[left,width,opacity] duration-[380ms] ease-[cubic-bezier(0.25,0.08,0.25,1)]"
                    aria-hidden
                  />

                  {navLinks.map((link, i) => {
                    const isOn =
                      hovered === i || (hovered === null && i === activeIndex && activeIndex >= 0);
                    return (
                      <div key={link.href} className="relative flex items-center">
                        <Link
                          ref={(el) => {
                            itemRefs.current[i] = el;
                          }}
                          href={link.href}
                          onMouseEnter={() => setHovered(i)}
                          className={
                            isOn
                              ? `${linkBase} font-semibold text-[var(--nav-active-text)] no-underline`
                              : `${linkBase} text-[var(--nav-muted)] hover:text-[var(--nav-muted-hover)] no-underline`
                          }
                        >
                          {link.label}
                        </Link>
                      </div>
                    );
                  })}
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2 pl-2 md:ml-0 md:gap-1.5 md:pl-0">
                  <div
                    className="hidden h-4 w-px shrink-0 bg-[var(--nav-divider)] transition-colors duration-300 md:block"
                    aria-hidden
                  />

                  <button
                    ref={themeMobileRef}
                    type="button"
                    role="switch"
                    aria-checked={theme === "light"}
                    onClick={toggleTheme}
                    className="navbar-theme-switch relative h-[22px] w-[40px] shrink-0 overflow-hidden rounded-full outline-none transition-colors duration-200 md:hidden"
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  >
                    <SunIcon
                      className={`pointer-events-none absolute left-[5px] top-1/2 z-0 h-[11px] w-[11px] -translate-y-1/2 transition-opacity ${
                        theme === "light" ? "opacity-70" : "opacity-30"
                      }`}
                    />
                    <MoonIcon
                      className={`pointer-events-none absolute right-[5px] top-1/2 z-0 h-[11px] w-[11px] -translate-y-1/2 transition-opacity ${
                        theme === "dark" ? "opacity-70" : "opacity-30"
                      }`}
                    />
                    <span
                      className={`navbar-theme-knob pointer-events-none absolute left-0 top-1/2 z-10 h-[16px] w-[16px] -translate-y-1/2 rounded-full transition-transform duration-200 ${
                        theme === "light" ? "translate-x-[3px]" : "translate-x-[21px]"
                      }`}
                    />
                  </button>

                  <button
                    ref={themeDesktopRef}
                    type="button"
                    onClick={toggleTheme}
                    className="hidden shrink-0 items-center justify-center rounded-full border border-transparent p-1 text-[var(--nav-muted)] transition-colors duration-200 hover:border-white/10 hover:bg-[var(--nav-pill)] hover:text-[var(--nav-muted-hover)] md:flex"
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  >
                    {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
                  </button>

                  <button
                    type="button"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--nav-muted)] transition-colors hover:bg-[var(--nav-pill)] hover:text-[var(--nav-muted-hover)] md:hidden"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((open) => !open)}
                  >
                    {menuOpen ? <CloseIcon /> : <MenuIcon />}
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile expanded links — height only, no opacity pop */}
            <div
              className={`grid md:hidden transition-[grid-template-rows] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                menuOpen ? "grid-rows-[1fr]" : "pointer-events-none grid-rows-[0fr]"
              }`}
              aria-hidden={!menuOpen}
            >
              <div className="min-h-0 overflow-hidden">
                <div
                  className={`flex flex-col gap-0.5 border-t border-[var(--nav-divider)] px-2.5 py-2.5 transition-opacity duration-200 ease-out ${
                    menuOpen ? "opacity-100 delay-75" : "opacity-0"
                  }`}
                >
                  {navLinks
                    .filter((link) => link.href !== "/")
                    .map((link) => {
                      const active = linkIsActive(link.href, pathname);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          tabIndex={menuOpen ? 0 : -1}
                          onClick={() => setMenuOpen(false)}
                          className={`rounded-xl px-3 py-2.5 font-mono text-[15px] no-underline transition-colors ${
                            active
                              ? "bg-[var(--nav-pill)] font-semibold text-[var(--nav-active-text)]"
                              : "text-[var(--nav-muted)] hover:bg-[var(--nav-pill)] hover:text-[var(--nav-muted-hover)]"
                          }`}
                        >
                          {link.label.toLowerCase()}
                        </Link>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}

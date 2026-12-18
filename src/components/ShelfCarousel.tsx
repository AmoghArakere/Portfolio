"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  shelfInteractiveSections,
  type ShelfInteractiveItem,
} from "@/data/shelfInteractive";
import { track } from "@/lib/analytics";
import styles from "./ShelfCarousel.module.css";

type ShelfBook = ShelfInteractiveItem & {
  id: string;
  n: number;
  group: number;
  groupLabel: string;
  authorLabel: string;
  spine: string;
  short: string;
  aspect: number;
  bg: string;
  fg: string;
  band: string;
  bandFg: string;
};

const GROUP_LABELS = ["Systems", "ML", "Languages"] as const;

/** Explicit shelf topic membership (counts come from these sets). */
const BOOK_GROUPS: ReadonlyArray<ReadonlySet<string>> = [
  // Systems & Infrastructure
  new Set([
    "DDIA",
    "Database Internals",
    "Understanding Distributed Systems",
    "Software Architecture: The Hard Parts",
    "WebRTC for the Curious",
  ]),
  // ML & Inference
  new Set([
    "Inference Engineering",
    "Designing Machine Learning Systems",
    "Practical MLOps",
    "AI Engineering",
    "Building LLMs for Production",
    "LLM Engineer's Handbook",
    "Hands-On Large Language Models",
    "Natural Language Processing with Transformers, Revised Edition",
    "Deep Learning",
    "Prompt Engineering for Generative AI",
    "Evals for AI Engineers",
  ]),
  // Languages & CS
  new Set([
    "The Go Programming Language",
    "Rust for Rustaceans",
    "Clean Code",
    "The Pragmatic Programmer",
    "Software Engineering at Google",
    "The Phoenix Project",
    "Thinking in Systems",
  ]),
];

const SPINE_TITLES: Record<string, string> = {
  "Software Engineering at Google": "SWE at Google",
  "The Go Programming Language": "The Go Language",
  "Understanding Distributed Systems": "Distributed Systems",
  "Software Architecture: The Hard Parts": "Arch: The Hard Parts",
  "The Pragmatic Programmer": "Pragmatic Programmer",
  "Building LLMs for Production": "LLMs for Production",
  "LLM Engineer's Handbook": "LLM Engineer's Handbook",
  "Hands-On Large Language Models": "Hands-On LLMs",
  "Natural Language Processing with Transformers (Revised Edition)": "NLP with Transformers",
  "Natural Language Processing with Transformers, Revised Edition": "NLP with Transformers",
  "Designing Machine Learning Systems": "Designing ML Systems",
  "Prompt Engineering for Generative AI": "Prompt Engineering",
};

const TAG_OVERRIDES: Record<string, string> = {
  ai: "AI",
  llm: "LLM",
  llms: "LLMs",
  ml: "ML",
  mlops: "MLOps",
  nlp: "NLP",
  rag: "RAG",
  cs: "CS",
  sql: "SQL",
  nosql: "NoSQL",
  postgresql: "PostgreSQL",
  postgres: "Postgres",
  webrtc: "WebRTC",
  crdt: "CRDT",
  crdts: "CRDTs",
  sre: "SRE",
  go: "Go",
  rust: "Rust",
  vitess: "Vitess",
  openai: "OpenAI",
  linkedin: "LinkedIn",
  cloudflare: "Cloudflare",
  figma: "Figma",
  slack: "Slack",
  stripe: "Stripe",
  uber: "Uber",
  discord: "Discord",
  google: "Google",
  paxos: "Paxos",
  raft: "Raft",
  zookeeper: "ZooKeeper",
  spanner: "Spanner",
  bigtable: "Bigtable",
  dynamo: "Dynamo",
  mapreduce: "MapReduce",
  gfs: "GFS",
  genai: "GenAI",
  gpu: "GPU",
  gpus: "GPUs",
  devops: "DevOps",
  api: "API",
  apis: "APIs",
  p2p: "P2P",
};

export function formatTag(tag: string) {
  return tag
    .split(/(\s+|-)/)
    .map((part) => {
      const lower = part.toLowerCase();
      if (TAG_OVERRIDES[lower]) return TAG_OVERRIDES[lower];
      if (!/[a-z]/i.test(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

const COVER_ASPECTS: Record<string, number> = {
  "/books/ddia.png": 0.7617,
  "/books/database-internals.png": 0.762,
  "/books/webrtc-curious.png": 0.6655,
  "/books/software-engineering-at-google.png": 0.7617,
  "/books/go-programming-language.png": 0.755,
  "/books/rust-for-rustaceans.png": 0.757,
  "/books/understanding-distributed-systems.png": 0.667,
  "/books/software-architecture-hard-parts.png": 0.762,
  "/books/the-phoenix-project.png": 0.6691,
  "/books/thinking-in-systems.png": 0.6655,
  "/books/clean-code.png": 0.748,
  "/books/the-pragmatic-programmer.png": 0.755,
  "/books/ai-engineering.png": 0.7629,
  "/books/building-llms-production.png": 0.76,
  "/books/llm-engineers-handbook.png": 0.76,
  "/books/hands-on-llms.png": 0.737,
  "/books/nlp-transformers-revised.png": 0.76,
  "/books/practical-mlops.png": 0.76,
  "/books/designing-ml-systems.png": 0.7614,
  "/books/deep-learning.png": 0.7592,
  "/books/prompt-engineering-generative-ai.png": 0.762,
  "/books/inference-engineering-cover.png": 0.6842,
  "/books/evals-for-ai-engineers.webp": 0.7618,
};

const SPINE_PALETTES: Array<{ bg: string; fg: string; band: string; bandFg: string }> = [
  { bg: "#ECEAE4", fg: "#141414", band: "#C8372D", bandFg: "#F4F2ED" },
  { bg: "#232226", fg: "#EDEBE6", band: "#5B8FD0", bandFg: "#141414" },
  { bg: "#EFEBE2", fg: "#141414", band: "#D9A42B", bandFg: "#141414" },
  { bg: "#141418", fg: "#F4F2ED", band: "#BFC6CF", bandFg: "#141414" },
  { bg: "#383D63", fg: "#F4F2ED", band: "#C6D93B", bandFg: "#141414" },
  { bg: "#B3202A", fg: "#F4F2ED", band: "#F4F2ED", bandFg: "#B3202A" },
  { bg: "#ECEAE4", fg: "#141414", band: "#2A6FB5", bandFg: "#F4F2ED" },
  { bg: "#3E5A49", fg: "#F4F2ED", band: "#C9A0B5", bandFg: "#141414" },
  { bg: "#2F63A6", fg: "#F4F2ED", band: "#F4F2ED", bandFg: "#2F63A6" },
  { bg: "#ECEAE4", fg: "#141414", band: "#7A5B3A", bandFg: "#F4F2ED" },
  { bg: "#141012", fg: "#F4F2ED", band: "#D21F2C", bandFg: "#F4F2ED" },
  { bg: "#4C76B6", fg: "#F4F2ED", band: "#F4F2ED", bandFg: "#4C76B6" },
  { bg: "#ECEAE4", fg: "#141414", band: "#6E6A2E", bandFg: "#F4F2ED" },
];

const INK_DELAYS = [0, 120, 220, 300, 360, 420, 180];
const INK_BLOTS: ReadonlyArray<[number, number]> = [
  [150, 330],
  [340, 600],
  [250, 120],
  [90, 760],
  [400, 250],
  [260, 860],
  [230, 470],
];

const mod = (a: number, n: number) => ((a % n) + n) % n;

function wrapDelta(a: number, s: number, total: number) {
  const d = mod(a - s, total);
  return d > total / 2 ? d - total : d;
}

function nearestTarget(currentT: number, targetIdx: number, count: number) {
  const rounded = Math.round(currentT);
  return rounded + mod(targetIdx - mod(rounded, count) + count / 2, count) - count / 2;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function clipRect(rect: DOMRect) {
  return `inset(${rect.top}px ${window.innerWidth - rect.right}px ${window.innerHeight - rect.bottom}px ${rect.left}px round 3px)`;
}

function cleanAuthor(sub: string) {
  return sub.replace(/^Book by\s+/i, "").trim() || sub;
}

function shortAuthor(sub: string) {
  const first = cleanAuthor(sub)
    .split(/,|\/|·/)[0]
    ?.trim();
  if (!first) return sub.slice(0, 16);
  const parts = first.split(/\s+/);
  return parts.length > 2 ? parts.slice(-1)[0] : first;
}

function bookGroupIndex(title: string): number {
  const found = BOOK_GROUPS.findIndex((group) => group.has(title));
  return found >= 0 ? found : BOOK_GROUPS.length - 1;
}

function buildBooks(): ShelfBook[] {
  const buckets: ShelfInteractiveItem[][] = BOOK_GROUPS.map(() => []);

  for (const section of shelfInteractiveSections) {
    for (const item of section.items) {
      if (item.type !== "book") continue;
      buckets[bookGroupIndex(item.title)].push(item);
    }
  }

  const ordered: Array<{ item: ShelfInteractiveItem; group: number }> = buckets.flatMap(
    (items, group) => items.map((item) => ({ item, group })),
  );

  return ordered.map(({ item, group }, idx) => {
    const palette = SPINE_PALETTES[idx % SPINE_PALETTES.length];
    const spineTitle =
      SPINE_TITLES[item.title] ??
      (item.title.length > 26 ? `${item.title.slice(0, 25)}…` : item.title);
    return {
      ...item,
      id: `${group}-${idx}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      n: idx + 1,
      group,
      groupLabel: GROUP_LABELS[group],
      authorLabel: cleanAuthor(item.sub),
      spine: spineTitle,
      short: shortAuthor(item.sub),
      aspect: item.cover ? (COVER_ASPECTS[item.cover] ?? 0.75) : 0.75,
      ...palette,
    };
  });
}

const SHELF_BOOKS = buildBooks();

type SlotRef = {
  el: HTMLDivElement;
  sp: HTMLElement;
  cv: HTMLElement;
  lift: number;
  vis: boolean;
};

const BookTapeList = memo(function BookTapeList({
  books,
  onSlot,
}: {
  books: ShelfBook[];
  onSlot: (slotIndex: number, el: HTMLDivElement | null) => void;
}) {
  if (!books.length) return null;

  return (
    <>
      {Array.from({ length: books.length * 3 }, (_, slotIndex) => {
        const book = books[slotIndex % books.length];
        return (
          <div
            key={slotIndex}
            ref={(el) => onSlot(slotIndex, el)}
            data-v={slotIndex}
            className={styles.tape}
            aria-hidden="true"
            style={
              {
                "--bg": book.bg,
                "--fg": book.fg,
                "--band": book.band,
                "--band-fg": book.bandFg,
              } as React.CSSProperties
            }
          >
            <div className={`${styles.face} ${styles.sp}`}>
              <i className={styles.band}>{pad2(book.n)}</i>
              <span className={styles.st}>{book.spine}</span>
              <span className={styles.au}>{book.short}</span>
            </div>

            <div
              className={`${styles.face} ${styles.cv}`}
              style={
                book.cover ? { backgroundImage: `url("${book.cover}")` } : undefined
              }
            >
              {!book.cover ? (
                <div className={styles.editorialCover}>
                  <div className={styles.editorialTop}>
                    <span className={styles.editorialKind}>{book.type}</span>
                    <span className={styles.editorialNum}>{pad2(book.n)}</span>
                  </div>
                  <p className={styles.editorialTitle}>{book.title}</p>
                  <div className={styles.editorialFoot}>{book.sub}</div>
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </>
  );
});

export default function ShelfCarousel({ embedded = false }: { embedded?: boolean }) {
  const books = SHELF_BOOKS;
  const count = books.length;
  const totalSlots = count * 3;
  const groupCounts = GROUP_LABELS.map(
    (_, idx) => books.filter((book) => book.group === idx).length,
  );

  const [mounted, setMounted] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [openNonce, setOpenNonce] = useState(0);
  const [captionBook, setCaptionBook] = useState<ShelfBook>(books[0]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const slotsRef = useRef<SlotRef[]>([]);

  const stateRef = useRef({
    s: count,
    T: count,
    active: -1,
    H: 0,
    ws: 0,
    gap: 0,
    dMax: 0,
    dS: 0,
    widths: [] as number[],
    mx: -1,
    my: -1,
    cx: -1,
    cy: -1,
    tiltX: 0,
    tiltY: 0,
    hover: -1,
    over: false,
    onCover: false,
    open: false,
    closing: false,
    animateOpen: false,
    dragging: false,
    down: false,
    moved: false,
    sx: 0,
    T0: 0,
    rm: false,
    inkRaf: 0,
  });

  const onSlot = useCallback((slotIndex: number, el: HTMLDivElement | null) => {
    if (!el) return;
    slotsRef.current[slotIndex] = {
      el,
      sp: el.children[0] as HTMLElement,
      cv: el.children[1] as HTMLElement,
      lift: 0,
      vis: true,
    };
  }, []);

  const getActiveCoverRect = useCallback(() => {
    const st = stateRef.current;
    let best = slotsRef.current[0];
    let bestDist = 1e9;
    slotsRef.current.forEach((slot, idx) => {
      if (!slot) return;
      const dist = Math.abs(wrapDelta(idx, st.s, totalSlots));
      if (dist < bestDist) {
        bestDist = dist;
        best = slot;
      }
    });
    return best.cv.getBoundingClientRect();
  }, [totalSlots]);

  const openActiveBook = useCallback(() => {
    const st = stateRef.current;
    if (st.open || st.closing) return;
    st.open = true;
    st.T = Math.round(st.s);
    st.s = st.T;
    const bookIdx = mod(st.T, count);
    const chosen = books[bookIdx];
    if (chosen) {
      track("shelf_item_open", { type: chosen.type, title: chosen.title });
    }
    st.animateOpen = true;
    setOpenIndex(bookIdx);
    setOpenNonce((n) => n + 1);
  }, [books, count]);

  const closeDetail = useCallback(() => {
    const st = stateRef.current;
    const sheet = detailRef.current;
    if (!st.open || st.closing || !sheet) return;
    st.closing = true;
    const rect = getActiveCoverRect();
    sheet.getAnimations().forEach((anim) => anim.cancel());
    sheet.style.transformOrigin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
    const anim = sheet.animate(
      [
        { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "rotate(0deg)", opacity: 1 },
        { opacity: 1, offset: 0.6 },
        { clipPath: clipRect(rect), transform: "rotate(-4.5deg)", opacity: 0 },
      ],
      {
        duration: st.rm ? 1 : 800,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "both",
      },
    );
    anim.onfinish = () => {
      sheet.style.visibility = "hidden";
      sheet.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      cancelAnimationFrame(st.inkRaf);
      st.open = false;
      st.closing = false;
      setOpenIndex(null);
      (document.activeElement as HTMLElement | null)?.blur?.();
    };
  }, [getActiveCoverRect]);

  useLayoutEffect(() => {
    const st = stateRef.current;
    const sheet = detailRef.current;
    if (openIndex === null || !sheet || !st.animateOpen) return;
    st.animateOpen = false;

    const rect = getActiveCoverRect();
    sheet.style.visibility = "";
    sheet.scrollTop = 0;
    sheet.style.transformOrigin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;

    sheet.animate(
      [
        { clipPath: clipRect(rect), transform: "rotate(-4.5deg)" },
        { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "rotate(0deg)" },
      ],
      {
        duration: st.rm ? 1 : 1050,
        easing: "cubic-bezier(.76,0,.18,1)",
        fill: "both",
      },
    );

    const rise = (el: Element, delay: number) =>
      el.animate(
        [{ transform: "translateY(110%)" }, { transform: "translateY(0)" }],
        {
          duration: st.rm ? 1 : 900,
          delay: st.rm ? 0 : delay,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "both",
        },
      );

    const heads = [...(copyRef.current?.querySelectorAll('[data-rise="head"] > *') ?? [])];
    const rows = [...(copyRef.current?.querySelectorAll('[data-rise="row"] > *') ?? [])];
    const tails = [...(copyRef.current?.querySelectorAll('[data-rise="tail"] > *') ?? [])];

    heads.forEach((el, idx) => rise(el, 560 + 75 * idx));
    rows.forEach((el, idx) => rise(el, 560 + 75 * heads.length + 35 * idx));
    tails.forEach((el, idx) =>
      rise(el, 560 + 75 * heads.length + 35 * rows.length + 40 + 60 * idx),
    );

    const circles = [...sheet.querySelectorAll("circle")];
    circles.forEach((circle) => circle.setAttribute("r", "0"));
    const started = performance.now();
    const inkStart = started + (st.rm ? -5000 : 500);
    cancelAnimationFrame(st.inkRaf);
    const animateInk = (now: number) => {
      circles.forEach((circle, idx) => {
        const progress = Math.max(0, Math.min(1, (now - inkStart - (INK_DELAYS[idx] ?? 0)) / 1200));
        const eased = 1 - Math.pow(1 - progress, 3);
        circle.setAttribute("r", String(720 * eased));
      });
      if (now - started < 2400 && st.open) {
        st.inkRaf = requestAnimationFrame(animateInk);
      }
    };
    st.inkRaf = requestAnimationFrame(animateInk);

    closeBtnRef.current?.focus({ preventScroll: true });
  }, [openIndex, openNonce, getActiveCoverRect]);

  useEffect(() => {
    if (openIndex === null) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevOverflow;
    };
  }, [openIndex]);

  useEffect(() => {
    const st = stateRef.current;
    const stage = stageRef.current;
    const shelf = shelfRef.current;
    const tabsEl = tabsRef.current;
    const ind = indRef.current;
    const probe = probeRef.current;
    if (!stage || !shelf || !tabsEl || !ind || !probe) return;

    const tabButtons = [...tabsEl.querySelectorAll<HTMLButtonElement>("button[data-g]")];
    st.rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measure = () => {
      st.H = probe.getBoundingClientRect().height || 260;
      st.ws = 0.15 * st.H;
      st.gap = 0.03 * st.H;
      st.widths = books.map((b) => st.H * b.aspect);
      st.dMax = Math.max(...st.widths);
      stage.style.setProperty("--hpx", `${st.H}px`);
      stage.style.setProperty("--ws", `${st.ws}px`);
      slotsRef.current.forEach((slot, idx) => {
        if (slot) slot.el.style.setProperty("--dd", `${st.widths[idx % count]}px`);
      });
    };

    const syncTabIndicator = () => {
      if (st.active < 0) return;
      const activeGroup = String(books[st.active].group);
      tabButtons.forEach((btn) => {
        const isOn = btn.dataset.g === activeGroup;
        btn.toggleAttribute("data-on", isOn);
        if (!isOn) return;
        ind.style.width = `${btn.offsetWidth}px`;
        ind.style.transform = `translateX(${btn.offsetLeft}px)`;
      });
    };

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (st.open) {
        if (event.key === "Escape") closeDetail();
        return;
      }
      const activeEl = document.activeElement;
      const insideInput =
        activeEl instanceof HTMLElement &&
        Boolean(activeEl.closest("input,textarea,[contenteditable]"));
      if (insideInput) return;
      if (activeEl && activeEl !== document.body && !rootRef.current?.contains(activeEl)) return;

      if (event.key === "ArrowLeft") {
        st.T = Math.round(st.T) - 1;
        event.preventDefault();
      } else if (event.key === "ArrowRight") {
        st.T = Math.round(st.T) + 1;
        event.preventDefault();
      } else if (event.key === "Enter" && (!activeEl || activeEl === document.body)) {
        openActiveBook();
      }
    };

    let wheelTimer = 0;
    const onWheel = (event: WheelEvent) => {
      if (st.open || event.ctrlKey) return;
      const horizontalIntent =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
      if (!horizontalIntent) return;
      const delta =
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (Math.abs(delta) < 1) return;
      event.preventDefault();
      st.T += (delta / Math.max(1, st.ws + st.gap)) * 0.55;
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        st.T = Math.round(st.T);
      }, 160);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || st.open) return;
      st.down = true;
      st.dragging = false;
      st.moved = false;
      st.sx = event.clientX;
      st.T0 = st.T;
    };

    const onPointerMove = (event: PointerEvent) => {
      st.mx = event.clientX;
      st.my = event.clientY;
      if (st.cx < 0) {
        st.cx = st.mx;
        st.cy = st.my;
      }
      if (!st.down) return;
      const dx = event.clientX - st.sx;
      if (!st.dragging && Math.abs(dx) > 5) {
        st.dragging = true;
        st.moved = true;
      }
      if (st.dragging) {
        st.T = st.T0 - dx / Math.max(1, st.ws + st.gap);
      }
    };

    const onPointerUp = () => {
      if (st.dragging) st.T = Math.round(st.T);
      st.dragging = false;
      st.down = false;
    };

    const onPointerCancel = () => {
      onPointerUp();
      st.moved = false;
    };

    const onClick = (event: MouseEvent) => {
      if (st.moved || st.open) return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-v]");
      if (!target) {
        // Fallback for exact -90deg 3D plane hit-testing in Chromium / touch taps
        const rect = getActiveCoverRect();
        if (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        ) {
          openActiveBook();
        }
        return;
      }
      const slotIdx = Number(target.dataset.v);
      const delta = wrapDelta(slotIdx, st.s, totalSlots);
      if (Math.abs(delta) < 0.5) {
        openActiveBook();
      } else {
        st.T = Math.round(st.T + delta);
      }
    };

    const onPointerOver = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-v]");
      st.hover = target ? Number(target.dataset.v) : -1;
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") st.over = true;
    };

    const onPointerLeave = () => {
      st.over = false;
      st.hover = -1;
    };

    const onResize = () => {
      measure();
      syncTabIndicator();
    };

    const tabCleanups = tabButtons.map((btn) => {
      const handler = () => {
        const g = btn.dataset.g;
        const firstIdx =
          g === "all" ? 0 : books.findIndex((book) => String(book.group) === g);
        if (firstIdx >= 0) {
          st.T = nearestTarget(st.T, firstIdx, count);
        }
      };
      btn.addEventListener("click", handler);
      return () => btn.removeEventListener("click", handler);
    });

    window.addEventListener("keydown", onKeyDown);
    shelf.addEventListener("wheel", onWheel, { passive: false });
    shelf.addEventListener("pointerdown", onPointerDown);
    shelf.addEventListener("click", onClick);
    shelf.addEventListener("pointerover", onPointerOver);
    shelf.addEventListener("pointerenter", onPointerEnter);
    shelf.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("resize", onResize);

    const ro = new ResizeObserver(onResize);
    ro.observe(shelf);

    document.fonts?.ready.then(syncTabIndicator);
    measure();

    let prevTime = performance.now();
    let lastCursorState = "";
    let rafId = 0;
    let firstFrame = true;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      // Exponential smoothing — snappy when dragging, silky spring when gliding
      if (st.rm) {
        st.s = st.T;
      } else {
        const nextS = st.s + (st.T - st.s) * (1 - Math.exp(-(st.dragging ? 18 : 5.2) * dt));
        st.s = Math.abs(st.T - nextS) < 1e-4 ? st.T : nextS;
      }

      // Keep coordinate bounded while staying infinitely seamless
      const limit = 4 * totalSlots;
      if (st.s > limit || st.s < -limit) {
        const shift = Math.trunc(st.s / totalSlots) * totalSlots;
        st.s -= shift;
        st.T -= shift;
        st.T0 -= shift;
      }

      // Interpolate active cover width for smooth neighbor parting
      const fl = Math.floor(st.s);
      const frac = st.s - fl;
      st.dS =
        st.widths[mod(fl, count)] * (1 - frac) +
        st.widths[mod(fl + 1, count)] * frac;

      const activeIdx = mod(Math.round(st.s), count);
      if (activeIdx !== st.active) {
        st.active = activeIdx;
        const b = books[activeIdx];
        if (b) {
          setCaptionBook(b);
          if (liveRef.current) {
            liveRef.current.textContent = `${b.title}, ${b.authorLabel}. ${b.groupLabel}.`;
          }
        }
        syncTabIndicator();
      }

      const rect = shelf.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const insideShelf =
        st.over &&
        st.mx >= rect.left &&
        st.mx <= rect.right &&
        st.my >= rect.top &&
        st.my <= rect.bottom;
      if (!insideShelf && st.over) {
        st.over = false;
        st.hover = -1;
      }

      st.onCover =
        insideShelf &&
        !st.open &&
        Math.abs(st.mx - centerX) < 0.55 * st.dS &&
        Math.abs(st.my - centerY) < 0.55 * st.H &&
        Math.abs(st.T - st.s) < 0.3;

      const targetTiltY = st.onCover
        ? ((st.mx - centerX) / (0.55 * st.dS)) * 9
        : insideShelf
          ? ((st.mx - centerX) / Math.max(1, rect.width)) * 5
          : 0;
      const targetTiltX = st.onCover
        ? (-(st.my - centerY) / (st.H / 2)) * 6
        : 0;
      const tiltEase = 1 - Math.exp(-7 * dt);
      st.tiltY += (targetTiltY - st.tiltY) * tiltEase;
      st.tiltX += (targetTiltX - st.tiltX) * tiltEase;

      const liftEase = st.rm ? 1 : 1 - Math.exp(-12 * dt);
      const cullX = rect.width / 2 + 1.5 * st.dMax;

      slotsRef.current.forEach((slot, idx) => {
        if (!slot) return;
        const c = wrapDelta(idx, st.s, totalSlots);

        // Smooth parting so the centered book opens cleanly without overlapping side spines
        const part =
          Math.abs(c) < 1
            ? (c + Math.sin(Math.PI * c) / Math.PI) / 2
            : 0.5 * Math.sign(c);
        const x = c * (st.ws + st.gap) + (st.dS - st.ws + 1.6 * st.gap) * part;

        const hoveredSpine = st.hover === idx && Math.abs(c) > 0.5 ? 1 : 0;
        slot.lift += (hoveredSpine - slot.lift) * liftEase;

        if (Math.abs(x) > cullX) {
          if (slot.vis) {
            slot.el.style.visibility = "hidden";
            slot.vis = false;
          }
          return;
        }
        if (!slot.vis) {
          slot.el.style.visibility = "";
          slot.vis = true;
        }

        const clamped = Math.max(0, 1 - Math.abs(c));
        const d = clamped * clamped * (3 - 2 * clamped);

        const ty = -(0.025 * d) * st.H - 0.045 * slot.lift * st.H;
        const tz = 0.2 * d * st.H;
        const rz = -4.5 * d;
        const rx = st.tiltX * d;
        const ry = -90 * d + st.tiltY * d;

        slot.el.style.transform = `perspective(2200px) translate3d(${x}px,${ty}px,${tz}px) rotateZ(${rz}deg) rotateX(${rx}deg) rotateY(${ry}deg)`;
        slot.el.style.zIndex = String(Math.round(100 - 4 * Math.abs(c)));
        slot.sp.style.setProperty("--shade", (0.55 * d).toFixed(3));
        slot.cv.style.setProperty("--shade", ((1 - d) * 0.5).toFixed(3));
      });

      if (firstFrame) {
        stage.classList.add(styles.ready);
        firstFrame = false;
      }

      const cursor = cursorRef.current;
      if (cursor) {
        const curEase = 1 - Math.exp(-16 * dt);
        st.cx += (st.mx - st.cx) * curEase;
        st.cy += (st.my - st.cy) * curEase;
        cursor.style.transform = `translate3d(${st.cx}px,${st.cy}px,0)`;

        let nextCursorState = insideShelf && !st.open ? "on" : "";
        if (nextCursorState && st.onCover) {
          nextCursorState += " open";
        } else if (
          nextCursorState &&
          st.hover >= 0 &&
          Math.abs(wrapDelta(st.hover, st.s, totalSlots)) > 0.5
        ) {
          nextCursorState += " spine";
        }

        if (nextCursorState !== lastCursorState) {
          const classes = [styles.cur];
          if (nextCursorState.includes("on")) classes.push(styles.on);
          if (nextCursorState.includes("open")) classes.push(styles.open);
          if (nextCursorState.includes("spine")) classes.push(styles.spine);
          cursor.className = classes.join(" ");
          lastCursorState = nextCursorState;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame((now) => {
      prevTime = now;
      tick(now);
    });

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(st.inkRaf);
      window.clearTimeout(wheelTimer);
      window.removeEventListener("keydown", onKeyDown);
      shelf.removeEventListener("wheel", onWheel);
      shelf.removeEventListener("pointerdown", onPointerDown);
      shelf.removeEventListener("click", onClick);
      shelf.removeEventListener("pointerover", onPointerOver);
      shelf.removeEventListener("pointerenter", onPointerEnter);
      shelf.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      tabCleanups.forEach((fn) => fn());
    };
  }, [books, count, totalSlots, openActiveBook, closeDetail, getActiveCoverRect]);

  const openBook = openIndex === null ? null : books[openIndex];
  const posterHeight = openBook ? 474 / openBook.aspect : 632;

  return (
    <div ref={rootRef} className={styles.root}>
      {embedded ? null : (
        <div className={styles.header}>
          <h1 className={styles.heading}>Books</h1>
          <p className={styles.submeta}>
            {`${books.length} books · systems, ML & languages`}
          </p>
        </div>
      )}

      <section aria-label="Book shelf" className={styles.shelfSection}>
        <div ref={tabsRef} role="group" aria-label="Book categories" className={styles.tabs}>
          <span ref={indRef} className={styles.ind} aria-hidden="true" />
          {GROUP_LABELS.map((label, idx) => (
            <button
              key={label}
              type="button"
              data-g={String(idx)}
              className={styles.tabBtn}
              aria-label={`${label}, ${groupCounts[idx]} books`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.fit}>
          <div ref={shelfRef} className={styles.shelf}>
            <div ref={probeRef} className={styles.probe} aria-hidden="true" />
            <div ref={stageRef} className={styles.stage}>
              <BookTapeList books={books} onSlot={onSlot} />
            </div>
          </div>
        </div>

        <p className={styles.caption}>
          <span className={styles.captionTitle}>{captionBook.title}</span>
          {" · "}
          {captionBook.authorLabel}
        </p>

        <button
          type="button"
          onClick={openActiveBook}
          className="sr-only focus-visible:not-sr-only focus-visible:mx-auto focus-visible:mt-3 focus-visible:inline-flex focus-visible:h-11 focus-visible:items-center focus-visible:rounded-full focus-visible:border focus-visible:px-4 focus-visible:text-sm focus-visible:font-semibold"
        >
          Open book
        </button>

        <p ref={liveRef} aria-live="polite" className="sr-only">
          {captionBook.title}, {captionBook.authorLabel}. {captionBook.groupLabel}.
        </p>
      </section>

      {mounted
        ? createPortal(
            <>
              <div ref={cursorRef} className={styles.cur} aria-hidden="true">
                <span className={styles.ring} />
                <span className={styles.dot} />
                <span className={styles.lab}>Open</span>
              </div>

              <div
                ref={detailRef}
                data-book-sheet=""
                role="dialog"
                aria-modal="true"
                aria-label={openBook ? openBook.title : "Shelf item details"}
                className={`${styles.detail} ${openBook ? styles.shown : ""}`}
              >
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeDetail}
                  className={styles.closeBtn}
                >
                  <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
                    <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" strokeLinecap="round" />
                  </svg>
                  Close
                </button>

                <p className={styles.sheetHeader}>Engineering shelf</p>

                {openBook ? (
                  <>
                    <div ref={copyRef} className={styles.detailCopy}>
                      <div data-rise="head" className={styles.m}>
                        <span className={styles.detailStage}>
                          {pad2(openBook.n)} · {openBook.groupLabel} ·{" "}
                          {openBook.type === "book"
                            ? "Book"
                            : openBook.type === "paper"
                              ? "Paper"
                              : "Engineering blog"}
                        </span>
                      </div>

                      <div data-rise="head" className={`${styles.m} -mb-[0.1em] pb-[0.1em]`}>
                        <h2 className={styles.detailTitle}>{openBook.title}</h2>
                      </div>

                      <div data-rise="head" className={styles.m}>
                        <p className={styles.detailAuthor}>{openBook.authorLabel}</p>
                      </div>

                      <div data-rise="head" className={styles.m}>
                        <p className={styles.detailSummary}>{openBook.desc}</p>
                      </div>

                      {openBook.tags.length > 0 ? (
                        <ol aria-label="Topics" className={styles.topics}>
                          {openBook.tags.map((tag, idx) => (
                            <li key={tag} data-rise="row">
                              <span>
                                <b className={styles.topicNum}>{pad2(idx + 1)}</b>
                                <span>{formatTag(tag)}</span>
                              </span>
                            </li>
                          ))}
                        </ol>
                      ) : null}

                      <div data-rise="tail" className={styles.m}>
                        <div className={styles.detailActions}>
                          {openBook.url ? (
                            <a
                              href={openBook.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.detailLink}
                            >
                              {openBook.type === "book"
                                ? "Open book ↗"
                                : openBook.type === "paper"
                                  ? "Read paper ↗"
                                  : "Read post ↗"}
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className={styles.poster}>
                      {openBook.cover ? (
                        <svg
                          viewBox={`0 0 474 ${posterHeight}`}
                          style={{ aspectRatio: `474 / ${posterHeight}` }}
                          role="img"
                          aria-label={`Cover of ${openBook.title}`}
                        >
                          <defs>
                            <filter
                              id="shelf-inkf"
                              filterUnits="userSpaceOnUse"
                              x="-200"
                              y="-200"
                              width="874"
                              height="1300"
                            >
                              <feTurbulence
                                type="fractalNoise"
                                baseFrequency=".011"
                                numOctaves={3}
                                seed={7}
                                result="n"
                              />
                              <feDisplacementMap
                                in="SourceGraphic"
                                in2="n"
                                scale={120}
                                xChannelSelector="R"
                                yChannelSelector="G"
                              />
                            </filter>
                            <mask
                              id="shelf-inkm"
                              maskUnits="userSpaceOnUse"
                              x="-200"
                              y="-200"
                              width="874"
                              height="1300"
                            >
                              <g
                                filter="url(#shelf-inkf)"
                                fill="#fff"
                                transform={`scale(1 ${posterHeight / 900})`}
                              >
                                {INK_BLOTS.map(([cx, cy], idx) => (
                                  <circle key={idx} cx={cx} cy={cy} r="720" />
                                ))}
                              </g>
                            </mask>
                            <clipPath id="shelf-pclip">
                              <rect width="474" height={posterHeight} />
                            </clipPath>
                          </defs>
                          <g clipPath="url(#shelf-pclip)">
                            <g mask="url(#shelf-inkm)">
                              <image
                                href={openBook.cover}
                                x="0"
                                y="0"
                                width="474"
                                height={posterHeight}
                                preserveAspectRatio="xMidYMid slice"
                              />
                            </g>
                          </g>
                        </svg>
                      ) : (
                        <div
                          className={styles.posterCard}
                          style={
                            {
                              "--bg": openBook.bg,
                              "--fg": openBook.fg,
                              "--band": openBook.band,
                              "--hpx": "420px",
                            } as React.CSSProperties
                          }
                        >
                          <div className={styles.editorialCover}>
                            <div className={styles.editorialTop}>
                              <span className={styles.editorialKind}>{openBook.type}</span>
                              <span className={styles.editorialNum}>{pad2(openBook.n)}</span>
                            </div>
                            <p className={styles.editorialTitle}>{openBook.title}</p>
                            <div className={styles.editorialFoot}>{openBook.authorLabel}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}

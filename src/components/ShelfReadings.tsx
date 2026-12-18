"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  shelfInteractiveSections,
  type ShelfInteractiveItem,
} from "@/data/shelfInteractive";
import { track } from "@/lib/analytics";
import { formatTag } from "./ShelfCarousel";
import styles from "./ShelfCarousel.module.css";

type ReadingFilter = "all" | "paper" | "blog";

const pad2 = (n: number) => String(n).padStart(2, "0");

const FILTERS: ReadonlyArray<{ id: ReadingFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "paper", label: "Papers" },
  { id: "blog", label: "Blogs" },
];

export default function ShelfReadings({ embedded = false }: { embedded?: boolean }) {
  const [filter, setFilter] = useState<ReadingFilter>("all");
  const tabsRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);

  const { papers, blogs, all } = useMemo(() => {
    const paperItems: ShelfInteractiveItem[] = [];
    const blogItems: ShelfInteractiveItem[] = [];
    for (const section of shelfInteractiveSections) {
      for (const item of section.items) {
        if (item.type === "paper") paperItems.push(item);
        else if (item.type === "blog") blogItems.push(item);
      }
    }
    return {
      papers: paperItems,
      blogs: blogItems,
      all: [...paperItems, ...blogItems],
    };
  }, []);

  const visibleItems =
    filter === "paper" ? papers : filter === "blog" ? blogs : all;

  const syncIndicator = () => {
    const tabsEl = tabsRef.current;
    const ind = indRef.current;
    if (!tabsEl || !ind) return;
    const activeBtn = tabsEl.querySelector<HTMLButtonElement>(
      `button[data-f="${filter}"]`,
    );
    if (!activeBtn) return;
    ind.style.width = `${activeBtn.offsetWidth}px`;
    ind.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  };

  useLayoutEffect(syncIndicator, [filter]);

  useEffect(() => {
    const onResize = () => syncIndicator();
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  });

  const filterCounts: Record<ReadingFilter, number> = {
    all: all.length,
    paper: papers.length,
    blog: blogs.length,
  };

  return (
    <section aria-label="Papers and engineering blogs" className={styles.readingsSection}>
      <div className={`${styles.readingsHeader} ${embedded ? styles.readingsHeaderEmbedded : ""}`}>
        {embedded ? null : (
          <div className={styles.readingsTitleWrap}>
            <h2 className={styles.readingsHeading}>Papers &amp; blogs</h2>
            <p className={styles.submeta}>
              {`${papers.length} papers · ${blogs.length} engineering posts`}
            </p>
          </div>
        )}

        <div
          ref={tabsRef}
          role="group"
          aria-label="Filter papers and blogs"
          className={styles.tabs}
        >
          <span ref={indRef} className={styles.ind} aria-hidden="true" />
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              data-f={id}
              data-on={filter === id ? "" : undefined}
              onClick={() => setFilter(id)}
              className={styles.tabBtn}
            >
              {label}
              <span className={styles.tabCount}>{filterCounts[id]}</span>
            </button>
          ))}
        </div>
      </div>

      <ol className={styles.readingsList}>
        {visibleItems.map((item, idx) => (
          <li key={`${item.type}-${item.title}`} className={styles.readingRow}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                track("shelf_item_open", { type: item.type, title: item.title })
              }
              className={styles.readingLink}
            >
              <span className={styles.readingNum}>{pad2(idx + 1)}</span>

              <div className={styles.readingMain}>
                <div className={styles.readingTopLine}>
                  <span className={styles.readingTitle}>{item.title}</span>
                  <span className={styles.readingSub}>{item.sub}</span>
                </div>
                <p className={styles.readingDesc}>{item.desc}</p>
                {item.tags.length > 0 ? (
                  <div className={styles.readingMeta}>
                    {item.tags.map((tag) => (
                      <span key={tag} className={styles.readingTag}>
                        {formatTag(tag)}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className={styles.readingRight}>
                <span className={styles.readingKind}>
                  {item.type === "paper" ? "Paper" : "Blog"}
                </span>
                <span className={styles.readingArrow} aria-hidden="true">
                  ↗
                </span>
              </div>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

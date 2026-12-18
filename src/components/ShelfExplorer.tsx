"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { shelfInteractiveSections } from "@/data/shelfInteractive";
import ShelfCarousel from "@/components/ShelfCarousel";
import ShelfReadings from "@/components/ShelfReadings";
import styles from "./ShelfCarousel.module.css";

type ShelfTopTab = "books" | "papers";

export default function ShelfExplorer() {
  const [tab, setTab] = useState<ShelfTopTab>("books");
  const tabsRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);

  const counts = useMemo(() => {
    let books = 0;
    let papers = 0;
    let blogs = 0;
    for (const section of shelfInteractiveSections) {
      for (const item of section.items) {
        if (item.type === "book") books += 1;
        else if (item.type === "paper") papers += 1;
        else if (item.type === "blog") blogs += 1;
      }
    }
    return { books, papers, blogs, readings: papers + blogs };
  }, []);

  const syncIndicator = () => {
    const tabsEl = tabsRef.current;
    const ind = indRef.current;
    if (!tabsEl || !ind) return;
    const activeBtn = tabsEl.querySelector<HTMLButtonElement>(`button[data-top="${tab}"]`);
    if (!activeBtn) return;
    ind.style.width = `${activeBtn.offsetWidth}px`;
    ind.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  };

  useLayoutEffect(syncIndicator, [tab, counts]);

  useEffect(() => {
    const onResize = () => syncIndicator();
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  });

  return (
    <div className={styles.explorer}>
      <div className={styles.explorerTop}>
        <div ref={tabsRef} role="tablist" aria-label="Shelf sections" className={styles.tabs}>
          <span ref={indRef} className={styles.ind} aria-hidden="true" />
          <button
            type="button"
            role="tab"
            aria-selected={tab === "books"}
            data-top="books"
            data-on={tab === "books" ? "" : undefined}
            onClick={() => setTab("books")}
            className={styles.tabBtn}
          >
            Books
            <span className={styles.tabCount}>{counts.books}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "papers"}
            data-top="papers"
            data-on={tab === "papers" ? "" : undefined}
            onClick={() => setTab("papers")}
            className={styles.tabBtn}
          >
            Papers
            <span className={styles.tabCount}>{counts.readings}</span>
          </button>
        </div>
        <p className={styles.submeta}>
          {tab === "books"
            ? `${counts.books} books · systems, ML & languages`
            : `${counts.papers} papers · ${counts.blogs} engineering posts`}
        </p>
      </div>

      {tab === "books" ? <ShelfCarousel embedded /> : <ShelfReadings embedded />}
    </div>
  );
}

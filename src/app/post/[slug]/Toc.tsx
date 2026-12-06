"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/components/mdx/MdxContent";
import styles from "./article.module.css";

export default function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    const heads = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => !!el);
    let tops: number[] = [];
    const docTop = (el: HTMLElement) => {
      let y = 0;
      for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      return y;
    };
    const measure = () => {
      tops = heads.map(docTop);
    };
    const onScroll = () => {
      const line = window.scrollY + window.innerHeight * 0.3;
      let current = heads[0]?.id ?? null;
      tops.forEach((top, i) => {
        if (top <= line) current = heads[i].id;
      });
      setActive(current);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [items]);

  return (
    <nav className={styles.toc} aria-label="목차">
      <p className={styles.tocTitle}>CONTENTS</p>
      <ol>
        {items.map((i) => (
          <li key={i.id} data-depth={i.depth}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "location" : undefined}>
              {i.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

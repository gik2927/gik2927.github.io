"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import DiagonalScroll from "@/components/DiagonalScroll";
import { formatDate } from "@/lib/format";
import type { SearchablePost } from "@/lib/posts";
import { isTypingTarget, order } from "@/lib/ui";
import styles from "./post.module.css";

const PER_PAGE = 5;

function pageItems(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  let start = Math.max(2, Math.min(page - 1, count - 4));
  let end = Math.min(count - 1, Math.max(page + 1, 5));
  if (start === 3) start = 2;
  if (end === count - 2) end = count - 1;
  const items: (number | "…")[] = [1];
  if (start > 2) items.push("…");
  for (let n = start; n <= end; n++) items.push(n);
  if (end < count - 1) items.push("…");
  items.push(count);
  return items;
}

function countBy(values: string[]): Map<string, number> {
  const total = new Map<string, number>();
  values.forEach((v) => total.set(v, (total.get(v) ?? 0) + 1));
  return total;
}

function byCount(values: string[]): string[] {
  const total = countBy(values);
  return [...total.keys()].sort((a, b) => total.get(b)! - total.get(a)! || a.localeCompare(b));
}

const toTerms = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function highlight(text: string, re: RegExp | null): ReactNode {
  if (!re) return text;
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

function snippet(text: string, term: string): string {
  const at = text.toLowerCase().indexOf(term);
  if (at < 0) return "";
  let start = Math.max(0, at - 40);
  if (start > 0) start = text.indexOf(" ", start) + 1 || start;
  if (start > at) start = at;
  let end = Math.min(text.length, at + term.length + 80);
  if (end < text.length) end = text.lastIndexOf(" ", end) > at + term.length ? text.lastIndexOf(" ", end) : end;
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export default function PostList({ posts }: { posts: SearchablePost[] }) {
  const [category, setCategory] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [settled, setSettled] = useState(false);
  const listRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let alive = true;
    const entering = (listRef.current?.getAnimations({ subtree: true }) ?? []).filter(
      (a) => a.effect?.getComputedTiming().endTime !== Infinity,
    );
    Promise.allSettled(entering.map((a) => a.finished)).then(() => alive && setSettled(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || isTypingTarget(e.target)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const terms = useMemo(() => toTerms(query), [query]);
  const termRe = useMemo(
    () => (terms.length ? new RegExp(`(${terms.map(escapeRe).join("|")})`, "gi") : null),
    [terms],
  );

  const lowered = useMemo(
    () =>
      new Map(
        posts.map((p) => [
          p.slug,
          { head: [p.title, p.summary, p.category, p.tags.join(" ")].join(" ").toLowerCase(), body: p.text.toLowerCase() },
        ]),
      ),
    [posts],
  );

  const matched = useMemo(() => {
    if (!terms.length) return posts;
    return posts.filter((p) => {
      const { head, body } = lowered.get(p.slug)!;
      return terms.every((t) => head.includes(t) || body.includes(t));
    });
  }, [posts, terms, lowered]);

  const allCategories = useMemo(() => byCount(posts.map((p) => p.category)), [posts]);
  const allTags = useMemo(() => byCount(posts.flatMap((p) => p.tags)), [posts]);

  const inTag = tag ? matched.filter((p) => p.tags.includes(tag)) : matched;
  const inCategory = category ? matched.filter((p) => p.category === category) : matched;
  const categoryCounts = countBy(inTag.map((p) => p.category));
  const tagCounts = countBy(inCategory.flatMap((p) => [...new Set(p.tags)]));

  const shown = tag ? inCategory.filter((p) => p.tags.includes(tag)) : inCategory;

  const filterKey = `${query}\n${category ?? ""}\n${tag ?? ""}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const pageCount = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const page = paging.key === filterKey ? Math.min(Math.max(1, paging.page), pageCount) : 1;
  const goTo = (n: number) => setPaging({ key: filterKey, page: n });
  const visible = shown.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("page"));
    if (Number.isInteger(n) && n > 1) setPaging((p) => ({ ...p, page: n }));
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [page]);

  const reset = () => {
    setQuery("");
    setCategory(null);
    setTag(null);
    inputRef.current?.focus();
  };

  return (
    <>
      <div className={styles.side}>
        <header className={`${styles.header} ${styles.reveal}`} style={order(0)}>
          <h1 className={styles.title}>POSTS</h1>
        </header>

        <div role="search" className={`${styles.search} ${styles.reveal}`} style={order(1)}>
          <label htmlFor="post-search" className={styles.filterTitle}>
            SEARCH
          </label>
          <div className={styles.searchBox}>
            <span className={styles.searchInner}>
              <svg className={styles.searchIcon} viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5 21 21" />
              </svg>
              <input
                ref={inputRef}
                id="post-search"
                type="search"
                className={styles.searchInput}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button
                  type="button"
                  className={styles.searchClear}
                  onClick={() => setQuery("")}
                  aria-label="검색어 지우기"
                >
                  ×
                </button>
              ) : (
                <kbd className={styles.searchKey} aria-hidden="true">
                  /
                </kbd>
              )}
            </span>
          </div>
        </div>

        <nav className={`${styles.filter} ${styles.reveal}`} style={order(2)} aria-label="카테고리로 거르기">
          <h2 className={styles.filterTitle}>CATEGORY</h2>
          <ul className={styles.catList}>
            <li>
              <button
                type="button"
                className={styles.catBtn}
                aria-pressed={category === null}
                onClick={() => setCategory(null)}
              >
                <span>ALL</span>
                <small>{inTag.length}</small>
              </button>
            </li>
            {allCategories.map((c) => {
              const n = categoryCounts.get(c) ?? 0;
              return (
                <li key={c}>
                  <button
                    type="button"
                    className={styles.catBtn}
                    aria-pressed={category === c}
                    data-empty={n === 0 || undefined}
                    onClick={() => setCategory(category === c ? null : c)}
                  >
                    <span>{c}</span>
                    <small>{n}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav className={`${styles.filter} ${styles.reveal}`} style={order(3)} aria-label="태그로 거르기">
          <h2 className={styles.filterTitle}>TAGS</h2>
          <ul className={styles.tagList}>
            <li>
              <button type="button" className={styles.tagBtn} aria-pressed={tag === null} onClick={() => setTag(null)}>
                <span>ALL</span>
                <small>{inCategory.length}</small>
              </button>
            </li>
            {allTags.map((t) => {
              const n = tagCounts.get(t) ?? 0;
              return (
                <li key={t}>
                  <button
                    type="button"
                    className={styles.tagBtn}
                    aria-pressed={tag === t}
                    data-empty={n === 0 || undefined}
                    onClick={() => setTag(tag === t ? null : t)}
                  >
                    <span>{t}</span>
                    <small>{n}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <section ref={listRef} className={styles.listArea} aria-label="글 목록">
        <p className={styles.count} aria-live="polite">
          {query.trim() && <span className={styles.countChip}>“{query.trim()}”</span>}
          {category && <span className={styles.countChip}>{category}</span>}
          {tag && <span className={styles.countChip}>#{tag}</span>}
          <span>{shown.length} POSTS</span>
          {pageCount > 1 && (
            <span>
              PAGE {page}/{pageCount}
            </span>
          )}
        </p>

        <DiagonalScroll
          className={styles.frame}
          watch={`${page}:${visible.map((p) => p.slug).join(" ")}`}
          topKey={`${filterKey}\n${page}`}
        >
          {shown.length === 0 ? (
            <div className={styles.empty} data-along>
              <p className={styles.emptyTitle}>NO RESULTS</p>
              <p>조건에 맞는 글이 없어요. 다른 검색어나 태그로 찾아보세요.</p>
              <button type="button" className={styles.tagBtn} onClick={reset}>
                <span>검색 초기화</span>
              </button>
            </div>
          ) : (
            <ol className={styles.list}>
              {visible.map((p, i) => {
                const { head } = lowered.get(p.slug)!;
                const bodyOnly = terms.find((t) => !head.includes(t));
                const desc = bodyOnly ? snippet(p.text, bodyOnly) : p.summary;
                return (
                  <li
                    key={p.slug}
                    className={`${styles.item} ${settled ? styles.appear : styles.reveal}`}
                    style={settled ? undefined : order(4 + i)}
                    data-along
                  >
                    <Link href={`/post/${p.slug}`} className={styles.entry}>
                      <span className={styles.plate}>
                        <span className={styles.content}>
                          <span className={styles.top}>
                            <span className={styles.category} data-on={p.category === category || undefined}>
                              {highlight(p.category, termRe)}
                            </span>
                            <time dateTime={p.date} className={styles.date}>
                              {formatDate(p.date)}
                            </time>
                            <span className={styles.minutes}>{p.readingMinutes} MIN READ</span>
                            {p.draft && <span className={styles.draft}>DRAFT</span>}
                          </span>
                          <span className={styles.postTitle}>{highlight(p.title, termRe)}</span>
                          {desc && (
                            <span className={styles.summary}>
                              {bodyOnly && <span className={styles.inBody}>본문</span>}
                              {highlight(desc, termRe)}
                            </span>
                          )}
                          <span className={styles.tags}>
                            {p.tags.map((t) => (
                              <span key={t} className={styles.tag} data-on={t === tag || undefined}>
                                {highlight(t, termRe)}
                              </span>
                            ))}
                          </span>
                        </span>
                        <span className={styles.arrow} aria-hidden="true">
                          →
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}

          {pageCount > 1 && (
            <nav className={styles.pages} aria-label="페이지" data-along>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={page === 1}
                onClick={() => goTo(page - 1)}
                aria-label="이전 페이지"
              >
                <span>←</span>
              </button>
              <ol className={styles.pageNums}>
                {pageItems(page, pageCount).map((n, i) =>
                  n === "…" ? (
                    <li key={`gap${i}`} className={styles.pageGap} aria-hidden="true">
                      …
                    </li>
                  ) : (
                    <li key={n}>
                      <button
                        type="button"
                        className={styles.pageBtn}
                        aria-current={n === page ? "page" : undefined}
                        aria-label={`${n}페이지`}
                        onClick={() => goTo(n)}
                      >
                        <span>{n}</span>
                      </button>
                    </li>
                  ),
                )}
              </ol>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={page === pageCount}
                onClick={() => goTo(page + 1)}
                aria-label="다음 페이지"
              >
                <span>→</span>
              </button>
            </nav>
          )}
        </DiagonalScroll>
      </section>
    </>
  );
}

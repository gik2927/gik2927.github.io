import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { renderMdx } from "@/components/mdx/MdxContent";
import { formatDate } from "@/lib/format";
import { getAllPosts, getPost } from "@/lib/posts";
import Toc from "./Toc";
import styles from "./article.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = getPost((await params).slug);
  if (!found) return {};
  const { post } = found;
  return {
    title: post.title,
    description: post.summary,
    openGraph: { type: "article", title: post.title, description: post.summary, publishedTime: post.date },
  };
}

export default async function PostPage({ params }: Props) {
  const found = getPost((await params).slug);
  if (!found) notFound();
  const { post, older, newer } = found;
  const { content, toc } = await renderMdx(post.content);

  return (
    <main className={styles.page}>
      <article className={styles.article}>
        <header className={styles.header}>
          <Link href="/post" className={styles.back}>
            <span>← POSTS</span>
          </Link>
          <ul className={styles.tags} aria-label="태그">
            {post.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <h1 className={styles.title}>{post.title}</h1>
          <p className={styles.meta}>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">/</span>
            <span>{post.readingMinutes} MIN READ</span>
            {post.draft && <span className={styles.draft}>DRAFT</span>}
          </p>
        </header>

        <div className={styles.prose}>
          {content}
        </div>
      </article>

      {toc.length > 1 && (
        <aside className={styles.aside}>
          <Toc items={toc} />
        </aside>
      )}

      {(older || newer) && (
        <nav className={styles.pager} aria-label="다른 글">
          {older ? (
            <Link href={`/post/${older.slug}`} className={styles.pagerLink} data-dir="older">
              <span className={styles.pagerInner}>
                <small>← OLDER</small>
                <strong>{older.title}</strong>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={`/post/${newer.slug}`} className={styles.pagerLink} data-dir="newer">
              <span className={styles.pagerInner}>
                <small>NEWER →</small>
                <strong>{newer.title}</strong>
              </span>
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { cache } from "react";

const POSTS_DIR = path.join(process.cwd(), "content/posts");

type PostMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  category: string;
  tags: string[];
  draft: boolean;
  readingMinutes: number;
};

type Post = PostMeta & { content: string };

const showDrafts = process.env.NODE_ENV !== "production";

const DEFAULT_CATEGORY = "ETC";

function toDateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "");
}

const CODE_FENCE = /```[\s\S]*?```/g;
function readingMinutes(content: string): number {
  const code = (content.match(CODE_FENCE) ?? []).join("").length;
  const text = content.replace(CODE_FENCE, "").replace(/\s+/g, "");
  return Math.max(1, Math.round(text.length / 500 + code / 1500));
}

function readPost(file: string): Post {
  const slug = file.replace(/\.mdx$/, "");
  const { data, content } = matter(fs.readFileSync(path.join(POSTS_DIR, file), "utf8"));
  return {
    slug,
    title: String(data.title ?? slug),
    date: toDateString(data.date),
    summary: String(data.summary ?? ""),
    category: String(data.category ?? "").trim() || DEFAULT_CATEGORY,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    draft: Boolean(data.draft),
    readingMinutes: readingMinutes(content),
    content,
  };
}

const allPosts = cache((): Post[] => {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".mdx"))
    .map(readPost)
    .filter((p) => showDrafts || !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
});

export function getAllPosts(): PostMeta[] {
  return allPosts().map(({ content, ...meta }) => meta);
}

export type SearchablePost = PostMeta & { text: string };

function plainText(content: string): string {
  return content
    .replace(/^```.*$/gm, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|~-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getSearchablePosts(): SearchablePost[] {
  return allPosts().map(({ content, ...meta }) => ({ ...meta, text: plainText(content) }));
}

export function getPost(slug: string): { post: Post; older?: PostMeta; newer?: PostMeta } | null {
  const posts = allPosts();
  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  return { post: posts[i], older: posts[i + 1], newer: posts[i - 1] };
}

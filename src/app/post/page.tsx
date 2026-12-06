import type { Metadata } from "next";
import Backdrop from "@/components/Backdrop";
import { getSearchablePosts } from "@/lib/posts";
import PostList from "./PostList";
import styles from "./post.module.css";

export const metadata: Metadata = {
  title: "Posts",
};

export default function PostIndexPage() {
  const posts = getSearchablePosts();

  return (
    <main className={styles.page}>
      <Backdrop word="CONTENTS" alpha={0.08} />
      <PostList posts={posts} />
    </main>
  );
}

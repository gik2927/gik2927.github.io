import type { Metadata } from "next";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "404",
};

export default function NotFound() {
  return (
    <main className={styles.page}>
      <h1 className={styles.srOnly}>페이지를 찾을 수 없어요 (404)</h1>
      <p className={styles.backdrop} aria-hidden="true">
        404
      </p>
    </main>
  );
}

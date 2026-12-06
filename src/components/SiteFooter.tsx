import { SITE_NAME } from "@/lib/site";
import styles from "./SiteFooter.module.css";

const START_YEAR = 2026;

export default function SiteFooter() {
  const year = new Date().getFullYear();
  const years = year > START_YEAR ? `${START_YEAR}–${year}` : `${START_YEAR}`;

  return (
    <footer className={styles.footer}>
      <p className={styles.inner}>
        <span>
          © {years} <span className={styles.owner}>{SITE_NAME}</span>
        </span>
        <span className={styles.dot} aria-hidden="true" />
        <span className={styles.rights}>All rights reserved.</span>
      </p>
    </footer>
  );
}

import type { CSSProperties } from "react";
import styles from "./Backdrop.module.css";

export default function Backdrop({ word, alpha = 0.1 }: { word: string; alpha?: number }) {
  return (
    <p className={styles.backdrop} style={{ "--len": word.length, "--alpha": alpha } as CSSProperties} aria-hidden="true">
      {word}
    </p>
  );
}

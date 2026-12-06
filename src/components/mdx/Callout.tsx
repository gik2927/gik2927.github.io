import type { ReactNode } from "react";
import styles from "./Callout.module.css";

const LABEL = { note: "NOTE", warn: "WARNING", tip: "TIP" } as const;

export default function Callout({
  type = "note",
  title,
  children,
}: {
  type?: keyof typeof LABEL;
  title?: string;
  children: ReactNode;
}) {
  return (
    <aside className={styles.callout} data-type={type}>
      <p className={styles.head}>
        <span className={styles.label}>{LABEL[type] ?? LABEL.note}</span>
        {title && <strong>{title}</strong>}
      </p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}

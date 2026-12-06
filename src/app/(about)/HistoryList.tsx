"use client";

import DiagonalScroll from "@/components/DiagonalScroll";
import { order } from "@/lib/ui";
import styles from "./about.module.css";

type HistoryEntry = { period: string; title: string; org: string; desc?: string };
export type HistoryGroup = { category: string; items: HistoryEntry[] };

export default function HistoryList({ groups, startOrder = 0 }: { groups: HistoryGroup[]; startOrder?: number }) {
  let n = startOrder;
  const next = () => order(n++);

  return (
    <DiagonalScroll className={styles.historyFrame} watch={groups}>
      {groups.map((group) => (
        <section key={group.category} className={styles.group}>
          <h3 className={`${styles.groupTitle} ${styles.reveal}`} style={next()} data-along>
            <span className={styles.groupName}>{group.category}</span>
          </h3>
          <ol className={styles.list}>
            {group.items.map((e) => (
              <li key={e.period + e.title} className={`${styles.item} ${styles.reveal}`} style={next()} data-along>
                <div className={styles.entry} tabIndex={0}>
                  <div className={styles.plate}>
                    <div className={styles.content}>
                      <div className={styles.top}>
                        <p className={styles.itemTitle}>{e.title}</p>
                        <p className={styles.period}>{e.period}</p>
                      </div>
                      <p className={styles.band}>
                        <span>{e.org}</span>
                      </p>
                      {e.desc && (
                        <div className={styles.more}>
                          <div>
                            <p className={styles.desc}>{e.desc}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </DiagonalScroll>
  );
}

import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { order } from "@/lib/ui";
import Image from "next/image";
import Link from "next/link";
import Backdrop from "@/components/Backdrop";
import styles from "./about.module.css";
import HistoryList, { type HistoryGroup } from "./HistoryList";

export const metadata: Metadata = {
  title: "About",
};

const PROFILE: {
  name: string;
  image?: string;
  role: string;
  bio: string[];
  meta: string;
} = {
  name: SITE_NAME,
  image: "/4.png",
  role: "Cyber Security Student",
  bio: ["An Aspiring White Hacker"],
  meta: "Focus on web security and bug hunting\nCurrently serving in the military.",
};

const CONTACTS: { label: string; value: string; href: string }[] = [
  { label: "EMAIL", value: "gik2927@gmail.com", href: "mailto:gik2927@gmail.com" },
  { label: "GITHUB", value: "@gik2927", href: "https://github.com/gik2927" },
  { label: "DISCORD", value: "ingkukang", href: "https://discord.com/users/ingkukang" },
  { label: "LINKEDIN", value: "강인규", href: "https://www.linkedin.com/in/인규-강-3208863b1" },
];

const HISTORY: HistoryGroup[] = [
  {
    category: "EDUCATION",
    items: [
      { period: "2025", title: "KISA Academy", org: "Bug Hunting" },
      { period: "2025", title: "Dreamhack Hackademy", org: "Cyber Security" },
      { period: "2025 — present", title: "SangMyung University", org: "Cyber Security" },
    ],
  },
  {
    category: "ACTIVITIES",
    items: [
      { period: "2026.7 — present", title: "ROKA", org: "Cyber Security Soldier" },
      { period: "2026.4 — 2026.6", title: "Redlabs", org: "Research Team" },
      { period: "2025.9 — present", title: "Fermion", org: "CTF Team" },
    ],
  },
  {
    category: "REPORTS",
    items: [
      { period: "2026.7", title: "CVE-2026-59881", org: "AIOHTTP" },
      { period: "2026.6", title: "CVE-2026-48061", org: "Litestar" },
      { period: "2026.5", title: "Bug fix", org: "Python-multipart 0.0.28" },
      { period: "2025.7", title: "PATCHDAY", org: "#824 Bug Bounty" },
    ],
  },
];

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <Backdrop word="WHOAMI" />

      <div className={styles.left}>
        <header className={`${styles.header} ${styles.reveal}`} style={order(0)}>
          <h1 className={styles.title}>ABOUT</h1>
        </header>

        <section className={`${styles.card} ${styles.reveal}`} style={order(1)} aria-label="프로필">
          <div className={styles.cardInner}>
            <div className={styles.identity}>
              <div className={styles.avatar}>
                <div className={styles.avatarFrame}>
                  <div className={styles.avatarPhoto}>
                    {PROFILE.image ? (
                      <Image src={PROFILE.image} alt={`${PROFILE.name} 프로필 사진`} fill sizes="160px" priority />
                    ) : (
                      <span aria-hidden="true">{PROFILE.name.charAt(0)}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className={styles.nameBlock}>
                <h2 className={styles.name}>{PROFILE.name}</h2>
                <p className={styles.role}>{PROFILE.role}</p>
              </div>
            </div>

            <div className={styles.bio}>
              {PROFILE.bio.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>

            <p className={styles.meta}>{PROFILE.meta}</p>
          </div>
        </section>

        <nav className={styles.postsNav} aria-label="다른 페이지">
          <div className={styles.reveal} style={order(2)}>
            <Link href="/post" className={`${styles.contactBtn} ${styles.postsBtn}`}>
              <span className={styles.contactPlate}>
                <span className={styles.contactInner}>
                  <span className={styles.contactLabel}>POSTS</span>
                  <span className={styles.contactValue}>글 목록 보기</span>
                  <span className={styles.contactArrow} aria-hidden="true">
                    →
                  </span>
                </span>
              </span>
            </Link>
          </div>
        </nav>

        <section className={styles.contact} aria-labelledby="contact-title">
          <h2 id="contact-title" className={`${styles.contactTitle} ${styles.reveal}`} style={order(3)}>
            CONTACT
          </h2>
          <ul className={styles.contactGrid}>
            {CONTACTS.map((c, i) => {
              const external = !c.href.startsWith("mailto:");
              return (
                <li key={c.label} className={styles.reveal} style={order(4 + i)}>
                  <a
                    className={styles.contactBtn}
                    href={c.href}
                    {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    <span className={styles.contactPlate}>
                      <span className={styles.contactInner}>
                        <span className={styles.contactLabel}>{c.label}</span>
                        <span className={styles.contactValue}>{c.value}</span>
                        <span className={styles.contactArrow} aria-hidden="true">
                          →
                        </span>
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <aside className={styles.history} aria-label="교육 및 활동">
        <HistoryList groups={HISTORY} startOrder={2} />
      </aside>
    </main>
  );
}

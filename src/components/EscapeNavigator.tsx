"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { isTypingTarget } from "@/lib/ui";
import styles from "./EscapeNavigator.module.css";

function escapeTarget(pathname: string): { href: string; label: string } | null {
  if (/^\/post\/[^/]+\/?$/.test(pathname)) return { href: "/post", label: "POSTS" };
  if (/^\/post\/?$/.test(pathname)) return { href: "/", label: "HOME" };
  return null;
}

export default function EscapeNavigator() {
  const router = useRouter();
  const target = escapeTarget(usePathname());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat || e.defaultPrevented) return;
      if (e.isComposing || e.keyCode === 229) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (isTypingTarget(e.target)) return;

      const to = escapeTarget(window.location.pathname);
      if (!to) return;
      e.preventDefault();
      router.push(to.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  if (!target) return null;
  const { label } = target;
  return (
    <Link href={target.href} className={styles.hint} aria-label={`뒤로 가기 (Esc): ${label}`}>
      <span className={styles.inner}>
        <span>PRESS</span>
        <kbd className={styles.key}>ESC</kbd>
        <span>TO GO BACK</span>
        <span className={styles.to}>
          <i>→</i> {label}
        </span>
      </span>
    </Link>
  );
}

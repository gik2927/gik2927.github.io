"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./DiagonalScroll.module.css";

const MIN_THUMB = 40;

const SLOPE_DEG = 12;
const DIAGONAL_MQ = "(min-width: 1181px)";

function useDiagonalScroll(watch?: unknown) {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current!;
    const el = scrollRef.current!;
    const track = trackRef.current!;
    const thumb = thumbRef.current!;
    const hint = hintRef.current!;
    const mq = window.matchMedia(DIAGONAL_MQ);
    const k = Math.tan((SLOPE_DEG * Math.PI) / 180);
    const nodes = Array.from(el.querySelectorAll<HTMLElement>("[data-along]"));
    let raf = 0;

    const update = () => {
      raf = 0;
      const on = mq.matches;
      const h = el.clientHeight;
      const top = el.scrollTop;
      const scrollH = el.scrollHeight;
      const tops = nodes.map((n) => n.offsetTop);

      frame.style.setProperty("--shift-max", on ? `${h * k}px` : "0px");
      nodes.forEach((n, i) => n.style.setProperty("--x", on ? `${(h - (tops[i] - top)) * k}px` : "0px"));

      const max = scrollH - h;
      const show = on && max > 1;
      track.hidden = !show;
      hint.hidden = !(show && top < max - 8);
      if (show) {
        const th = Math.max(MIN_THUMB, (h * h) / scrollH);
        thumb.style.height = `${th}px`;
        thumb.style.transform = `translateY(${(top / max) * (h - th)}px)`;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    let dragY = 0;
    let dragTop = 0;
    const ratio = () => {
      const max = el.scrollHeight - el.clientHeight;
      return max / Math.max(1, el.clientHeight - thumb.offsetHeight);
    };
    const onThumbDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragY = e.clientY;
      dragTop = el.scrollTop;
      thumb.setPointerCapture(e.pointerId);
      thumb.dataset.dragging = "";
    };
    const onThumbMove = (e: PointerEvent) => {
      if (!thumb.hasPointerCapture(e.pointerId)) return;
      el.scrollTop = dragTop + (e.clientY - dragY) * ratio();
    };
    const onThumbUp = (e: PointerEvent) => {
      if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId);
      delete thumb.dataset.dragging;
    };
    const onTrackDown = (e: PointerEvent) => {
      const r = track.getBoundingClientRect();
      const th = thumb.offsetHeight;
      const t = (e.clientY - r.top - th / 2) / Math.max(1, r.height - th);
      el.scrollTo({ top: t * (el.scrollHeight - el.clientHeight), behavior: "smooth" });
    };

    update();
    el.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    mq.addEventListener("change", schedule);
    thumb.addEventListener("pointerdown", onThumbDown);
    thumb.addEventListener("pointermove", onThumbMove);
    thumb.addEventListener("pointerup", onThumbUp);
    thumb.addEventListener("pointercancel", onThumbUp);
    track.addEventListener("pointerdown", onTrackDown);
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    nodes.forEach((n) => ro.observe(n));

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mq.removeEventListener("change", schedule);
      thumb.removeEventListener("pointerdown", onThumbDown);
      thumb.removeEventListener("pointermove", onThumbMove);
      thumb.removeEventListener("pointerup", onThumbUp);
      thumb.removeEventListener("pointercancel", onThumbUp);
      track.removeEventListener("pointerdown", onTrackDown);
      ro.disconnect();
    };
  }, [watch]);

  return { frameRef, scrollRef, trackRef, thumbRef, hintRef };
}

export default function DiagonalScroll({
  className,
  watch,
  topKey,
  children,
}: {
  className?: string;
  watch?: unknown;
  topKey?: unknown;
  children: ReactNode;
}) {
  const { frameRef, scrollRef, trackRef, thumbRef, hintRef } = useDiagonalScroll(watch);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [topKey, scrollRef]);

  return (
    <div ref={frameRef} className={className ? `${styles.frame} ${className}` : styles.frame}>
      <div ref={scrollRef} className={styles.scroll}>
        {children}
      </div>
      <div ref={trackRef} className={styles.track} aria-hidden="true" hidden>
        <div ref={thumbRef} className={styles.thumb} />
      </div>
      <div ref={hintRef} className={styles.hint} aria-hidden="true" hidden>
        <span>SCROLL</span>
        <i />
      </div>
    </div>
  );
}

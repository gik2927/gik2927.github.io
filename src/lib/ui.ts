import type { CSSProperties } from "react";

export const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

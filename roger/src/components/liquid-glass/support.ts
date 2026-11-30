import { useEffect, useState } from "react";

/**
 * True when the browser can run an SVG filter inside backdrop-filter
 * (Chromium on desktop and Android: Chrome, Edge, Arc, Brave, Opera).
 * Safari and Firefox fall back to blur + saturate + rim light.
 */
export function canRefract(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  if (/Firefox|FxiOS/i.test(ua)) return false;
  // Every iOS browser is WebKit underneath.
  if (/iPhone|iPad|iPod/i.test(ua) || /CriOS|EdgiOS/i.test(ua)) return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  if (brands && brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand))) return true;
  return /Chrome\/|Chromium\//.test(ua) && !/Version\/[\d.]+ Safari/.test(ua);
}

/** SSR safe: false on the server and first paint, then the real answer. */
export function useRefractionSupport(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(canRefract()), []);
  return ok;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduce;
}

"use client";

import { useEffect, useState } from "react";

const KEY = "roger.grain";

/**
 * Grain, everywhere, scaled by one number (--grain-k). The chosen amount is kept in this browser.
 * The slider itself only shows on the preview with ?tweak=1 in the address.
 */
export function GrainTweak() {
  const [k, setK] = useState(1);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved > 0 || saved === 0) {
      if (localStorage.getItem(KEY) !== null) setK(saved);
    }
    setShow(new URLSearchParams(window.location.search).get("tweak") === "1");
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--grain-k", String(k));
  }, [k]);
  if (!show) return null;
  const set = (v: number) => {
    setK(v);
    localStorage.setItem(KEY, String(v));
  };
  return (
    <div className="grain-tweak">
      <label htmlFor="grain-k">
        <span>Grain</span>
        <span>{Math.round(k * 100)}%</span>
      </label>
      <input id="grain-k" type="range" min={0} max={3} step={0.05} value={k} onChange={(e) => set(Number(e.target.value))} />
      <button
        type="button"
        onClick={() => {
          localStorage.removeItem(KEY);
          setK(1);
        }}
      >
        Reset
      </button>
    </div>
  );
}

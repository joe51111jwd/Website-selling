"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ctaLong, ctaShort } from "@/data/v3-copy";
import { Mark } from "./v3/mark";
import { StartLink } from "./v3/start-link";

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/#price", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
];

// Pages that open on a sky plate, so the header is right before the first scroll is read.
const skyTop = ["/", "/agents", "/pricing", "/faq"];
const nightTop = ["/zack", "/how-it-works"];
const washTop: string[] = [];

// No header button on /start/*, /signin and /app/* (spec A.3). Unlisted pages keep their
// own exclusion through navFor(path) in the live header; merge this file into that one.
const noButton = (p: string) => p.startsWith("/start") || p.startsWith("/signin") || p.startsWith("/app");

export function SiteHeader() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const [tone, setTone] = useState<"ground" | "sky" | "wash" | "vault" | "night">(nightTop.includes(pathname) ? "night" : skyTop.includes(pathname) ? "sky" : washTop.includes(pathname) ? "wash" : "ground");
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const [top, setTop] = useState(true);

  // The header takes the tone of the chapter underneath it.
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const y = (ref.current?.offsetHeight ?? 60) / 2;
      let t: "ground" | "sky" | "wash" | "vault" | "night" = "ground";
      for (const el of document.querySelectorAll<HTMLElement>("[data-tone]")) {
        const r = el.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) t = el.dataset.tone === "sky" ? "sky" : el.dataset.tone === "wash" ? "wash" : el.dataset.tone === "vault" ? "vault" : el.dataset.tone === "night" ? "night" : "ground";
      }
      setTone(t);
      setTop(window.scrollY < 12);
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [pathname]);

  // the menu closes when a link in it is followed
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  return (
    <header ref={ref} className="site-header" data-tone={open ? "ground" : tone} data-top={top}>
      <div className="wrap bar">
        <Link href="/" className="brand" aria-label="Roger, home">
          <Mark />
          Roger
        </Link>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-right">
          {/* A signed-in visitor sees "Open Roger" to /app in place of both. The app exposes the helper. */}
          <a href="/signin" className="signin">
            Sign in
          </a>
          {!noButton(pathname) && (
            <StartLink className="btn btn-sm">
              <span className="cta-short">{ctaShort}</span>
              <span className="cta-long">{ctaLong}</span>
            </StartLink>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Switch between light and dark"
            onClick={() => {
              const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
              document.documentElement.dataset.theme = next;
              try { localStorage.setItem("roger.theme2", next); } catch {}
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <circle cx="9" cy="9" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M9 2.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
            </svg>
          </button>
          {/* the phone menu is a native disclosure, so it opens with scripts off too */}
          <details className="menu" ref={menu} onToggle={(e) => setOpen(e.currentTarget.open)}>
            <summary className="icon-btn menu-btn" aria-label={open ? "Close menu" : "Open menu"}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path className="menu-open" d="M3 6.5h14M3 13.5h14" />
                <path className="menu-close" d="M4 4l12 12M16 4L4 16" />
              </svg>
            </summary>
            <nav className="mobile-nav" aria-label="Main, mobile">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => menu.current && (menu.current.open = false)}>
                  {l.label}
                </Link>
              ))}
              <a href="/signin">Sign in</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

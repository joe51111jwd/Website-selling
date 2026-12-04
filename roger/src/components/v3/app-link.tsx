"use client";

import { useEffect, useState, type ReactNode } from "react";
import { siteConfig } from "@/data/config";

/**
 * A link into the Roger app that carries this page's query string with it (path, cur, ref, zack,
 * utm). Without scripts it still goes to the right page, just without the query.
 */
export function AppLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const base = `${siteConfig.appUrl}${to}`;
  const [href, setHref] = useState(base);
  useEffect(() => setHref(base + window.location.search), [base]);
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

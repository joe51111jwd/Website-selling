import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/mona-sans/wdth.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CurrencyProvider } from "@/components/v3/currency";
import { siteConfig } from "@/data/config";

// Share links resolve against the address the site is served from: meetroger.ai once live, otherwise
// this Vercel deployment (its branch address for previews), so a shared preview shows its own card.
const vercelHost = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : (process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL);
const base = process.env.ROGER_LIVE === "1" || !vercelHost ? siteConfig.url : `https://${vercelHost}`;

// The share card: 1200 by 630, about 140 KB.
const card = { url: "/og/roger-easy-button.jpg", width: 1200, height: 630, alt: "Roger: The easy button for Real Estate AI", type: "image/jpeg" };

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: "Roger: The easy button for Real Estate AI", template: "%s · Roger" },
  description:
    "Roger is the easy button for real estate agents and brokers who know AI matters. Every Monday, three battle-tested ideas for your AI agents, each with a full playbook. Your first two are free.",
  openGraph: {
    title: "Roger: The easy button for Real Estate AI",
    description: "For real estate agents and brokers: three battle-tested ideas for your AI agents every Monday, each with a full playbook. Your first two are free.",
    siteName: "Roger",
    type: "website",
    images: [card],
  },
  twitter: {
    card: "summary_large_image",
    title: "Roger: The easy button for Real Estate AI",
    description: "For real estate agents and brokers: three battle-tested ideas for your AI agents every Monday.",
    images: [card],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Light is the default for everyone. Dark is the visitor's own choice, from the header. */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js");try{document.documentElement.dataset.theme=localStorage.getItem("roger.theme2")==="dark"?"dark":"light"}catch(e){}` }} />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <CurrencyProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </CurrencyProvider>
      </body>
    </html>
  );
}

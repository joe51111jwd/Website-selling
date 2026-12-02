import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/mona-sans/wdth.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GrainTweak } from "@/components/v3/grain-tweak";
import { CurrencyProvider } from "@/components/v3/currency";
import { siteConfig } from "@/data/config";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: "Roger: The easy button for Real Estate AI", template: "%s · Roger" },
  description:
    "Roger is the easy button for real estate agents and brokers who know AI matters. Every Monday, three battle-tested ideas for your AI agents, each with a full playbook. Your first two are free.",
  openGraph: {
    title: "Roger: The easy button for Real Estate AI",
    description: "For real estate agents and brokers: three battle-tested ideas for your AI agents every Monday, each with a full playbook. Your first two are free.",
    siteName: "Roger",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Roger: The easy button for Real Estate AI",
    description: "For real estate agents and brokers: three battle-tested ideas for your AI agents every Monday.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Light is the default for everyone. Dark is the visitor's own choice, from the header. */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js");try{document.documentElement.dataset.theme=localStorage.getItem("roger.theme2")==="dark"?"dark":"light"}catch(e){}` }} />
        <link rel="preload" as="image" href="/sky2/day.webp" />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <CurrencyProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <GrainTweak />
        </CurrencyProvider>
      </body>
    </html>
  );
}

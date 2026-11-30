import Link from "next/link";
import { siteConfig } from "@/data/config";
import { ctaLong, footerTagline } from "@/data/v3-copy";
import { StartLink } from "./v3/start-link";

export function SiteFooter() {
  return (
    <footer className="site-footer" data-tone="ground">
      <div className="wrap">
        <div className="foot-top">
          <p className="foot-tag">{footerTagline}</p>
          <StartLink>{ctaLong}</StartLink>
        </div>
        <div className="foot-cols">
          <div>
            <h3>Roger</h3>
            <ul>
              <li><Link href="/how-it-works">How it works</Link></li>
              <li><Link href="/pricing">Pricing</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h3>More</h3>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/library">Use cases</Link></li>
              <li><Link href="/agents">For people who run AI agents</Link></li>
            </ul>
          </div>
          <div>
            <h3>Legal</h3>
            <ul>
              <li><Link href="/privacy">Privacy</Link></li>
              <li><Link href="/terms">Terms</Link></li>
            </ul>
          </div>
          <div>
            <h3>Contact</h3>
            <ul>
              <li><a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a></li>
              <li className="ink-2">{siteConfig.name}, {siteConfig.city}</li>
            </ul>
          </div>
        </div>
      </div>
      <span className="foot-word" aria-hidden="true">Roger</span>
    </footer>
  );
}

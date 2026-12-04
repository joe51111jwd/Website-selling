import type { NextConfig } from "next";
import { siteConfig } from "./src/data/config";

// Sign-in and the AI agent setup belong to the Roger app; this site hands over to it. When the site
// is merged into the app (or served as meetroger.ai itself), the app's own routes answer instead.
const app = process.env.ROGER_LIVE === "1" ? [] : [
  { source: "/signin", destination: `${siteConfig.appUrl}/signin`, permanent: false },
  { source: "/getstarted", destination: `${siteConfig.appUrl}/getstarted`, permanent: false },
];

const config: NextConfig = {
  async redirects() {
    return [
      { source: "/apply", destination: "/start", permanent: false },
      // as on live v1: pricing is a section of the homepage, and the agents page folds into it
      { source: "/pricing", destination: "/#price", permanent: false },
      { source: "/agents", destination: "/", permanent: false },
      ...app,
    ];
  },
  async headers() {
    // Nothing is indexed until the site is switched live on meetroger.ai (set ROGER_LIVE=1 there).
    if (process.env.ROGER_LIVE === "1") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default config;

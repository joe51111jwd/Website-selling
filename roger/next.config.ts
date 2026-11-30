import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [
      { source: "/apply", destination: "/start", permanent: false },
      // as on live v1: pricing is a section of the homepage, and the agents page folds into it
      { source: "/pricing", destination: "/#price", permanent: false },
      { source: "/agents", destination: "/", permanent: false },
    ];
  },
  async headers() {
    // Nothing is indexed until the site is switched live on meetroger.ai (set ROGER_LIVE=1 there).
    if (process.env.ROGER_LIVE === "1") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default config;

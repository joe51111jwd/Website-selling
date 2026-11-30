import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [{ source: "/apply", destination: "/start", permanent: false }];
  },
  async headers() {
    // Nothing is indexed until the site is switched live on meetroger.ai (set ROGER_LIVE=1 there).
    if (process.env.ROGER_LIVE === "1") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default config;

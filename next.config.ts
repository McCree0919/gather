import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Our local illustrations and photos are pre-encoded as small WebPs.
  images: { unoptimized: true },
};

export default config;

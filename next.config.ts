import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Backyard photos are large; allow generous payloads to the route handlers.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;

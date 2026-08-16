import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ten katalog jest korzeniem projektu (obok istnieje drugi lockfile piętro wyżej)
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
    ],
  },
};

export default nextConfig;

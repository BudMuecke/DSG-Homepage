import path from "node:path";
import type { NextConfig } from "next";

// Origin of the Angular frontend. It is served from a different host than this
// API, so the browser needs an explicit CORS grant.
//   production: https://dsg-gaming.de
//   local dev:  http://localhost:4200
const FRONTEND_ORIGIN =
  process.env.CORS_ALLOWED_ORIGIN ?? "https://dsg-gaming.de";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  serverExternalPackages: ['node-cron'],
  output: 'standalone',
  allowedDevOrigins: ['unifier-sweep-dynamic.ngrok-free.dev'],
  images: {
    remotePatterns: [],
    dangerouslyAllowLocalIP: true,
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: FRONTEND_ORIGIN },
          // GET only, deliberately. The POST routes (match-end, server-status,
          // sync, seasons/close) are server-to-server and guarded by
          // AAR_WEBHOOK_SECRET — no browser should ever reach them, and not
          // listing POST here keeps a foreign page from trying.
          { key: "Access-Control-Allow-Methods", value: "GET, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
          // Caches must not serve one origin's response to another
          { key: "Vary", value: "Origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

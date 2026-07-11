import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['node-cron'],
  output: 'standalone',
  allowedDevOrigins: ['unifier-sweep-dynamic.ngrok-free.dev'],
  images: {
    remotePatterns: [],
    dangerouslyAllowLocalIP: true,
  },
};

export default nextConfig;

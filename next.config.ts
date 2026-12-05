import type { NextConfig } from "next";

const backendBase = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/cart",
        destination: `${backendBase}/api/v1/cart`,
      },
      {
        source: "/api/cart/:path*",
        destination: `${backendBase}/api/v1/cart/:path*`,
      },
      {
        source: "/api/locations/:path*",
        destination: `${backendBase}/api/v1/locations/:path*`,
      },
      {
        source: "/api/addresses",
        destination: `${backendBase}/api/v1/addresses`,
      },
      {
        source: "/api/addresses/:path*",
        destination: `${backendBase}/api/v1/addresses/:path*`,
      },
      {
        source: "/api/orders",
        destination: `${backendBase}/api/v1/orders`,
      },
      {
        source: "/api/orders/:path*",
        destination: `${backendBase}/api/v1/orders/:path*`,
      },
      {
        source: "/api/admin/:path*",
        destination: `${backendBase}/api/v1/admin/:path*`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${backendBase}/api/v1/:path*`,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

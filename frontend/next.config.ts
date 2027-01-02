import type { NextConfig } from "next";

// The address comes from .env.local, never from the code. It is read when the
// server starts or the site is built, and the browser never sees it.
const backendUrl = process.env.PLEXA_API_URL;

if (!backendUrl) {
  throw new Error(
    "PLEXA_API_URL is not set. Copy .env.example to .env.local and try again.",
  );
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  turbopack: {
    rules: {
      // Only globals.css imports Tailwind. Matching every .css file here would
      // also catch the *.module.css files and remove their class names.
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // The replay moved into Route Intelligence. Old links keep working.
      {
        source: "/ida",
        destination: "/route-intelligence/ida",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      // The browser asks this website for /api/v1/..., and Next.js passes the
      // request on to the same path at the backend. Only the health check has
      // a different path there, so it comes first.
      {
        source: "/api/v1/health",
        destination: new URL("/health", backendUrl).href,
      },
      {
        source: "/api/v1/:path*",
        destination: new URL("/api/v1/:path*", backendUrl).href,
      },
    ];
  },
};

export default nextConfig;

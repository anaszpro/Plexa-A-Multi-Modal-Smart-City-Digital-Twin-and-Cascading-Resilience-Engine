import type { NextConfig } from "next";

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
      {
        source: "/api/ida/incidents",
        destination: "http://127.0.0.1:8000/api/v1/incidents",
      },
      {
        source: "/api/ida/endpoint-candidates",
        destination: "http://127.0.0.1:8000/api/v1/endpoint-candidates",
      },
      {
        source: "/api/ida/routes",
        destination: "http://127.0.0.1:8000/api/v1/routes",
      },
    ];
  },
};

export default nextConfig;
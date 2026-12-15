import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Swarm Protocol: every Swarm path is served by ONE route (src/app/swarm/[...path]), so on
  // serverless hosting the screen stream, approvals and tool calls share one function's memory.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/mcp", destination: "/swarm/_route/mcp" },
        { source: "/api/tools/:name", destination: "/swarm/_route/api/tools/:name" },
        { source: "/api/openapi.json", destination: "/swarm/_route/api/openapi.json" },
        { source: "/.well-known/swarm-app.json", destination: "/swarm/_route/.well-known/swarm-app.json" },
      ],
    };
  },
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

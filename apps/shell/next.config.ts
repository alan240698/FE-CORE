import type { NextConfig } from "next";
import { withBaseConfig } from "@archetype/next-config";

// Cache Components / PPR stay off: RTK's dev immutableCheck calls Math.random(),
// which is forbidden during static prerender, and an auth-only app gains little.
// Multi-Zones routing lives in proxy.ts, not `rewrites` - see there for why.
const nextConfig: NextConfig = withBaseConfig({
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
});

export default nextConfig;

import type { NextConfig } from "next";
import { withBaseConfig } from "@archetype/next-config";
// Generated from modules.config.ts (`pnpm run generate-infra`); don't edit by hand.
// Required for Multi-Zones: the shell proxies this basePath.
import generatedBasePath from "./base-path.generated.js";

// Cache Components / PPR stay off: they conflict with RTK dev middleware (see apps/shell/next.config.ts).
const nextConfig: NextConfig = withBaseConfig({
  basePath: generatedBasePath,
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

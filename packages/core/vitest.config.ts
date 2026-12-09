import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Default env is "node"; DOM tests opt into jsdom with a `@vitest-environment` docblock.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules"],
    env: {
      NEXT_PUBLIC_API_BASE_URL: "http://localhost:3000",
    },
  },
});

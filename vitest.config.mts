import { defineConfig } from "vitest/config";
import path from "path";

// Vitest configuration with path alias matching tsconfig.json ("@/*" -> repo root)
export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.ts", "**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
});

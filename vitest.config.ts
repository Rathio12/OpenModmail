import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["packages/**/*.test.{ts,tsx}", "apps/**/*.test.{ts,tsx}"],
    // Integration tests share one database, so test files must not run concurrently.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});

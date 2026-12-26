/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Dashboard tests must share one copy of React with @testing-library; without this a first run after
// a file change could load a second copy and fail with a null hook dispatcher.
const fromDashboard = (name: string) =>
  fileURLToPath(new URL(`./apps/dashboard/node_modules/${name}`, import.meta.url));
export default defineConfig({
  resolve: {
    alias: [
      { find: /^react$/, replacement: fromDashboard("react") },
      { find: /^react\/(.*)$/, replacement: `${fromDashboard("react")}/$1` },
      { find: /^react-dom$/, replacement: fromDashboard("react-dom") },
      { find: /^react-dom\/(.*)$/, replacement: `${fromDashboard("react-dom")}/$1` },
    ],
  },
  test: {
    include: ["packages/**/*.test.{ts,tsx}", "apps/**/*.test.{ts,tsx}"],
    // Integration tests share one database, so test files must not run concurrently.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});

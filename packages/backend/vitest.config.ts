import { defineProject } from "vitest/config";

// convex-test runs the real Convex functions in-process, in the edge runtime they use.
export default defineProject({
  test: {
    name: "backend",
    environment: "edge-runtime",
    include: ["tests/**/*.test.ts"],
    // Each test starts its own backend, which takes seconds on a busy machine.
    testTimeout: 30_000,
    server: { deps: { inline: ["convex-test"] } },
  },
});

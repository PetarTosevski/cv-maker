import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "jobs-kariera", include: ["src/**/*.test.ts"] },
});

import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "jobs-adzuna", include: ["src/**/*.test.ts"] },
});

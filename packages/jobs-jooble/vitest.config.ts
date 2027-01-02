import { defineProject } from "vitest/config";

export default defineProject({
  test: { name: "jobs-jooble", include: ["src/**/*.test.ts"] },
});
